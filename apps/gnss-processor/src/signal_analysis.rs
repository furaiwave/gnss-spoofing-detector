use crate::models::*;
use crate::statistical::*;
use std::collections::HashMap;
use std::sync::Mutex;
use crate::statistical::{median_f64, median_absolute_deviation};

pub struct SignalAnalyzer {
    cn0_threshold_low: f64,
    cn0_threshold_high: f64,
    multipath_threshold: f64,
    snr_threshold_low: f64,
    snr_threshold_high: f64,
    uniform_cn0_std_max: f64,
    min_sats_for_uniformity: usize,
    uniform_cn0_epochs: u32,
    uniform_streaks: Mutex<HashMap<String, u32>>,
}

impl SignalAnalyzer {
    pub fn new() -> Self {
        Self {
            uniform_cn0_std_max: 1.5, // dB-Hz
            min_sats_for_uniformity: 6,
            uniform_cn0_epochs: 3,
            uniform_streaks: Mutex::new(HashMap::new()),
            cn0_threshold_low: 25.0,  // dB-Hz
            cn0_threshold_high: 55.0, // dB-Hz
            multipath_threshold: 0.5, // normalized
            snr_threshold_low: 30.0,  // dB
            snr_threshold_high: 55.0, // dB
        }
    }

    pub fn analyze(&self, measurement: &GNSSMeasurement) -> SignalPowerAnalysis {
        let cn0_values: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.cn0).collect();
        let snr_values: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.snr).collect();
        let multipath_values: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.multipath_indicator).collect();

        let mean_cn0 = mean(&cn0_values);
        let std_cn0 = std_dev(&cn0_values, mean_cn0);
        let mean_snr = mean(&snr_values);
        let _std_snr = std_dev(&snr_values, mean_snr);

        // Detect outliers using modified Z-score
        let outliers = detect_outliers_modified_zscore(&cn0_values, 3.5);

        // Calculate spoofing indicator based on signal power anomalies
        let low_cn0_count = cn0_values.iter().filter(|&&v| v < self.cn0_threshold_low).count();
        let high_cn0_count = cn0_values.iter().filter(|&&v| v > self.cn0_threshold_high).count();
        let high_multipath_count = multipath_values.iter().filter(|&&v| v > self.multipath_threshold).count();
        let low_snr_count = snr_values.iter().filter(|&&v| v < self.snr_threshold_low).count();

        let total = cn0_values.len().max(1) as f64;
        let spoofing_indicator = (low_cn0_count as f64 * 0.35 
            + high_cn0_count as f64 * 0.4 
            + high_multipath_count as f64 * 0.3 
            + low_snr_count as f64 * 0.25) / total;

        // Generate anomalies
        let mut anomalies = Vec::new();

        // A weak signal on one satellite is normal (blockage, low elevation, foliage) and is
        // not a spoofing indicator by itself: it is reported with low severity. Many weak
        // signals at once point to jamming / interference and are reported as one high anomaly.
        let n_sats = cn0_values.len();
        if n_sats >= 4 && low_cn0_count * 2 >= n_sats {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SignalPowerAnomaly,
                severity: AnomalySeverity::High,
                description: format!("Widespread low C/N0 on {}/{} satellites (possible jamming)", low_cn0_count, n_sats),
                value: low_cn0_count as f64,
                threshold: (n_sats as f64 / 2.0).ceil(),
                satellite_id: None,
            });
        }

        // Spoofed signals come from one transmitter, so their C/N0 values are unusually
        // uniform, whereas authentic signals spread by several dB with elevation and fading.
        // Required on several consecutive epochs: a single epoch with a small spread happens
        // by chance with few satellites, a spoofer keeps it up.
        let uniform_now = n_sats >= self.min_sats_for_uniformity && std_cn0 < self.uniform_cn0_std_max;
        let uniform_streak = {
            let mut streaks = self.uniform_streaks.lock().unwrap_or_else(|e| e.into_inner());
            let streak = streaks.entry(measurement.vehicle_id.clone()).or_insert(0);
            *streak = if uniform_now { *streak + 1 } else { 0 };
            *streak
        };
        if uniform_streak >= self.uniform_cn0_epochs {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SignalPowerAnomaly,
                severity: AnomalySeverity::High,
                description: format!(
                    "Suspiciously uniform C/N0 across {} satellites: std {:.2} dB-Hz (single-source signature)",
                    n_sats, std_cn0
                ),
                value: std_cn0,
                threshold: self.uniform_cn0_std_max,
                satellite_id: None,
            });
        }

        for (i, &cn0) in cn0_values.iter().enumerate() {
            if cn0 < self.cn0_threshold_low {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::SignalPowerAnomaly,
                    severity: if cn0 < 15.0 { AnomalySeverity::Medium } else { AnomalySeverity::Low },
                    description: format!("Low C/N0 detected: {:.1} dB-Hz", cn0),
                    value: cn0,
                    threshold: self.cn0_threshold_low,
                    satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                });
            } else if cn0 > self.cn0_threshold_high {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::SignalPowerAnomaly,
                    severity: AnomalySeverity::Medium,
                    description: format!("Abnormally high C/N0 detected: {:.1} dB-Hz", cn0),
                    value: cn0,
                    threshold: self.cn0_threshold_high,
                    satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                });
            }
        }

        for (i, &mp) in multipath_values.iter().enumerate() {
            if mp > self.multipath_threshold {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::MultipathSpike,
                    severity: if mp > 0.8 { AnomalySeverity::Medium } else { AnomalySeverity::Low },
                    description: format!("High multipath indicator: {:.2}", mp),
                    value: mp,
                    threshold: self.multipath_threshold,
                    satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                });
            }
        }

        for (i, &snr) in snr_values.iter().enumerate() {
            if snr < self.snr_threshold_low {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::SignalPowerAnomaly,
                    severity: if snr < 20.0 { AnomalySeverity::Medium } else { AnomalySeverity::Low },
                    description: format!("Low SNR detected: {:.1} dB", snr),
                    value: snr,
                    threshold: self.snr_threshold_low,
                    satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                });
            }
        }

        // Check for signal power consistency across constellations
        let constellation_cn0 = group_by_constellation(measurement);
        for (constellation, values) in &constellation_cn0 {
            if values.len() >= 3 {
                let const_mean = mean(&values);
                let const_std = std_dev(&values, const_mean);
                if const_std > 8.0 { // High variance within constellation
                    anomalies.push(Anomaly {
                        anomaly_type: AnomalyType::ConstellationMismatch,
                        severity: AnomalySeverity::Medium,
                        description: format!("High C/N0 variance in {:?} constellation: std={:.1}", constellation, const_std),
                        value: const_std,
                        threshold: 8.0,
                        satellite_id: None,
                    });
                }
            }
        }

        // Cross-constellation C/N0 consistency check
        if constellation_cn0.len() >= 2 {
            let mut constellation_means: Vec<f64> = constellation_cn0.values().map(|v| mean(v)).collect();
            constellation_means.sort_by(|a, b| a.total_cmp(b));
            let median = median_f64(&constellation_means);
            let mad = median_absolute_deviation(&constellation_means, median);
            if mad > 6.0 {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::ConstellationMismatch,
                    severity: AnomalySeverity::Medium,
                    description: format!("Cross-constellation C/N0 inconsistency: median={:.1}, MAD={:.1}", median, mad),
                    value: mad,
                    threshold: 6.0,
                    satellite_id: None,
                });
            }
        }

        SignalPowerAnalysis {
            mean_cn0,
            std_cn0,
            outliers,
            spoofing_indicator: spoofing_indicator.min(1.0),
            anomalies,
        }
    }

    pub fn analyze_doppler(&self, measurement: &GNSSMeasurement) -> DopplerAnalysis {
        let doppler_values: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.doppler).collect();
        
        let mean_doppler = mean(&doppler_values);
        let std_doppler = std_dev(&doppler_values, mean_doppler);

        // Detect unexpected Doppler shifts
        let mut unexpected_shifts = Vec::new();
        let mut anomalies = Vec::new();

        for (i, &doppler) in doppler_values.iter().enumerate() {
            let deviation = (doppler - mean_doppler).abs();
            if deviation > 3.0 * std_doppler && std_doppler > 0.1 {
                unexpected_shifts.push(deviation);
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::DopplerShiftAnomaly,
                    severity: if deviation > 10.0 * std_doppler { AnomalySeverity::High } else { AnomalySeverity::Medium },
                    description: format!("Unexpected Doppler shift: {:.2} Hz (mean: {:.2}, std: {:.2})", doppler, mean_doppler, std_doppler),
                    value: deviation,
                    threshold: 3.0 * std_doppler,
                    satellite_id: measurement.raw_measurements.get(i).map(|m| m.satellite_id.clone()),
                });
            }
        }

        // Check for Doppler consistency with satellite motion
        let doppler_spoofing_indicator = self.check_doppler_consistency(measurement, &mut anomalies);

        DopplerAnalysis {
            mean_doppler,
            doppler_spread: std_doppler,
            unexpected_shifts,
            spoofing_indicator: doppler_spoofing_indicator,
            anomalies,
        }
    }

    fn check_doppler_consistency(&self, measurement: &GNSSMeasurement, anomalies: &mut Vec<Anomaly>) -> f64 {
        let mut inconsistency_score = 0.0;
        let mut count = 0;

        for m in &measurement.raw_measurements {
            // Expected Doppler range for GNSS satellites: typically -5000 to +5000 Hz
            // Spoofed signals might have unrealistic Doppler values
            if m.doppler.abs() > 10000.0 {
                inconsistency_score += 1.0;
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::DopplerShiftAnomaly,
                    severity: AnomalySeverity::High,
                    description: format!("Unrealistic Doppler value: {:.1} Hz for satellite {}", m.doppler, m.satellite_id),
                    value: m.doppler.abs(),
                    threshold: 10000.0,
                    satellite_id: Some(m.satellite_id.clone()),
                });
            }
            
            count += 1;
        }

        if count > 0 {
            inconsistency_score / count as f64
        } else {
            0.0
        }
    }
}

fn group_by_constellation(measurement: &GNSSMeasurement) -> std::collections::HashMap<Constellation, Vec<f64>> {
    let mut groups = std::collections::HashMap::new();
    for m in &measurement.raw_measurements {
        groups.entry(m.constellation.clone()).or_insert_with(Vec::new).push(m.cn0);
    }
    groups
}

impl Default for SignalAnalyzer {
    fn default() -> Self {
        Self::new()
    }
}