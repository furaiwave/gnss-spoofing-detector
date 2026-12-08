export interface GNSSPosition {
  latitude: number;
  longitude: number;
  altitude: number;
  accuracy: number;
  timestamp: number;
  satelliteCount: number;
  hdop: number;
  vdop: number;
  pdop: number;
}

export interface GNSSMeasurement {
  vehicleId: string;
  position: GNSSPosition;
  signalQuality: SignalQuality;
  rawMeasurements: RawMeasurement[];
}

export interface SignalQuality {
  snr: number[];
  cn0: number[];
  elevation: number[];
  azimuth: number[];
  pseudorange: number[];
  carrierPhase: number[];
  doppler: number[];
}

/**
 * One satellite signal in one epoch.
 *
 * Units expected by the detector (the consistency check relies on them):
 * - `pseudorange` and `carrierPhase` in metres. Receivers that output the carrier phase in
 *   cycles (RINEX, most receiver APIs) must multiply it by the carrier wavelength first.
 * - `doppler` in Hz with the RINEX sign: doppler = -rangeRate / wavelength
 *   (positive for an approaching satellite).
 * - `cn0` in dB-Hz, `snr` in dB, `elevation`/`azimuth` in degrees.
 * - `position.timestamp` in milliseconds since the Unix epoch, GNSS-derived.
 */
export interface RawMeasurement {
  satelliteId: string;
  constellation: Constellation;
  frequency: Frequency;
  snr: number;
  cn0: number;
  elevation: number;
  azimuth: number;
  pseudorange: number;
  carrierPhase: number;
  doppler: number;
  multipathIndicator: number;
}

export type Constellation = 'GPS' | 'GLONASS' | 'GALILEO' | 'BEIDOU' | 'QZSS' | 'NAVIC';
export type Frequency = 'L1' | 'L2' | 'L5' | 'E1' | 'E5a' | 'E5b' | 'E6' | 'B1' | 'B2' | 'B3';

export interface SpoofingDetectionResult {
  vehicleId: string;
  timestamp: number;
  isSpoofed: boolean;
  confidence: number;
  anomalies: Anomaly[];
  riskLevel: RiskLevel;
  details: DetectionDetails;
}

export interface Anomaly {
  type: AnomalyType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  value: number;
  threshold: number;
  satelliteId?: string;
}

export type AnomalyType =
  | 'signal_power_anomaly'
  | 'doppler_shift_anomaly'
  | 'pseudorange_inconsistency'
  | 'carrier_phase_jump'
  | 'satellite_geometry_anomaly'
  | 'time_sync_anomaly'
  | 'multipath_spike'
  | 'constellation_mismatch'
  | 'replay_attack'
  | 'meaconing';

export type RiskLevel = 'safe' | 'warning' | 'danger' | 'critical';

export interface DetectionDetails {
  signalPowerAnalysis: SignalPowerAnalysis;
  dopplerAnalysis: DopplerAnalysis;
  consistencyCheck: ConsistencyCheck;
  geometryAnalysis: GeometryAnalysis;
  timeAnalysis: TimeAnalysis;
}

export interface SignalPowerAnalysis {
  meanCn0: number;
  stdCn0: number;
  outliers: number[];
  spoofingIndicator: number;
  anomalies: Anomaly[];
}

export interface DopplerAnalysis {
  meanDoppler: number;
  dopplerSpread: number;
  unexpectedShifts: number[];
  spoofingIndicator: number;
  anomalies: Anomaly[];
}

export interface ConsistencyCheck {
  pseudorangeResiduals: number[];
  carrierPhaseResiduals: number[];
  inconsistencyScore: number;
  spoofingIndicator: number;
  anomalies: Anomaly[];
}

export interface GeometryAnalysis {
  pdop: number;
  hdop: number;
  vdop: number;
  satelliteDistribution: number;
  geometryAnomaly: boolean;
  spoofingIndicator: number;
  anomalies: Anomaly[];
}

export interface TimeAnalysis {
  timeOffset: number;
  timeDrift: number;
  leapSecondAnomaly: boolean;
  spoofingIndicator: number;
  anomalies: Anomaly[];
}

export interface Vehicle {
  id: string;
  name: string;
  imei: string;
  status: VehicleStatus;
  lastPosition?: GNSSPosition;
  lastDetection?: SpoofingDetectionResult;
  createdAt: number;
  updatedAt: number;
}

export type VehicleStatus = 'online' | 'offline' | 'warning' | 'danger' | 'unknown';

export interface Alert {
  id: string;
  vehicleId: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  detectionResult: SpoofingDetectionResult;
  acknowledged: boolean;
  createdAt: number;
  acknowledgedAt?: number;
  acknowledgedBy?: string;
}

export type AlertType = 'spoofing_detected' | 'signal_anomaly' | 'vehicle_offline' | 'geometry_warning' | 'system_error';
export type AlertSeverity = 'info' | 'warning' | 'danger' | 'critical';

export interface WebSocketMessage<T = unknown> {
  type: string;
  payload: T;
  timestamp: number;
}

export interface VehicleTelemetryMessage extends WebSocketMessage<GNSSMeasurement> {
  type: 'vehicle:telemetry';
}

export interface DetectionResultMessage extends WebSocketMessage<SpoofingDetectionResult> {
  type: 'detection:result';
}

export interface AlertMessage extends WebSocketMessage<Alert> {
  type: 'alert:created';
}

export interface VehicleStatusMessage extends WebSocketMessage<{ vehicleId: string; status: VehicleStatus }> {
  type: 'vehicle:status';
}

export type ServerMessage =
  | VehicleTelemetryMessage
  | DetectionResultMessage
  | AlertMessage
  | VehicleStatusMessage;

export interface ClientMessage extends WebSocketMessage<unknown> {
  type: 'subscribe' | 'unsubscribe' | 'acknowledge_alert' | 'request_history';
  payload: {
    vehicleIds?: string[];
    alertId?: string;
    timeRange?: { start: number; end: number };
  };
}