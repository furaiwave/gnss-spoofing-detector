use crate::models::*;
use crate::statistical::*;
use std::collections::HashMap;
use std::sync::Mutex;

/// Previous-epoch observation of one satellite signal, used for epoch-to-epoch checks.
#[derive(Clone, Copy)]
struct PrevObs {
    timestamp: u64,
    pseudorange: f64,
    carrier_phase: f64,
    doppler: f64,
}

/// Residuals of one epoch. `valid[i]` is false when satellite `i` has no usable
/// previous epoch (first epoch, data gap, time going backwards).
struct Residuals {
    pseudorange: Vec<f64>,
    carrier_phase: Vec<f64>,
    valid: Vec<bool>,
}

/// Consistency checks that need no satellite ephemeris.
///
/// Conventions for the measurements (documented in the README):
/// * `pseudorange` and `carrierPhase` are both in metres,
/// * `doppler` is in Hz with `doppler = -rangeRate / wavelength`.
///
/// For authentic signals two relations hold between consecutive epochs:
/// 1. the change of the code-minus-carrier difference is small (noise, multipath,
///    ionospheric divergence), and
/// 2. the carrier-phase change equals the integrated Doppler.
///
/// A spoofer that re-synthesises the signals breaks them: a code jump with
/// continuous carrier violates (1), a carrier jump (cycle slip, relay) violates (2).
/// Isolated single-satellite violations are common in urban areas (cycle slips,
/// blockage), so they are reported as low severity; a violation shared by many
/// satellites at once is the spoofing signature and is reported as high severity.
pub struct ConsistencyChecker {
    residual_threshold: f64,
    carrier_phase_threshold: f64,
    bias_floor: f64,
    max_epoch_gap_ms: u64,
    previous: Mutex<HashMap<String, HashMap<String, PrevObs>>>,
}

impl ConsistencyChecker {
    pub fn new() -> Self {
        Self {
            residual_threshold: 30.0,      // metres, code-minus-carrier change per epoch
            carrier_phase_threshold: 0.1,  // metres, carrier change vs. integrated Doppler
            bias_floor: 3.0,               // metres, minimum common-mode bias to report
            max_epoch_gap_ms: 10_000,
            previous: Mutex::new(HashMap::new()),
        }
    }

    pub fn check(&self, measurement: &GNSSMeasurement) -> ConsistencyCheck {
        let mut anomalies = Vec::new();

        let residuals = self.compute_residuals(measurement);

        let inconsistency_score = self.calculate_inconsistency_score(&residuals);

        self.detect_residual_anomalies(measurement, &residuals, &mut anomalies);

        let spoofing_indicator = self.calculate_consistency_spoofing_indicator(&residuals, inconsistency_score);

        ConsistencyCheck {
            pseudorange_residuals: residuals.pseudorange,
            carrier_phase_residuals: residuals.carrier_phase,
            inconsistency_score,
            spoofing_indicator,
            anomalies,
        }
    }

    fn compute_residuals(&self, measurement: &GNSSMeasurement) -> Residuals {
        let n = measurement.raw_measurements.len();
        let mut out = Residuals {
            pseudorange: vec![0.0; n],
            carrier_phase: vec![0.0; n],
            valid: vec![false; n],
        };

        let timestamp = measurement.position.timestamp;
        let mut state = self.previous.lock().unwrap_or_else(|e| e.into_inner());
        let per_vehicle = state.entry(measurement.vehicle_id.clone()).or_default();

        for (i, m) in measurement.raw_measurements.iter().enumerate() {
            let key = format!("{}/{:?}", m.satellite_id, m.frequency);

            if let Some(prev) = per_vehicle.get(&key) {
                let gap_ms = timestamp.saturating_sub(prev.timestamp);
                if timestamp > prev.timestamp && gap_ms <= self.max_epoch_gap_ms {
                    let dt = gap_ms as f64 / 1000.0;
                    let wavelength = m.frequency.wavelength_m();

                    let d_code = m.pseudorange - prev.pseudorange;
                    let d_carrier = m.carrier_phase - prev.carrier_phase;
                    let expected_d_carrier = -wavelength * dt * 0.5 * (prev.doppler + m.doppler);

                    out.pseudorange[i] = d_code - d_carrier;
                    out.carrier_phase[i] = d_carrier - expected_d_carrier;
                    out.valid[i] = true;
                }
            }

            per_vehicle.insert(
                key,
                PrevObs {
                    timestamp,
                    pseudorange: m.pseudorange,
                    carrier_phase: m.carrier_phase,
                    doppler: m.doppler,
                },
            );
        }

        // Forget satellites that dropped out, so the state stays bounded.
        let max_gap = self.max_epoch_gap_ms;
        per_vehicle.retain(|_, o| timestamp.saturating_sub(o.timestamp) <= max_gap);

        out
    }

