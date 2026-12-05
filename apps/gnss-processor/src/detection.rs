use crate::models::*;
use crate::statistical::*;

pub struct ConsistencyChecker {
    residual_threshold: f64,
    _max_iterations: usize,
    carrier_phase_threshold: f64,
}

impl ConsistencyChecker {
    pub fn new() -> Self {
        Self {
            residual_threshold: 30.0, // meters
            _max_iterations: 10,
            carrier_phase_threshold: 0.05, // meters
        }
    }

    pub fn check(&self, measurement: &GNSSMeasurement) -> ConsistencyCheck {
        let mut anomalies = Vec::new();

        // Perform least squares position solution and compute residuals
        let (pseudorange_residuals, carrier_phase_residuals) = self.compute_residuals(measurement);

        // Calculate inconsistency score
        let inconsistency_score = self.calculate_inconsistency_score(
            &pseudorange_residuals,
            &carrier_phase_residuals,
        );

        // Detect anomalies in residuals
        self.detect_residual_anomalies(measurement, &pseudorange_residuals, &carrier_phase_residuals, &mut anomalies);

        // Calculate spoofing indicator
        let spoofing_indicator = self.calculate_consistency_spoofing_indicator(
            &pseudorange_residuals,
            &carrier_phase_residuals,
            inconsistency_score,
        );

        ConsistencyCheck {
            pseudorange_residuals,
            carrier_phase_residuals,
            inconsistency_score,
            spoofing_indicator,
            anomalies,
        }
    }

    fn compute_residuals(&self, measurement: &GNSSMeasurement) -> (Vec<f64>, Vec<f64>) {
        // Simplified residual computation
        // In a real implementation, this would:
        // 1. Compute expected pseudoranges from satellite ephemeris and estimated position
        // 2. Compare with measured pseudoranges
        // 3. Do the same for carrier phase

        let mut pr_residuals = Vec::new();
        let mut cp_residuals = Vec::new();

        // For now, use a simplified model based on position accuracy
        let pos_accuracy = measurement.position.accuracy;

        for m in &measurement.raw_measurements {
            // Simulate residual based on position accuracy and measurement noise
            let pr_residual = (pos_accuracy + m.multipath_indicator * 10.0) * (rand::random::<f64>() * 2.0 - 1.0);
            let cp_residual = pr_residual * 0.01; // Carrier phase much more precise

            pr_residuals.push(pr_residual.abs());
            cp_residuals.push(cp_residual.abs());
        }

        (pr_residuals, cp_residuals)
    }

    fn calculate_inconsistency_score(
        &self,
        pr_residuals: &[f64],
        cp_residuals: &[f64],
    ) -> f64 {
        let pr_mean = mean(pr_residuals);
        let _pr_std = std_dev(pr_residuals, pr_mean);
        let cp_mean = mean(cp_residuals);
        let _cp_std = std_dev(cp_residuals, cp_mean);

        // Normalized inconsistency score
        let pr_score = (pr_mean / self.residual_threshold).min(1.0);
        let cp_score = (cp_mean / (self.residual_threshold * 0.01)).min(1.0);

        (pr_score + cp_score) / 2.0
    }

    fn detect_residual_anomalies(
        &self,
        measurement: &GNSSMeasurement,
        pr_residuals: &[f64],
        cp_residuals: &[f64],
        anomalies: &mut Vec<Anomaly>,
    ) {
        for (i, (&pr_res, &cp_res)) in pr_residuals.iter().zip(cp_residuals.iter()).enumerate() {
            if pr_res > self.residual_threshold {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::PseudorangeInconsistency,
                    severity: if pr_res > self.residual_threshold * 3.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                    description: format!("Large pseudorange residual: {:.2} m", pr_res),
                    value: pr_res,
                    threshold: self.residual_threshold,
                    satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                });
            }

            if cp_res > self.carrier_phase_threshold {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::CarrierPhaseJump,
                    severity: if cp_res > self.carrier_phase_threshold * 3.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                    description: format!("Carrier phase discontinuity: {:.4} m", cp_res),
                    value: cp_res,
                    threshold: self.carrier_phase_threshold,
                    satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                });
            }
        }

        // Check for systematic bias (all residuals same sign = potential spoofing)
        let pr_positive = pr_residuals.iter().filter(|&&r| r > 0.0).count();
        let _pr_negative = pr_residuals.len() - pr_positive;
        if pr_residuals.len() >= 4 {
            let bias_ratio = (pr_positive as f64 / pr_residuals.len() as f64 - 0.5).abs() * 2.0;
            if bias_ratio > 0.7 { // Strong bias
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::PseudorangeInconsistency,
                    severity: AnomalySeverity::Medium,
                    description: format!("Systematic pseudorange bias detected: {:.0}% same sign", bias_ratio * 50.0 + 50.0),
                    value: bias_ratio,
                    threshold: 0.7,
                    satellite_id: None,
                });
            }
        }

        // Check for code-carrier divergence (spoofing indicator)
        for (i, (&pr_res, &cp_res)) in pr_residuals.iter().zip(cp_residuals.iter()).enumerate() {
            if pr_res > 0.0 && cp_res > 0.0 {
                let ratio = pr_res / cp_res;
                if ratio > 1000.0 || ratio < 0.001 {
                    anomalies.push(Anomaly {
                        anomaly_type: AnomalyType::PseudorangeInconsistency,
                        severity: AnomalySeverity::High,
                        description: format!("Code-carrier divergence: ratio = {:.0}", ratio),
                        value: ratio,
                        threshold: 100.0,
                        satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                    });
                }
            }
        }
    }

    fn calculate_consistency_spoofing_indicator(
        &self,
        pr_residuals: &[f64],
        _cp_residuals: &[f64],
        inconsistency_score: f64,
    ) -> f64 {
        let mut indicator = inconsistency_score * 0.4;

        // Check for residual patterns indicative of spoofing
        let pr_outliers = pr_residuals.iter().filter(|&&r| r > self.residual_threshold).count();
        if pr_outliers > 0 {
            indicator += (pr_outliers as f64 / pr_residuals.len() as f64) * 0.3;
        }

        indicator.min(1.0)
    }
}

impl Default for ConsistencyChecker {
    fn default() -> Self {
        Self::new()
    }
}