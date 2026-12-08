use crate::models::*;
use crate::detection::*;
use crate::signal_analysis::*;
use crate::geometry::*;
use crate::time_analysis::{Clock, TimeAnalyzer, system_clock};
use crate::statistical::*;

pub struct SpoofingProcessor {
    signal_analyzer: SignalAnalyzer,
    geometry_analyzer: GeometryAnalyzer,
    time_analyzer: TimeAnalyzer,
    consistency_checker: ConsistencyChecker,
    statistical_detector: StatisticalDetector,
}

impl SpoofingProcessor {
    pub fn new() -> Self {
        Self::with_clock(system_clock())
    }

    /// Build a processor that takes its reference time from `clock` instead of the
    /// system clock. Used by the simulator/evaluation harness and by tests.
    pub fn with_clock(clock: Clock) -> Self {
        Self {
            signal_analyzer: SignalAnalyzer::new(),
            geometry_analyzer: GeometryAnalyzer::new(),
            time_analyzer: TimeAnalyzer::with_clock(clock),
            consistency_checker: ConsistencyChecker::new(),
            statistical_detector: StatisticalDetector::new(),
        }
    }

    pub fn process(&mut self, measurement: &GNSSMeasurement) -> anyhow::Result<SpoofingDetectionResult> {
        let timestamp = measurement.position.timestamp;
        let vehicle_id = measurement.vehicle_id.clone();

        // Run all detection algorithms
        let signal_analysis = self.signal_analyzer.analyze(measurement);
        let doppler_analysis = self.signal_analyzer.analyze_doppler(measurement);
        let consistency_check = self.consistency_checker.check(measurement);
        let geometry_analysis = self.geometry_analyzer.analyze(measurement);
        let time_analysis = self.time_analyzer.analyze(measurement);

        // Collect all anomalies (clone to avoid move issues)
        let mut anomalies = Vec::new();
        anomalies.extend(signal_analysis.anomalies.clone());
        anomalies.extend(doppler_analysis.anomalies.clone());
        anomalies.extend(consistency_check.anomalies.clone());
        anomalies.extend(geometry_analysis.anomalies.clone());
        anomalies.extend(time_analysis.anomalies.clone());

        // Run statistical detection
        let statistical_anomalies = self.statistical_detector.detect(measurement, &anomalies);
        anomalies.extend(statistical_anomalies);

        // Calculate overall confidence and risk level
        let (is_spoofed, confidence, risk_level) = self.evaluate_threat(&anomalies);

        Ok(SpoofingDetectionResult {
            vehicle_id,
            timestamp,
            is_spoofed,
            confidence,
            anomalies,
            risk_level,
            details: DetectionDetails {
                signal_power_analysis: signal_analysis,
                doppler_analysis,
                consistency_check,
                geometry_analysis,
                time_analysis,
            },
        })
    }

    fn evaluate_threat(&self, anomalies: &[Anomaly]) -> (bool, f64, RiskLevel) {
        if anomalies.is_empty() {
            return (false, 0.0, RiskLevel::Safe);
        }

        // Count anomalies by severity
        let critical_count = anomalies.iter().filter(|a| a.severity == AnomalySeverity::Critical).count();
        let high_count = anomalies.iter().filter(|a| a.severity == AnomalySeverity::High).count();
        let medium_count = anomalies.iter().filter(|a| a.severity == AnomalySeverity::Medium).count();
        let low_count = anomalies.iter().filter(|a| a.severity == AnomalySeverity::Low).count();

        // Calculate weighted confidence
        let weight_critical = 1.0;
        let weight_high = 0.7;
        let weight_medium = 0.4;
        let weight_low = 0.1;

        let total_weight = critical_count as f64 * weight_critical
            + high_count as f64 * weight_high
            + medium_count as f64 * weight_medium
            + low_count as f64 * weight_low;

        let max_possible = anomalies.len() as f64 * weight_critical;
        let confidence = (total_weight / max_possible).min(1.0);

        // Determine risk level
        let risk_level = if critical_count > 0 || confidence > 0.8 {
            RiskLevel::Critical
        } else if high_count > 0 || confidence > 0.6 {
            RiskLevel::Danger
        } else if medium_count > 0 || confidence > 0.3 {
            RiskLevel::Warning
        } else {
            RiskLevel::Safe
        };

        let is_spoofed = matches!(risk_level, RiskLevel::Danger | RiskLevel::Critical);

        (is_spoofed, confidence, risk_level)
    }
}

impl Default for SpoofingProcessor {
    fn default() -> Self {
        Self::new()
    }
}