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
            // 10 minutes at 1 Hz. Replay detection can only recognise a recording that is
            // still inside this window, so it bounds the replay lag that can be caught.
            window_size: 600,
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

        // Only the newest epoch is evaluated. Re-scanning the whole window on every call
        // re-reported one single event for the next `window_size` epochs.
        let newest = history.len() - 1;
        for &idx in cn0_changes.iter().filter(|&&i| i == newest) {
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

        // Kinematic plausibility of the newest epoch, using the real time step between epochs.
        let cur = &history[newest];
        let prev = &history[newest - 1];
        let dt = (cur._timestamp as i64 - prev._timestamp as i64) as f64 / 1000.0;
        if dt > 0.0 {
            let dist = haversine_distance(
                prev.position.latitude, prev.position.longitude,
                cur.position.latitude, cur.position.longitude,
            );
            let speed = dist / dt;
            const MAX_SPEED_MPS: f64 = 100.0; // 360 km/h: far beyond any fleet vehicle
            if speed > MAX_SPEED_MPS {
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::ReplayAttack,
                    severity: if speed > 10.0 * MAX_SPEED_MPS { AnomalySeverity::Critical } else { AnomalySeverity::High },
                    description: format!("Position jump detected: {:.1} meters in {:.1} s", dist, dt),
                    value: speed,
                    threshold: MAX_SPEED_MPS,
                    satellite_id: None,
                });
            }

            // Acceleration from the previous step's speed
            let pprev = &history[newest - 2];
            let dt_prev = (prev._timestamp as i64 - pprev._timestamp as i64) as f64 / 1000.0;
            if dt_prev > 0.0 {
                let prev_speed = haversine_distance(
                    pprev.position.latitude, pprev.position.longitude,
                    prev.position.latitude, prev.position.longitude,
                ) / dt_prev;
                let accel = (speed - prev_speed).abs() / dt;
                const MAX_ACCEL_MPS2: f64 = 50.0;
                if accel > MAX_ACCEL_MPS2 {
                    anomalies.push(Anomaly {
                        anomaly_type: AnomalyType::SignalPowerAnomaly,
                        severity: AnomalySeverity::High,
                        description: format!("Abnormal acceleration detected: {:.1} m/s²", accel),
                        value: accel,
                        threshold: MAX_ACCEL_MPS2,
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

        // A stationary receiver repeats itself legitimately, so a repeated pattern
        // only means something when the vehicle actually moved during the window.
        let path_length: f64 = recent.windows(2)
            .map(|w| haversine_distance(
                w[0].position.latitude, w[0].position.longitude,
                w[1].position.latitude, w[1].position.longitude,
            ))
            .sum();
        if path_length < 20.0 {
            return;
        }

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
        // `history` already contains the current epoch as its last element, so the current
        // step is the last difference and the reference is the median of the earlier ones.
        // (The old code compared the epoch with itself, giving 0 ms vs ~1000 ms, and
        // panicked in release builds when a timestamp went backwards.)
        if history.len() >= 4 {
            let time_diffs: Vec<f64> = history.windows(2)
                .map(|w| (w[1]._timestamp as i64 - w[0]._timestamp as i64) as f64)
                .collect();
            if let Some((&current_dt, earlier)) = time_diffs.split_last() {
                let typical_dt = median_f64(earlier);
                if (current_dt - typical_dt).abs() > 2.0 { // > 2 ms deviation
                    anomalies.push(Anomaly {
                        anomaly_type: AnomalyType::Meaconing,
                        severity: AnomalySeverity::Medium,
                        description: format!("Abnormal time delay pattern: {:.1}ms vs expected {:.1}ms", current_dt, typical_dt),
                        value: current_dt,
                        threshold: typical_dt + 2.0,
                        satellite_id: None,
                    });
                }
            }
        }
    }

    fn correlate_anomalies(
        &self,
        _measurement: &GNSSMeasurement,
        existing_anomalies: &[Anomaly],
        anomalies: &mut Vec<Anomaly>,
    ) {
        // Cross-reference anomalies across different detection methods: count DISTINCT
        // anomaly types per satellite. (Counting raw anomalies made a single weak signal,
        // which legitimately trips C/N0, SNR and multipath checks together, look "correlated".)
        let mut sat_anomaly_types: std::collections::HashMap<String, std::collections::HashSet<AnomalyType>> =
            std::collections::HashMap::new();

        for a in existing_anomalies {
            if let Some(sat_id) = &a.satellite_id {
                sat_anomaly_types.entry(sat_id.clone()).or_default().insert(a.anomaly_type);
            }
        }

        for (sat_id, types) in sat_anomaly_types {
            let count = types.len();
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
            // Compare C/N0 mean: identical within ~2 dB-Hz
            let cn0_sim = (1.0 - (sa.cn0_mean - sb.cn0_mean).abs() / 2.0).max(0.0);
            // Compare position: identical within ~10 m (receiver noise on a replayed signal).
            // The old tolerances (50 dB-Hz / 1 km) rated any slow vehicle as "replayed".
            let pos_dist = haversine_distance(
                sa.position.latitude, sa.position.longitude,
                sb.position.latitude, sb.position.longitude
            );
            let pos_sim = (1.0 - pos_dist / 10.0).max(0.0);
            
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
    sorted.sort_by(|a, b| a.total_cmp(b));
    let len = sorted.len();
    if len == 0 {
        return 0.0;
    }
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