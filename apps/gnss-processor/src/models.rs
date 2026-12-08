use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ProcessorRequest {
    pub r#type: String,
    pub id: String,
    pub measurement: GNSSMeasurement,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ProcessorResponse {
    pub id: String,
    pub result: SpoofingDetectionResult,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct GNSSMeasurement {
    pub vehicle_id: String,
    pub position: GNSSPosition,
    pub signal_quality: SignalQuality,
    pub raw_measurements: Vec<RawMeasurement>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct GNSSPosition {
    pub latitude: f64,
    pub longitude: f64,
    pub altitude: f64,
    pub accuracy: f64,
    pub timestamp: u64,
    pub satellite_count: u32,
    pub hdop: f64,
    pub vdop: f64,
    pub pdop: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SignalQuality {
    pub snr: Vec<f64>,
    pub cn0: Vec<f64>,
    pub elevation: Vec<f64>,
    pub azimuth: Vec<f64>,
    pub pseudorange: Vec<f64>,
    pub carrier_phase: Vec<f64>,
    pub doppler: Vec<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RawMeasurement {
    pub satellite_id: String,
    pub constellation: Constellation,
    pub frequency: Frequency,
    pub snr: f64,
    pub cn0: f64,
    pub elevation: f64,
    pub azimuth: f64,
    pub pseudorange: f64,
    pub carrier_phase: f64,
    pub doppler: f64,
    pub multipath_indicator: f64,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "UPPERCASE")]
pub enum Constellation {
    GPS,
    GLONASS,
    GALILEO,
    BEIDOU,
    QZSS,
    NAVIC,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "UPPERCASE")]
pub enum Frequency {
    L1,
    L2,
    L5,
    E1,
    // Container-level UPPERCASE would produce "E5A"/"E5B"; the shared TypeScript type uses "E5a"/"E5b".
    #[serde(rename = "E5a")]
    E5a,
    #[serde(rename = "E5b")]
    E5b,
    E6,
    B1,
    B2,
    B3,
}

impl Frequency {
    /// Carrier wavelength in metres.
    pub fn wavelength_m(&self) -> f64 {
        const C: f64 = 299_792_458.0;
        let mhz = match self {
            Frequency::L1 | Frequency::E1 => 1575.42,
            Frequency::L2 => 1227.60,
            Frequency::L5 | Frequency::E5a => 1176.45,
            Frequency::E5b | Frequency::B2 => 1207.14,
            Frequency::E6 => 1278.75,
            Frequency::B1 => 1561.098,
            Frequency::B3 => 1268.52,
        };
        C / (mhz * 1.0e6)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SpoofingDetectionResult {
    pub vehicle_id: String,
    pub timestamp: u64,
    pub is_spoofed: bool,
    pub confidence: f64,
    pub anomalies: Vec<Anomaly>,
    pub risk_level: RiskLevel,
    pub details: DetectionDetails,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Anomaly {
    pub anomaly_type: AnomalyType,
    pub severity: AnomalySeverity,
    pub description: String,
    pub value: f64,
    pub threshold: f64,
    pub satellite_id: Option<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "snake_case")]
pub enum AnomalyType {
    SignalPowerAnomaly,
    DopplerShiftAnomaly,
    PseudorangeInconsistency,
    CarrierPhaseJump,
    SatelliteGeometryAnomaly,
    TimeSyncAnomaly,
    MultipathSpike,
    ConstellationMismatch,
    ReplayAttack,
    Meaconing,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "lowercase")]
pub enum AnomalySeverity {
    Low,
    Medium,
    High,
    Critical,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "lowercase")]
pub enum RiskLevel {
    Safe,
    Warning,
    Danger,
    Critical,
}

impl Default for RiskLevel {
    fn default() -> Self {
        RiskLevel::Safe
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct DetectionDetails {
    pub signal_power_analysis: SignalPowerAnalysis,
    pub doppler_analysis: DopplerAnalysis,
    pub consistency_check: ConsistencyCheck,
    pub geometry_analysis: GeometryAnalysis,
    pub time_analysis: TimeAnalysis,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct SignalPowerAnalysis {
    pub mean_cn0: f64,
    pub std_cn0: f64,
    pub outliers: Vec<f64>,
    pub spoofing_indicator: f64,
    pub anomalies: Vec<Anomaly>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct DopplerAnalysis {
    pub mean_doppler: f64,
    pub doppler_spread: f64,
    pub unexpected_shifts: Vec<f64>,
    pub spoofing_indicator: f64,
    pub anomalies: Vec<Anomaly>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct ConsistencyCheck {
    pub pseudorange_residuals: Vec<f64>,
    pub carrier_phase_residuals: Vec<f64>,
    pub inconsistency_score: f64,
    pub spoofing_indicator: f64,
    pub anomalies: Vec<Anomaly>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct GeometryAnalysis {
    pub pdop: f64,
    pub hdop: f64,
    pub vdop: f64,
    pub satellite_distribution: f64,
    pub geometry_anomaly: bool,
    pub spoofing_indicator: f64,
    pub anomalies: Vec<Anomaly>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct TimeAnalysis {
    pub time_offset: f64,
    pub time_drift: f64,
    pub leap_second_anomaly: bool,
    pub spoofing_indicator: f64,
    pub anomalies: Vec<Anomaly>,
}