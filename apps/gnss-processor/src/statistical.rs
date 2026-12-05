use crate::models::*;

pub struct StatisticalDetector {
    window_size: usize,
    history: std::collections::HashMap<String, Vec<MeasurementSnapshot>>,
}

#[derive(Clone)]
struct MeasurementSnapshot {
    _timestamp: u64,
    position: GNSSPosition,
    cn0_mean: f64,
    _cn0_std: f64,
    _doppler_mean: f64,
    _doppler_std: f64,
}

impl StatisticalDetector {
    pub fn new() -> Self {
        Self {
            window_size: 50,
            history: std::collections::HashMap::new(),
        }
    }

    pub fn detect(&mut self, measurement: &GNSSMeasurement, existing_anomalies: &[Anomaly]) -> Vec<Anomaly> {
        let mut anomalies = Vec::new();
        let vehicle_id = measurement.vehicle_id.clone();

        // Create snapshot
        let cn0_values: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.cn0).collect();
        let doppler_values: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.doppler).collect();

        let snapshot = MeasurementSnapshot {
            _timestamp: measurement.position.timestamp,
            position: measurement.position.clone(),
            cn0_mean: mean(&cn0_values),
            _cn0_std: std_dev(&cn0_values, mean(&cn0_values)),
            _doppler_mean: mean(&doppler_values),
            _doppler_std: std_dev(&doppler_values, mean(&doppler_values)),
        };

        // Store in history
        let history = self.history.entry(vehicle_id.clone()).or_insert_with(Vec::new);
        history.push(snapshot.clone());
        if history.len() > self.window_size {
            history.remove(0);
        }

        // Need at least a few measurements for statistical detection
        if history.len() < 5 {
            return anomalies;
        }

        // Clone history for use in detection methods
        let history_clone = history.clone();

        // Detect sudden changes (CUSUM-like detection)
        self.detect_sudden_changes(&vehicle_id, &history_clone, &mut anomalies);

        // Detect replay attacks (repeated patterns)
        self.detect_replay_attacks(&vehicle_id, &history_clone, &mut anomalies);

        // Detect meaconing (delayed retransmission)
        self.detect_meaconing(&vehicle_id, &history_clone, measurement, &mut anomalies);

        // Correlate with existing anomalies
        self.correlate_anomalies(measurement, existing_anomalies, &mut anomalies);

        anomalies
    }

    fn detect_sudden_changes(
        &self,
        _vehicle_id: &str,
        history: &[MeasurementSnapshot],
        anomalies: &mut Vec<Anomaly>,
    ) {
        if history.len() < 10 {
            return;
        }

        // CUSUM for C/N0 mean
        let cn0_means: Vec<f64> = history.iter().map(|s| s.cn0_mean).collect();
        let cn0_changes = detect_changepoints(&cn0_means, 2.0);
        
        for &idx in &cn0_changes {
            if idx > 0 && idx < history.len() {
                let change_magnitude = (cn0_means[idx] - cn0_means[idx - 1]).abs();
                if change_magnitude > 10.0 { // > 10 dB-Hz sudden change
                    anomalies.push(Anomaly {
                        anomaly_type: AnomalyType::SignalPowerAnomaly,
                        severity: if change_magnitude > 20.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                        description: format!("Sudden C/N0 change detected: {:.1} dB-Hz at index {}", change_magnitude, idx),
                        value: change_magnitude,
                        threshold: 10.0,
                        satellite_id: None,
                    });
                }
            }
        }

        // CUSUM for position
        let positions: Vec<(f64, f64)> = history.iter()
            .map(|s| (s.position.latitude, s.position.longitude))
            .collect();
        
        for i in 1..positions.len() {
            let dist = haversine_distance(
                positions[i-1].0, positions[i-1].1,
                positions[i].0, positions[i].1
            );
            // If position jumps more than 100m in one epoch (assuming 1Hz)
            if dist > 100.0 {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::ReplayAttack,
                    severity: if dist > 1000.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                    description: format!("Position jump detected: {:.1} meters", dist),
                    value: dist,
                    threshold: 100.0,
                    satellite_id: None,
                });
            }
        }

        // CUSUM for velocity (derived from position)
        if history.len() >= 3 {
            for i in 2..history.len() {
                let dist1 = haversine_distance(
                    history[i-2].position.latitude, history[i-2].position.longitude,
                    history[i-1].position.latitude, history[i-1].position.longitude
                );
                let dist2 = haversine_distance(
                    history[i-1].position.latitude, history[i-1].position.longitude,
                    history[i].position.latitude, history[i].position.longitude
                );
                let accel = (dist2 - dist1).abs();
                if accel > 50.0 { // > 50 m/s^2 acceleration (assuming 1Hz)
                    anomalies.push(Anomaly {
                        anomaly_type: AnomalyType::SignalPowerAnomaly,
                        severity: AnomalySeverity::High,
                        description: format!("Abnormal acceleration detected: {:.1} m/s²", accel),
                        value: accel,
                        threshold: 50.0,
                        satellite_id: None,
                    });
                }
            }
        }
    }

    fn detect_replay_attacks(
        &self,
        _vehicle_id: &str,
        history: &[MeasurementSnapshot],
        anomalies: &mut Vec<Anomaly>,
    ) {
        // Look for repeated measurement patterns
        if history.len() < 20 {
            return;
        }

        // Compare recent window with earlier windows
        let recent = &history[history.len()-10..];
        let earlier = &history[..history.len()-10];

        for i in 0..=earlier.len()-10 {
            let window = &earlier[i..i+10];
            let similarity = self.calculate_window_similarity(recent, window);
            
            if similarity > 0.95 { // 95% similar
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::ReplayAttack,
                    severity: AnomalySeverity::Critical,
                    description: format!("Replay attack suspected: measurement pattern repeated (similarity: {:.1}%)", similarity * 100.0),
                    value: similarity,
                    threshold: 0.95,
                    satellite_id: None,
                });
                break; // Only report once
            }
        }
    }

    fn detect_meaconing(
        &self,
        _vehicle_id: &str,
        history: &[MeasurementSnapshot],
        current: &GNSSMeasurement,
        anomalies: &mut Vec<Anomaly>,
    ) {
        // Meaconing: delayed retransmission of authentic signals
        // Characteristics: 
        // - Signals appear authentic but with additional delay
        // - Consistent offset in pseudoranges
        // - Doppler may show slight anomalies due to relay motion

        if history.len() < 10 {
            return;
        }

        // Check for consistent pseudorange bias
        let recent_pr: Vec<f64> = history.iter().rev().take(10)
            .map(|s| s.position.accuracy)
            .collect();
        
        let mean_accuracy = mean(&recent_pr);
        let current_accuracy = current.position.accuracy;

        // If accuracy suddenly improves but position is inconsistent, could be meaconing
        if current_accuracy < mean_accuracy * 0.5 && history.len() > 5 {
            let pos_change = haversine_distance(
                history[history.len()-2].position.latitude,
                history[history.len()-2].position.longitude,
                current.position.latitude,
                current.position.longitude
            );
            
            if pos_change > 50.0 {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::Meaconing,
                    severity: AnomalySeverity::High,
                    description: format!("Meaconing suspected: sudden accuracy improvement with position jump ({:.1}m)", pos_change),
                    value: pos_change,
                    threshold: 50.0,
                    satellite_id: None,
                });
            }
        }

        // Check for consistent time delay
        if history.len() >= 3 {
            let time_diffs: Vec<u64> = history.windows(2).map(|w| w[1]._timestamp - w[0]._timestamp).collect();
            let mean_dt = time_diffs.iter().sum::<u64>() as f64 / time_diffs.len() as f64;
            let current_dt = current.position.timestamp - history[history.len()-1]._timestamp;
            if (current_dt as f64 - mean_dt).abs() > 2.0 { // > 2ms deviation
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::Meaconing,
                    severity: AnomalySeverity::Medium,
                    description: format!("Abnormal time delay pattern: {:.1}ms vs expected {:.1}ms", current_dt as f64, mean_dt),
                    value: current_dt as f64,
                    threshold: mean_dt + 2.0,
                    satellite_id: None,
                });
            }
        }
    }

    fn correlate_anomalies(
        &self,
        _measurement: &GNSSMeasurement,
        existing_anomalies: &[Anomaly],
        anomalies: &mut Vec<Anomaly>,
    ) {
        // Cross-reference anomalies across different detection methods
        let mut sat_anomaly_count: std::collections::HashMap<String, usize> = std::collections::HashMap::new();
        
        for a in existing_anomalies {
            if let Some(sat_id) = &a.satellite_id {
                *sat_anomaly_count.entry(sat_id.clone()).or_insert(0) += 1;
            }
        }

        for (sat_id, count) in sat_anomaly_count {
            if count >= 3 {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::SignalPowerAnomaly,
                    severity: AnomalySeverity::High,
                    description: format!("Multiple anomaly types correlated on satellite {}: {} types", sat_id, count),
                    value: count as f64,
                    threshold: 3.0,
                    satellite_id: Some(sat_id),
                });
            }
        }
    }

    fn calculate_window_similarity(&self, a: &[MeasurementSnapshot], b: &[MeasurementSnapshot]) -> f64 {
        if a.len() != b.len() {
            return 0.0;
        }

        let mut similarity_sum = 0.0;
        for (sa, sb) in a.iter().zip(b.iter()) {
            // Compare C/N0 mean
            let cn0_sim = 1.0 - (sa.cn0_mean - sb.cn0_mean).abs() / 50.0;
            // Compare position
            let pos_dist = haversine_distance(
                sa.position.latitude, sa.position.longitude,
                sb.position.latitude, sb.position.longitude
            );
            let pos_sim = 1.0 - (pos_dist / 1000.0).min(1.0);
            
            similarity_sum += (cn0_sim + pos_sim) / 2.0;
        }

        similarity_sum / a.len() as f64
    }
}

