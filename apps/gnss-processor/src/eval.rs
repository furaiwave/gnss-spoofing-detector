//! Offline evaluation of the detector on simulated scenarios (see [`crate::sim`]).

use crate::models::*;
use crate::processor::SpoofingProcessor;
use crate::sim::{self, Scenario, SimConfig};
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

/// An attack counts as detected if the first alarm comes within this many seconds of onset.
pub const DETECTION_WINDOW_S: u64 = 30;

/// Per-epoch outcome of one simulated run.
#[derive(Debug, Clone)]
pub struct RunResult {
    /// Detector verdict `is_spoofed` (risk Danger or Critical).
    pub alarm: Vec<bool>,
    /// Risk level Warning or higher (operator-visible noise).
    pub warn_or_higher: Vec<bool>,
    pub under_attack: Vec<bool>,
    /// Anomaly descriptions seen on false-alarm epochs, for diagnosis.
    pub false_alarm_causes: Vec<String>,
    /// Medium-or-higher anomalies seen on clean epochs that raised a Warning.
    pub warning_causes: Vec<String>,
}

pub fn run(scenario: &Scenario, cfg: &SimConfig) -> RunResult {
    let epochs = sim::generate(scenario, cfg);

    let reference_time = Arc::new(AtomicU64::new(0));
    let clock_source = Arc::clone(&reference_time);
    let mut processor = SpoofingProcessor::with_clock(Arc::new(move || clock_source.load(Ordering::Relaxed)));

    let mut result = RunResult {
        alarm: Vec::with_capacity(epochs.len()),
        warn_or_higher: Vec::with_capacity(epochs.len()),
        under_attack: Vec::with_capacity(epochs.len()),
        false_alarm_causes: Vec::new(),
        warning_causes: Vec::new(),
    };

    for epoch in &epochs {
        reference_time.store(epoch.reference_time_ms, Ordering::Relaxed);
        let detection = processor
            .process(&epoch.measurement)
            .expect("processing a simulated measurement cannot fail");

        if detection.is_spoofed && !epoch.under_attack {
            for a in detection.anomalies.iter().filter(|a| a.severity >= AnomalySeverity::High) {
                result.false_alarm_causes.push(cause_label(a));
            }
        }
        if !detection.is_spoofed && !epoch.under_attack && detection.risk_level >= RiskLevel::Warning {
            for a in detection.anomalies.iter().filter(|a| a.severity >= AnomalySeverity::Medium) {
                result.warning_causes.push(cause_label(a));
            }
        }
        result.alarm.push(detection.is_spoofed);
        result.warn_or_higher.push(detection.risk_level >= RiskLevel::Warning);
        result.under_attack.push(epoch.under_attack);
    }
    result
}

/// Description with the numbers stripped so identical causes aggregate.
fn cause_label(a: &Anomaly) -> String {
    let text: String = a
        .description
        .chars()
        .map(|c| if c.is_ascii_digit() { '#' } else { c })
        .collect();
    format!("{:?}/{:?}: {}", a.anomaly_type, a.severity, text)
}

/// Aggregated metrics of one scenario over several seeds.
#[derive(Debug, Clone, Default)]
pub struct ScenarioStats {
    pub runs: usize,
    pub clean_epochs: usize,
    pub attack_epochs: usize,
    pub true_positives: usize,
    pub false_positives: usize,
    pub false_negatives: usize,
    pub true_negatives: usize,
    /// Epochs with risk >= Warning that were not under attack.
    pub clean_warnings: usize,
    pub runs_with_false_alarm: usize,
    /// Runs in which the attack was detected within [`DETECTION_WINDOW_S`] of onset.
    pub detected_runs: usize,
    /// Detection delays in seconds for the detected runs.
    pub delays_s: Vec<u64>,
    pub false_alarm_causes: BTreeMap<String, usize>,
    pub warning_causes: BTreeMap<String, usize>,
}