    fn calculate_inconsistency_score(&self, r: &Residuals) -> f64 {
        let pr_abs: Vec<f64> = r.pseudorange.iter().zip(&r.valid).filter(|(_, &v)| v).map(|(x, _)| x.abs()).collect();
        let cp_abs: Vec<f64> = r.carrier_phase.iter().zip(&r.valid).filter(|(_, &v)| v).map(|(x, _)| x.abs()).collect();

        let pr_score = (mean(&pr_abs) / self.residual_threshold).min(1.0);
        let cp_score = (mean(&cp_abs) / self.carrier_phase_threshold).min(1.0);

        (pr_score + cp_score) / 2.0
    }

    fn detect_residual_anomalies(
        &self,
        measurement: &GNSSMeasurement,
        r: &Residuals,
        anomalies: &mut Vec<Anomaly>,
    ) {
        let tracked = r.valid.iter().filter(|&&v| v).count();
        if tracked == 0 {
            return;
        }
        // A violation shared by this many satellites is treated as common-mode.
        let min_group = 3usize.max((0.4 * tracked as f64).ceil() as usize);

        let sat_id = |i: usize| measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone());

        let mut pr_hits: Vec<usize> = Vec::new();
        let mut cp_hits: Vec<usize> = Vec::new();

        for i in 0..r.valid.len() {
            if !r.valid[i] {
                continue;
            }
            let pr = r.pseudorange[i].abs();
            let cp = r.carrier_phase[i].abs();

            if pr > self.residual_threshold {
                pr_hits.push(i);
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::PseudorangeInconsistency,
                    severity: AnomalySeverity::Medium,
                    description: format!("Pseudorange discontinuity: {:.2} m", pr),
                    value: pr,
                    threshold: self.residual_threshold,
                    satellite_id: sat_id(i),
                });
            }
            if cp > self.carrier_phase_threshold {
                cp_hits.push(i);
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::CarrierPhaseJump,
                    severity: AnomalySeverity::Low,
                    description: format!("Carrier phase discontinuity: {:.4} m", cp),
                    value: cp,
                    threshold: self.carrier_phase_threshold,
                    satellite_id: sat_id(i),
                });
            }
        }

        if pr_hits.len() >= min_group {
            let magnitude = median_f64(&pr_hits.iter().map(|&i| r.pseudorange[i].abs()).collect::<Vec<_>>());
            let carrier_continuous = cp_hits.len() < min_group;
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::PseudorangeInconsistency,
                severity: if magnitude > self.residual_threshold * 3.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                description: if carrier_continuous {
                    format!(
                        "Code-carrier divergence on {}/{} satellites (median code jump {:.1} m, carrier continuous)",
                        pr_hits.len(), tracked, magnitude
                    )
                } else {
                    format!(
                        "Simultaneous pseudorange discontinuity on {}/{} satellites (median {:.1} m)",
                        pr_hits.len(), tracked, magnitude
                    )
                },
                value: magnitude,
                threshold: self.residual_threshold,
                satellite_id: None,
            });
        }

        if cp_hits.len() >= min_group {
            let magnitude = median_f64(&cp_hits.iter().map(|&i| r.carrier_phase[i].abs()).collect::<Vec<_>>());
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::CarrierPhaseJump,
                severity: if magnitude > self.carrier_phase_threshold * 10.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                description: format!(
                    "Simultaneous carrier-phase jump on {}/{} satellites (median {:.3} m)",
                    cp_hits.len(), tracked, magnitude
                ),
                value: magnitude,
                threshold: self.carrier_phase_threshold,
                satellite_id: None,
            });
        }

        // Common-mode bias: all residuals shifted the same way by a noticeable amount.
        let valid_pr: Vec<f64> = r.pseudorange.iter().zip(&r.valid).filter(|(_, &v)| v).map(|(x, _)| *x).collect();
        if valid_pr.len() >= 4 {
            let positive = valid_pr.iter().filter(|&&x| x > 0.0).count();
            let same_sign_ratio = positive.max(valid_pr.len() - positive) as f64 / valid_pr.len() as f64;
            let mean_bias = mean(&valid_pr);
            if same_sign_ratio >= 0.9 && mean_bias.abs() > self.bias_floor {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::PseudorangeInconsistency,
                    severity: AnomalySeverity::Medium,
                    description: format!(
                        "Systematic pseudorange bias: {:.1} m, {:.0}% of satellites same sign",
                        mean_bias, same_sign_ratio * 100.0
                    ),
                    value: mean_bias.abs(),
                    threshold: self.bias_floor,
                    satellite_id: None,
                });
            }
        }
    }

    fn calculate_consistency_spoofing_indicator(&self, r: &Residuals, inconsistency_score: f64) -> f64 {
        let mut indicator = inconsistency_score * 0.4;

        let tracked = r.valid.iter().filter(|&&v| v).count();
        if tracked > 0 {
            let pr_outliers = r.pseudorange.iter().zip(&r.valid)
                .filter(|(x, &v)| v && x.abs() > self.residual_threshold)
                .count();
            indicator += (pr_outliers as f64 / tracked as f64) * 0.6;
        }

        indicator.min(1.0)
    }
}

impl Default for ConsistencyChecker {
    fn default() -> Self {
        Self::new()
    }
}