impl Default for StatisticalDetector {
    fn default() -> Self {
        Self::new()
    }
}

fn haversine_distance(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    const R: f64 = 6371000.0; // Earth radius in meters
    let lat1_rad = lat1.to_radians();
    let lat2_rad = lat2.to_radians();
    let dlat = (lat2 - lat1).to_radians();
    let dlon = (lon2 - lon1).to_radians();

    let a = (dlat / 2.0).sin().powi(2) + lat1_rad.cos() * lat2_rad.cos() * (dlon / 2.0).sin().powi(2);
    let c = 2.0 * a.sqrt().atan2((1.0 - a).sqrt());
    R * c
}

pub fn mean(values: &[f64]) -> f64 {
    if values.is_empty() {
        return 0.0;
    }
    values.iter().sum::<f64>() / values.len() as f64
}

pub fn std_dev(values: &[f64], mean: f64) -> f64 {
    if values.len() < 2 {
        return 0.0;
    }
    let variance = values.iter()
        .map(|&x| (x - mean).powi(2))
        .sum::<f64>() / (values.len() - 1) as f64;
    variance.sqrt()
}

pub fn detect_outliers_modified_zscore(values: &[f64], threshold: f64) -> Vec<f64> {
    if values.len() < 3 {
        return Vec::new();
    }

    let median_val = median_f64(values);
    let mad = median_absolute_deviation(values, median_val);
    
    if mad == 0.0 {
        return Vec::new();
    }

    values.iter()
        .filter(|&&x| {
            let modified_z = 0.6745 * (x - median_val) / mad;
            modified_z.abs() > threshold
        })
        .copied()
        .collect()
}

pub fn median_f64(values: &[f64]) -> f64 {
    let mut sorted = values.to_vec();
    sorted.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let len = sorted.len();
    if len % 2 == 0 {
        (sorted[len/2 - 1] + sorted[len/2]) / 2.0
    } else {
        sorted[len/2]
    }
}

pub fn median_absolute_deviation(values: &[f64], median_val: f64) -> f64 {
    let deviations: Vec<f64> = values.iter().map(|&x| (x - median_val).abs()).collect();
    median_f64(&deviations)
}

fn detect_changepoints(values: &[f64], threshold: f64) -> Vec<usize> {
    let mut changepoints = Vec::new();
    if values.len() < 3 {
        return changepoints;
    }

    let mut mean_val = values[0];
    let mut variance = 0.0;
    let mut count = 1.0;

    for (i, &value) in values.iter().enumerate().skip(1) {
        let diff = value - mean_val;
        variance = variance * (count - 1.0) / count + diff * diff / (count + 1.0);
        mean_val = mean_val + diff / (count + 1.0);
        count += 1.0;

        if variance > 0.0 {
            let zscore = diff / variance.sqrt();
            if zscore.abs() > threshold {
                changepoints.push(i);
            }
        }
    }

    changepoints
}