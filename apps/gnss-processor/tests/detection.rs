//! Integration tests: detector behaviour on the simulated scenarios.
//!
//! These pin down the properties the evaluation reports (no false alarms on clean data,
//! every simulated attack detected quickly) and regressions of bugs found while building
//! the evaluation harness.

use gnss_processor::eval::{self, DETECTION_WINDOW_S};
use gnss_processor::sim::{self, Scenario, SimConfig};
use gnss_processor::{RiskLevel, SpoofingProcessor};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

const RUNS: usize = 5;

fn scenario(name: &str) -> Scenario {
    sim::scenarios()
        .into_iter()
        .find(|s| s.name == name)
        .unwrap_or_else(|| panic!("unknown scenario {name}"))
}

fn processor_with_clock() -> (SpoofingProcessor, Arc<AtomicU64>) {
    let t = Arc::new(AtomicU64::new(0));
    let t2 = Arc::clone(&t);
    (SpoofingProcessor::with_clock(Arc::new(move || t2.load(Ordering::Relaxed))), t)
}

#[test]
fn clean_scenarios_raise_no_alarms() {
    for name in ["clean_open_driving", "clean_open_parked", "clean_urban_driving"] {
        let stats = eval::evaluate_scenario(&scenario(name), &SimConfig::default(), RUNS);
        assert_eq!(
            stats.false_positives, 0,
            "{name}: {} false alarms, causes: {:?}",
            stats.false_positives, stats.false_alarm_causes
        );
    }
}

#[test]
fn every_attack_is_detected_within_the_window() {
    for s in sim::scenarios().iter().filter(|s| s.is_attack()) {
        let stats = eval::evaluate_scenario(s, &SimConfig::default(), RUNS);
        assert_eq!(
            stats.detected_runs, stats.runs,
            "{}: detected {}/{} within {} s",
            s.name, stats.detected_runs, stats.runs, DETECTION_WINDOW_S
        );
    }
}

#[test]
fn persistent_attacks_stay_flagged() {
    // Attacks that leave a lasting signature must be flagged on (almost) every attacked epoch,
    // not only at onset.
    for name in ["position_jump", "drag_off", "time_shift"] {
        let stats = eval::evaluate_scenario(&scenario(name), &SimConfig::default(), RUNS);
        assert!(
            stats.epoch_recall() > 0.95,
            "{name}: only {:.1}% of attacked epochs flagged",
            stats.epoch_recall() * 100.0
        );
    }
}

#[test]
fn replay_is_recognised_while_the_recording_is_in_history() {
    // The replay detector can only match a recording the system has seen before, so detection
    // continues until the replayed stream reaches content that was never observed.
    let stats = eval::evaluate_scenario(&scenario("replay_driving"), &SimConfig::default(), RUNS);
    assert!(stats.epoch_recall() > 0.3, "replay recall {:.1}%", stats.epoch_recall() * 100.0);
}

#[test]
fn evaluation_is_deterministic() {
    let s = scenario("drag_off");
    let cfg = SimConfig::default();
    let a = eval::run(&s, &cfg);
    let b = eval::run(&s, &cfg);
    assert_eq!(a.alarm, b.alarm);
    assert_eq!(a.warn_or_higher, b.warn_or_higher);
}

#[test]
fn identical_input_gives_identical_output() {
    // The consistency check used to draw random residuals, so the same input could produce
    // different verdicts.
    let s = scenario("clean_open_driving");
    let epochs = sim::generate(&s, &SimConfig { duration_s: 20, ..SimConfig::default() });

    let run_once = || {
        let (mut p, clock) = processor_with_clock();
        epochs
            .iter()
            .map(|e| {
                clock.store(e.reference_time_ms, Ordering::Relaxed);
                serde_json::to_string(&p.process(&e.measurement).unwrap()).unwrap()
            })
            .collect::<Vec<_>>()
    };
    assert_eq!(run_once(), run_once());
}

#[test]
fn timestamps_going_backwards_do_not_panic() {
    // Subtracting timestamps as u64 overflowed here: a panic in debug builds and, with
    // `panic = "abort"`, a dead processor for any other panic; wrap-around garbage in release.
    let s = scenario("clean_open_driving");
    let epochs = sim::generate(&s, &SimConfig { duration_s: 40, ..SimConfig::default() });
    let (mut p, clock) = processor_with_clock();

    for e in &epochs {
        clock.store(e.reference_time_ms, Ordering::Relaxed);
        p.process(&e.measurement).unwrap();
    }
    // Feed old epochs again (timestamp goes back), then a duplicate.
    for e in [&epochs[3], &epochs[3], &epochs[10]] {
        clock.store(e.reference_time_ms, Ordering::Relaxed);
        p.process(&e.measurement).unwrap();
    }
}

#[test]
fn empty_measurement_does_not_panic() {
    let s = scenario("clean_open_driving");
    let mut m = sim::generate(&s, &SimConfig { duration_s: 1, ..SimConfig::default() })
        .remove(0)
        .measurement;
    m.raw_measurements.clear();
    let (mut p, _) = processor_with_clock();
    p.process(&m).unwrap();
}

#[test]
fn single_weak_satellite_is_not_an_alarm() {
    // Blockage of one satellite is normal; it must not be classified as spoofing.
    let s = scenario("clean_open_driving");
    let epochs = sim::generate(&s, &SimConfig { duration_s: 30, ..SimConfig::default() });
    let (mut p, clock) = processor_with_clock();

    for (k, e) in epochs.iter().enumerate() {
        clock.store(e.reference_time_ms, Ordering::Relaxed);
        let mut m = e.measurement.clone();
        if k >= 10 {
            m.raw_measurements[0].cn0 = 18.0;
            m.raw_measurements[0].snr = 20.0;
            m.raw_measurements[0].multipath_indicator = 0.6;
        }
        let r = p.process(&m).unwrap();
        assert!(!r.is_spoofed, "epoch {k}: {:?}", r.anomalies);
        assert!(r.risk_level < RiskLevel::Danger);
    }
}

#[test]
fn frequency_names_match_the_shared_typescript_type() {
    // packages/shared declares 'E5a' / 'E5b' (lower-case suffix).
    use gnss_processor::Frequency;
    assert_eq!(serde_json::from_str::<Frequency>("\"E5a\"").unwrap(), Frequency::E5a);
    assert_eq!(serde_json::to_string(&Frequency::E5b).unwrap(), "\"E5b\"");
    assert_eq!(serde_json::to_string(&Frequency::L1).unwrap(), "\"L1\"");
}
