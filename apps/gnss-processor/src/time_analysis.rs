use crate::models::*;
use std::sync::{Arc, Mutex};
use std::collections::VecDeque;
use std::collections::HashMap;

/// Source of the reference ("trusted") time in milliseconds since the Unix epoch.
pub type Clock = Arc<dyn Fn() -> u64 + Send + Sync>;

/// Wall-clock reference time used in production.
pub fn system_clock() -> Clock {
    Arc::new(|| {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0)
    })
}

pub struct TimeAnalyzer {
    vehicle_time_offsets: Mutex<HashMap<String, VecDeque<(u64, f64)>>>,
    max_history: usize,
    clock: Clock,
}

impl TimeAnalyzer {
    pub fn new() -> Self {
        Self::with_clock(system_clock())
    }

    /// Use a custom reference clock (e.g. simulated time for offline evaluation and tests).
    pub fn with_clock(clock: Clock) -> Self {
        Self {
            vehicle_time_offsets: Mutex::new(HashMap::new()),
            max_history: 100,
            clock,
        }
    }

    pub fn analyze(&self, measurement: &GNSSMeasurement) -> TimeAnalysis {
        let mut anomalies = Vec::new();
        let vehicle_id = &measurement.vehicle_id;
        let timestamp = measurement.position.timestamp;

        // Calculate time offset from the reference clock
        let system_time = (self.clock)();

        let time_offset = (timestamp as i128 - system_time as i128) as f64 / 1000.0; // seconds

        // The previous offset must be read BEFORE the current one is stored,
        // otherwise the jump check below would compare the sample with itself.
        let previous_offset = self.get_previous_offset(vehicle_id);

        // Store time offset for drift analysis
        self.store_time_offset(vehicle_id, timestamp, time_offset);

        // Analyze time drift
        let time_drift = self.calculate_time_drift(vehicle_id);

        // Check for leap second anomalies
        let leap_second_anomaly = self.check_leap_second_anomaly(measurement, &mut anomalies);

        // Check for time synchronization anomalies
        self.check_time_sync(time_offset, time_drift, previous_offset, &mut anomalies);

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
        let history = offsets.entry(vehicle_id.to_string()).or_insert_with(VecDeque::new);
        history.push_back((timestamp, offset));
        while history.len() > self.max_history {
            history.pop_front();
        }
    }

    fn calculate_time_drift(&self, vehicle_id: &str) -> f64 {
        let offsets = self.vehicle_time_offsets.lock().unwrap();
        let history = match offsets.get(vehicle_id) {
            Some(h) if h.len() >= 2 => h,
            _ => return 0.0,
        };

        // Least-squares slope of offset [s] against time [s]  ->  drift in s/s.
        // Time is taken relative to the first sample: absolute epoch milliseconds
        // (~1.7e12) squared lose all precision in f64 and made the old formula
        // return numerical noise.
        let t0 = history[0].0;
        let n = history.len() as f64;
        let ts: Vec<f64> = history.iter().map(|(t, _)| (*t as f64 - t0 as f64) / 1000.0).collect();
        let t_mean = ts.iter().sum::<f64>() / n;
        let o_mean = history.iter().map(|(_, o)| *o).sum::<f64>() / n;

        let mut num = 0.0;
        let mut den = 0.0;
        for (t, (_, o)) in ts.iter().zip(history.iter()) {
            num += (t - t_mean) * (o - o_mean);
            den += (t - t_mean) * (t - t_mean);
        }
        if den < 1e-12 {
            return 0.0;
        }

        let drift = num / den;
        drift // seconds per second; multiply by 1e6 for ppm
    }

    fn check_leap_second_anomaly(&self, _measurement: &GNSSMeasurement, _anomalies: &mut Vec<Anomaly>) -> bool {
        // Check if the receiver reports correct leap second information
        // GNSS time (GPS time) doesn't have leap seconds, UTC does
        // The difference should match known leap seconds (18 as of 2026)
        
        // This is a simplified check - in reality, you'd decode the navigation message
        // For now, we check if time offset is consistent with expected leap seconds
        // Check if any satellite reports leap second info (placeholder for future implementation)
        // Currently no leap_seconds field in RawMeasurement
        
        false // Placeholder
    }

    fn check_time_sync(
        &self,
        time_offset: f64,
        time_drift: f64,
        previous_offset: Option<f64>,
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
        if let Some(prev) = previous_offset {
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
        offsets.get(vehicle_id)?.back().map(|(_, o)| *o)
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