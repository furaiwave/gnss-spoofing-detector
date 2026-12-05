use crate::models::*;
use std::sync::Mutex;
use std::collections::HashMap;

pub struct TimeAnalyzer {
    vehicle_time_offsets: Mutex<HashMap<String, Vec<(u64, f64)>>>,
    max_history: usize,
}

impl TimeAnalyzer {
    pub fn new() -> Self {
        Self {
            vehicle_time_offsets: Mutex::new(HashMap::new()),
            max_history: 100,
        }
    }

    pub fn analyze(&self, measurement: &GNSSMeasurement) -> TimeAnalysis {
        let mut anomalies = Vec::new();
        let vehicle_id = &measurement.vehicle_id;
        let timestamp = measurement.position.timestamp;

        // Calculate time offset from system time
        let system_time = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_millis() as u64;
        
        let time_offset = (timestamp as i128 - system_time as i128) as f64 / 1000.0; // seconds

        // Store time offset for drift analysis
        self.store_time_offset(vehicle_id, timestamp, time_offset);

        // Analyze time drift
        let time_drift = self.calculate_time_drift(vehicle_id);

        // Check for leap second anomalies
        let leap_second_anomaly = self.check_leap_second_anomaly(measurement, &mut anomalies);

        // Check for time synchronization anomalies
        self.check_time_sync(measurement, time_offset, time_drift, &mut anomalies);

        // Calculate spoofing indicator
        let spoofing_indicator = self.calculate_time_spoofing_indicator(
            time_offset, time_drift, leap_second_anomaly
        );

        TimeAnalysis {
            time_offset,
            time_drift,
            leap_second_anomaly,
            spoofing_indicator,
            anomalies,
        }
    }

    fn store_time_offset(&self, vehicle_id: &str, timestamp: u64, offset: f64) {
        let mut offsets = self.vehicle_time_offsets.lock().unwrap();
        let history = offsets.entry(vehicle_id.to_string()).or_insert_with(Vec::new);
        history.push((timestamp, offset));
        if history.len() > self.max_history {
            history.remove(0);
        }
    }

    fn calculate_time_drift(&self, vehicle_id: &str) -> f64 {
        let offsets = self.vehicle_time_offsets.lock().unwrap();
        let history = match offsets.get(vehicle_id) {
            Some(h) if h.len() >= 2 => h,
            _ => return 0.0,
        };

        // Linear regression to find drift rate (seconds per second)
        let n = history.len() as f64;
        let sum_t: f64 = history.iter().map(|(t, _)| *t as f64).sum();
        let sum_o: f64 = history.iter().map(|(_, o)| *o).sum();
        let sum_to: f64 = history.iter().map(|(t, o)| *t as f64 * *o).sum();
        let sum_tt: f64 = history.iter().map(|(t, _)| (*t as f64).powi(2)).sum();

        let denominator = n * sum_tt - sum_t * sum_t;
        if denominator.abs() < 1e-10 {
            return 0.0;
        }

        let drift = (n * sum_to - sum_t * sum_o) / denominator;
        drift // seconds per millisecond, convert to ppm: drift * 1e6
    }

    fn check_leap_second_anomaly(&self, measurement: &GNSSMeasurement, anomalies: &mut Vec<Anomaly>) -> bool {
        // Check if the receiver reports correct leap second information
        // GNSS time (GPS time) doesn't have leap seconds, UTC does
        // The difference should match known leap seconds (18 as of 2026)
        
        // This is a simplified check - in reality, you'd decode the navigation message
        // For now, we check if time offset is consistent with expected leap seconds
        let expected_leap_seconds = 18; // As of 2026
        
        // Check if any satellite reports leap second info (placeholder for future implementation)
        // Currently no leap_seconds field in RawMeasurement
        
        false // Placeholder
    }

    fn check_time_sync(
        &self,
        measurement: &GNSSMeasurement,
        time_offset: f64,
        time_drift: f64,
        anomalies: &mut Vec<Anomaly>,
    ) {
        // Check for large time offset (potential spoofing)
        if time_offset.abs() > 1.0 { // More than 1 second off
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::TimeSyncAnomaly,
                severity: if time_offset.abs() > 10.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                description: format!("Large time offset detected: {:.3} seconds", time_offset),
                value: time_offset.abs(),
                threshold: 1.0,
                satellite_id: None,
            });
        }

        // Check for excessive time drift (clock instability or spoofing)
        let drift_ppm = time_drift * 1_000_000.0; // Convert to parts per million
        if drift_ppm.abs() > 100.0 { // More than 100 ppm drift
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::TimeSyncAnomaly,
                severity: if drift_ppm.abs() > 1000.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                description: format!("Excessive time drift: {:.1} ppm", drift_ppm),
                value: drift_ppm.abs(),
                threshold: 100.0,
                satellite_id: None,
            });
        }

        // Check for time jumps (replay attack indicator)
        if let Some(prev) = self.get_previous_offset(measurement.vehicle_id.as_str()) {
            let jump = (time_offset - prev).abs();
            if jump > 0.1 { // 100ms jump
                anomalies.push(Anomaly {
                    anomaly_type: AnomalyType::TimeSyncAnomaly,
                    severity: if jump > 1.0 { AnomalySeverity::Critical } else { AnomalySeverity::High },
                    description: format!("Time jump detected: {:.3} seconds", jump),
                    value: jump,
                    threshold: 0.1,
                    satellite_id: None,
                });
            }
        }

        // Check for sub-millisecond precision issues (spoofed signals may have poor time resolution)
        // Currently no time_resolution field in RawMeasurement - placeholder for future implementation
    }

    fn get_previous_offset(&self, vehicle_id: &str) -> Option<f64> {
        let offsets = self.vehicle_time_offsets.lock().unwrap();
        offsets.get(vehicle_id)?.last().map(|(_, o)| *o)
    }

    fn calculate_time_spoofing_indicator(
        &self,
        time_offset: f64,
        time_drift: f64,
        _leap_second_anomaly: bool,
    ) -> f64 {
        let mut indicator = 0.0;

        // Time offset contribution
        indicator += (time_offset.abs() / 10.0).min(0.4);

        // Time drift contribution
        let drift_ppm = time_drift.abs() * 1_000_000.0;
        indicator += (drift_ppm / 1000.0).min(0.4);

        // Leap second anomaly contribution
        // indicator += if leap_second_anomaly { 0.2 } else { 0.0 };

        indicator.min(1.0)
    }
}

impl Default for TimeAnalyzer {
    fn default() -> Self {
        Self::new()
    }
}