impl ScenarioStats {
    pub fn false_alarm_rate(&self) -> f64 {
        ratio(self.false_positives, self.clean_epochs)
    }
    pub fn warning_rate(&self) -> f64 {
        ratio(self.clean_warnings, self.clean_epochs)
    }
    pub fn detection_rate(&self) -> f64 {
        ratio(self.detected_runs, self.runs)
    }
    /// Share of attacked epochs flagged (steady-state recall, not just the onset event).
    pub fn epoch_recall(&self) -> f64 {
        ratio(self.true_positives, self.attack_epochs)
    }
    pub fn median_delay_s(&self) -> Option<f64> {
        if self.delays_s.is_empty() {
            return None;
        }
        let mut d = self.delays_s.clone();
        d.sort_unstable();
        let n = d.len();
        Some(if n % 2 == 1 { d[n / 2] as f64 } else { (d[n / 2 - 1] + d[n / 2]) as f64 / 2.0 })
    }
    pub fn merge(&mut self, other: &ScenarioStats) {
        self.runs += other.runs;
        self.clean_epochs += other.clean_epochs;
        self.attack_epochs += other.attack_epochs;
        self.true_positives += other.true_positives;
        self.false_positives += other.false_positives;
        self.false_negatives += other.false_negatives;
        self.true_negatives += other.true_negatives;
        self.clean_warnings += other.clean_warnings;
        self.runs_with_false_alarm += other.runs_with_false_alarm;
        self.detected_runs += other.detected_runs;
        self.delays_s.extend(&other.delays_s);
        for (k, v) in &other.false_alarm_causes {
            *self.false_alarm_causes.entry(k.clone()).or_insert(0) += v;
        }
        for (k, v) in &other.warning_causes {
            *self.warning_causes.entry(k.clone()).or_insert(0) += v;
        }
    }
}

pub fn precision(tp: usize, fp: usize) -> f64 {
    ratio(tp, tp + fp)
}

pub fn recall(tp: usize, fn_: usize) -> f64 {
    ratio(tp, tp + fn_)
}

pub fn f1(tp: usize, fp: usize, fn_: usize) -> f64 {
    let p = precision(tp, fp);
    let r = recall(tp, fn_);
    if p + r == 0.0 { 0.0 } else { 2.0 * p * r / (p + r) }
}

fn ratio(a: usize, b: usize) -> f64 {
    if b == 0 { 0.0 } else { a as f64 / b as f64 }
}

/// Run `runs` seeds (`base_seed`, `base_seed + 1`, ...) of one scenario.
pub fn evaluate_scenario(scenario: &Scenario, base_cfg: &SimConfig, runs: usize) -> ScenarioStats {
    let mut stats = ScenarioStats::default();

    for r in 0..runs {
        let cfg = SimConfig { seed: base_cfg.seed + r as u64, ..*base_cfg };
        let res = run(scenario, &cfg);
        stats.runs += 1;

        let mut false_alarm_in_run = false;
        let mut first_alarm_after_onset: Option<u64> = None;

        for (k, ((&alarm, &warn), &attacked)) in res.alarm.iter().zip(&res.warn_or_higher).zip(&res.under_attack).enumerate() {
            match (attacked, alarm) {
                (true, true) => stats.true_positives += 1,
                (true, false) => stats.false_negatives += 1,
                (false, true) => {
                    stats.false_positives += 1;
                    false_alarm_in_run = true;
                }
                (false, false) => stats.true_negatives += 1,
            }
            if attacked {
                stats.attack_epochs += 1;
                if alarm && first_alarm_after_onset.is_none() {
                    first_alarm_after_onset = Some(k as u64 - cfg.attack_start_s);
                }
            } else {
                stats.clean_epochs += 1;
                if warn {
                    stats.clean_warnings += 1;
                }
            }
        }

        if false_alarm_in_run {
            stats.runs_with_false_alarm += 1;
        }
        if let Some(delay) = first_alarm_after_onset {
            if delay <= DETECTION_WINDOW_S {
                stats.detected_runs += 1;
                stats.delays_s.push(delay);
            }
        }
        for cause in res.false_alarm_causes {
            *stats.false_alarm_causes.entry(cause).or_insert(0) += 1;
        }
        for cause in res.warning_causes {
            *stats.warning_causes.entry(cause).or_insert(0) += 1;
        }
    }
    stats
}
