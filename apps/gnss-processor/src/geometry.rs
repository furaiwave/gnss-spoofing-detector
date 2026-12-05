use crate::models::*;

pub struct GeometryAnalyzer {
    pdop_threshold: f64,
    hdop_threshold: f64,
    vdop_threshold: f64,
    min_satellites: usize,
    min_elevation_deg: f64,
    max_elevation_gap: f64,
}

impl GeometryAnalyzer {
    pub fn new() -> Self {
        Self {
            pdop_threshold: 6.0,
            hdop_threshold: 4.0,
            vdop_threshold: 6.0,
            min_satellites: 4,
            min_elevation_deg: 10.0,
            max_elevation_gap: 90.0,
        }
    }

    pub fn analyze(&self, measurement: &GNSSMeasurement) -> GeometryAnalysis {
        let pdop = measurement.position.pdop;
        let hdop = measurement.position.hdop;
        let vdop = measurement.position.vdop;
        let sat_count = measurement.position.satellite_count as usize;

        let mut anomalies = Vec::new();

        // Check DOP values
        if pdop > self.pdop_threshold {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SatelliteGeometryAnomaly,
                severity: if pdop > 10.0 { AnomalySeverity::High } else { AnomalySeverity::Medium },
                description: format!("High PDOP: {:.2}", pdop),
                value: pdop,
                threshold: self.pdop_threshold,
                satellite_id: None,
            });
        }

        if hdop > self.hdop_threshold {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SatelliteGeometryAnomaly,
                severity: if hdop > 8.0 { AnomalySeverity::High } else { AnomalySeverity::Medium },
                description: format!("High HDOP: {:.2}", hdop),
                value: hdop,
                threshold: self.hdop_threshold,
                satellite_id: None,
            });
        }

        if vdop > self.vdop_threshold {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SatelliteGeometryAnomaly,
                severity: if vdop > 10.0 { AnomalySeverity::High } else { AnomalySeverity::Medium },
                description: format!("High VDOP: {:.2}", vdop),
                value: vdop,
                threshold: self.vdop_threshold,
                satellite_id: None,
            });
        }

        // Check minimum satellites
        if sat_count < self.min_satellites {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SatelliteGeometryAnomaly,
                severity: AnomalySeverity::Critical,
                description: format!("Insufficient satellites: {} (minimum: {})", sat_count, self.min_satellites),
                value: sat_count as f64,
                threshold: self.min_satellites as f64,
                satellite_id: None,
            });
        }

        // Analyze satellite distribution
        let (satellite_distribution, geometry_anomaly, elevation_gap) = self.analyze_satellite_distribution(measurement);
        
        if geometry_anomaly {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SatelliteGeometryAnomaly,
                severity: AnomalySeverity::Medium,
                description: "Poor satellite geometry distribution detected".to_string(),
                value: satellite_distribution,
                threshold: 0.5,
                satellite_id: None,
            });
        }

        // Check for elevation gaps (spoofing indicator - attacker may limit visible sky)
        if elevation_gap > self.max_elevation_gap {
            anomalies.push(Anomaly {
                anomaly_type: AnomalyType::SatelliteGeometryAnomaly,
                severity: AnomalySeverity::Medium,
                description: format!("Large elevation gap detected: {:.1}°", elevation_gap),
                value: elevation_gap,
                threshold: self.max_elevation_gap,
                satellite_id: None,
            });
        }

        // Calculate spoofing indicator based on geometry
        let spoofing_indicator = self.calculate_geometry_spoofing_indicator(
            pdop, hdop, vdop, sat_count, satellite_distribution, elevation_gap
        );

        GeometryAnalysis {
            pdop,
            hdop,
            vdop,
            satellite_distribution,
            geometry_anomaly,
            spoofing_indicator,
            anomalies,
        }
    }

    fn analyze_satellite_distribution(&self, measurement: &GNSSMeasurement) -> (f64, bool, f64) {
        let mut azimuths: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.azimuth).collect();
        let elevations: Vec<f64> = measurement.raw_measurements.iter().map(|m| m.elevation).collect();

        if azimuths.is_empty() {
            return (0.0, true, 360.0);
        }

        // Sort azimuths
        azimuths.sort_by(|a, b| a.partial_cmp(b).unwrap());

        // Calculate azimuth gaps
        let mut max_azimuth_gap = 0.0;
        for i in 1..azimuths.len() {
            let gap = azimuths[i] - azimuths[i-1];
            if gap > max_azimuth_gap {
                max_azimuth_gap = gap;
            }
        }
        // Check wrap-around gap
        let wrap_gap = 360.0 - azimuths.last().unwrap() + azimuths.first().unwrap();
        if wrap_gap > max_azimuth_gap {
            max_azimuth_gap = wrap_gap;
        }

        // Elevation distribution
        let mut sorted_elevations = elevations.clone();
        sorted_elevations.sort_by(|a, b| a.partial_cmp(b).unwrap());
        
        // Calculate elevation gaps
        let mut max_elevation_gap = 0.0;
        for i in 1..sorted_elevations.len() {
            let gap = sorted_elevations[i] - sorted_elevations[i-1];
            if gap > max_elevation_gap {
                max_elevation_gap = gap;
            }
        }

        let low_elevation_count = elevations.iter().filter(|&&e| e < self.min_elevation_deg).count();
        let low_elevation_ratio = low_elevation_count as f64 / elevations.len() as f64;

        // Distribution score: lower is better (0 = perfect, 1 = poor)
        let azimuth_score = (max_azimuth_gap / 180.0).min(1.0);
        let elevation_score = low_elevation_ratio;

        let distribution_score = (azimuth_score + elevation_score) / 2.0;
        let geometry_anomaly = distribution_score > 0.5;

        // Calculate max elevation gap
        let max_elevation_gap = max_elevation_gap.max(sorted_elevations.first().unwrap_or(&0.0) + 90.0 - sorted_elevations.last().unwrap_or(&90.0));

        (distribution_score, geometry_anomaly, max_elevation_gap)
    }

    fn calculate_geometry_spoofing_indicator(
        &self,
        pdop: f64,
        hdop: f64,
        vdop: f64,
        sat_count: usize,
        distribution: f64,
        elevation_gap: f64,
    ) -> f64 {
        let mut indicator = 0.0;

        // High DOP can indicate spoofing (attacker limiting visible satellites)
        if pdop > self.pdop_threshold {
            indicator += (pdop / self.pdop_threshold - 1.0) * 0.25;
        }
        if hdop > self.hdop_threshold {
            indicator += (hdop / self.hdop_threshold - 1.0) * 0.2;
        }
        if vdop > self.vdop_threshold {
            indicator += (vdop / self.vdop_threshold - 1.0) * 0.15;
        }

        // Very low satellite count is suspicious
        if sat_count < self.min_satellites {
            indicator += 0.5;
        } else if sat_count < 6 {
            indicator += 0.2;
        }

        // Poor distribution
        indicator += distribution * 0.25;

        // Large elevation gap (attacker may block part of sky)
        if elevation_gap > self.max_elevation_gap {
            indicator += (elevation_gap / self.max_elevation_gap - 1.0) * 0.2;
        }

        indicator.min(1.0)
    }
}

impl Default for GeometryAnalyzer {
    fn default() -> Self {
        Self::new()
    }
}