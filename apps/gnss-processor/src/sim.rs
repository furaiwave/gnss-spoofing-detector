//! Deterministic GNSS scenario simulator.
//!
//! Produces a stream of 1 Hz [`GNSSMeasurement`]s for one vehicle, either clean or
//! under a simulated spoofing attack, so that the detector can be evaluated
//! reproducibly (same seed -> same data) and without real GNSS hardware.
//!
//! This is a *signal-level plausibility model*, not an RF simulator: it reproduces the
//! relations the detectors rely on (code/carrier/Doppler consistency, C/N0 spread,
//! kinematics, timestamps), with Gaussian noise. Results obtained on it say how the
//! detection logic behaves on these attack models, not how it would perform against
//! a real SDR spoofer. See the README section "Evaluation".
//!
//! Conventions: `pseudorange` and `carrierPhase` in metres (carrier phase scaled by the
//! wavelength, with a constant per-satellite ambiguity), `doppler = -rangeRate / wavelength`.

use crate::models::*;
use rand::{rngs::StdRng, Rng, SeedableRng};
use std::f64::consts::PI;

const START_TIME_MS: u64 = 1_760_000_000_000;
const ORIGIN_LAT: f64 = 50.4501;
const ORIGIN_LON: f64 = 30.5234;
const M_PER_DEG_LAT: f64 = 111_320.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Motion {
    Stationary,
    Driving,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Environment {
    /// 12 satellites, strong signals, low multipath.
    OpenSky,
    /// 7 satellites, weaker signals, multipath and short blockages (genuine, not spoofing).
    Urban,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Attack {
    None,
    /// Spoofer takes over and moves the position instantly. Carrier phase stays continuous
    /// (carrier-aligned spoofer), only the code phase jumps. Single-source power.
    PositionJump { offset_m: f64 },
    /// Spoofer takes over smoothly and drags the position away at `rate_mps`. Code, carrier
    /// and Doppler are mutually consistent; only the single-source power betrays it.
    DragOff { rate_mps: f64 },
    /// Authentic signals relayed from another location: code and carrier shift together,
    /// power stays natural.
    Meaconing { offset_m: f64 },
    /// Recorded signals from `lag_s` seconds ago are re-broadcast with the current time.
    Replay { lag_s: u64 },
    /// Only the GNSS time is shifted by `offset_s`.
    TimeShift { offset_s: f64 },
}

#[derive(Debug, Clone)]
pub struct Scenario {
    pub name: &'static str,
    pub description: &'static str,
    pub motion: Motion,
    pub environment: Environment,
    pub attack: Attack,
}

impl Scenario {
    pub fn is_attack(&self) -> bool {
        self.attack != Attack::None
    }
}

#[derive(Debug, Clone, Copy)]
pub struct SimConfig {
    pub seed: u64,
    pub duration_s: u64,
    pub attack_start_s: u64,
}

impl Default for SimConfig {
    fn default() -> Self {
        Self { seed: 1, duration_s: 300, attack_start_s: 120 }
    }
}

/// One simulated epoch: what the receiver reports plus the ground truth for scoring.
#[derive(Debug, Clone)]
pub struct Epoch {
    pub measurement: GNSSMeasurement,
    /// Trusted reference time at which this epoch arrives (what the server clock shows).
    pub reference_time_ms: u64,
    pub under_attack: bool,
}

/// The standard evaluation suite.
pub fn scenarios() -> Vec<Scenario> {
    use Attack::*;
    use Environment::*;
    use Motion::*;
    vec![
        Scenario { name: "clean_open_driving", description: "Open sky, vehicle driving, no attack", motion: Driving, environment: OpenSky, attack: Attack::None },
        Scenario { name: "clean_open_parked", description: "Open sky, vehicle parked, no attack", motion: Stationary, environment: OpenSky, attack: Attack::None },
        Scenario { name: "clean_urban_driving", description: "Urban canyon, blockages and multipath, no attack", motion: Driving, environment: Urban, attack: Attack::None },
        Scenario { name: "position_jump", description: "Instant 800 m position jump, carrier-aligned, uniform power", motion: Driving, environment: OpenSky, attack: PositionJump { offset_m: 800.0 } },
        Scenario { name: "drag_off", description: "Smooth drag-off at 3 m/s, consistent code/carrier/Doppler", motion: Driving, environment: OpenSky, attack: DragOff { rate_mps: 3.0 } },
        Scenario { name: "meaconing", description: "Relayed authentic signals, 2 km displacement, natural power", motion: Driving, environment: OpenSky, attack: Meaconing { offset_m: 2000.0 } },
        Scenario { name: "replay_driving", description: "Replay of signals recorded 90 s earlier, vehicle driving", motion: Driving, environment: OpenSky, attack: Replay { lag_s: 90 } },
        Scenario { name: "replay_parked", description: "Replay of signals recorded 90 s earlier, vehicle parked", motion: Stationary, environment: OpenSky, attack: Replay { lag_s: 90 } },
        Scenario { name: "time_shift", description: "GNSS time shifted by 5 s, nothing else", motion: Driving, environment: OpenSky, attack: TimeShift { offset_s: 5.0 } },
    ]
}

fn gauss(rng: &mut StdRng, sigma: f64) -> f64 {
    let u1: f64 = rng.gen_range(f64::EPSILON..1.0);
    let u2: f64 = rng.gen();
    sigma * (-2.0 * u1.ln()).sqrt() * (2.0 * PI * u2).cos()
}

struct Sat {
    id: String,
    constellation: Constellation,
    frequency: Frequency,
    elevation: f64,
    azimuth: f64,
    rr_amplitude: f64,
    rr_phase: f64,
    range: f64,
    ambiguity: f64,
    prev_rr: f64,
}

/// Unit line-of-sight (east, north) components for a satellite.
fn los_en(elevation_deg: f64, azimuth_deg: f64) -> (f64, f64) {
    let el = elevation_deg.to_radians();
    let az = azimuth_deg.to_radians();
    (el.cos() * az.sin(), el.cos() * az.cos())
}

fn clean_stream(scenario: &Scenario, cfg: &SimConfig, rng: &mut StdRng) -> Vec<GNSSMeasurement> {
    let urban = scenario.environment == Environment::Urban;
    let n = if urban { 7 } else { 12 };

    let mut sats: Vec<Sat> = (0..n)
        .map(|i| {
            let (constellation, frequency, prefix) = match i % 3 {
                0 => (Constellation::GPS, Frequency::L1, 'G'),
                1 => (Constellation::GALILEO, Frequency::E1, 'E'),
                _ => (Constellation::BEIDOU, Frequency::B1, 'C'),
            };
            let (el_min, el_span) = if urban { (10.0, 60.0) } else { (15.0, 65.0) };
            let elevation = el_min + el_span * (i as f64 + rng.gen::<f64>()) / n as f64;
            let azimuth = 360.0 * (((i * 5) % n) as f64 + rng.gen::<f64>()) / n as f64;
            Sat {
                id: format!("{}{:02}", prefix, i + 1),
                constellation,
                frequency,
                elevation,
                azimuth,
                rr_amplitude: rng.gen_range(300.0..650.0),
                rr_phase: rng.gen_range(0.0..2.0 * PI),
                range: 2.2e7 + i as f64 * 1.5e5,
                ambiguity: rng.gen_range(-1.0e4..1.0e4),
                prev_rr: 0.0,
            }
        })
        .collect();

    // Receiver kinematics (local east/north metres)
    let (mut east, mut north) = (0.0_f64, 0.0_f64);
    let mut heading: f64 = rng.gen_range(0.0..2.0 * PI);
    let mut speed: f64 = if scenario.motion == Motion::Driving { 14.0 } else { 0.0 };

    let (pos_sigma, accuracy, pdop, hdop, vdop) = if urban {
        (3.0, 8.0, 3.8, 2.6, 2.8)
    } else {
        (1.0, 3.0, 1.6, 0.9, 1.3)
    };

    let mut out = Vec::with_capacity(cfg.duration_s as usize);
    let omega = 2.0 * PI / 20_000.0;

    for k in 0..cfg.duration_s {
        let t_ms = START_TIME_MS + k * 1000;

        if scenario.motion == Motion::Driving {
            heading += gauss(rng, 0.03);
            speed = (speed + gauss(rng, 0.4)).clamp(5.0, 25.0);
        }
        let (v_e, v_n) = (speed * heading.sin(), speed * heading.cos());
        east += v_e;
        north += v_n;

        let mut raw = Vec::with_capacity(n);
        for s in sats.iter_mut() {
            let (u_e, u_n) = los_en(s.elevation, s.azimuth);
            let sat_rr = s.rr_amplitude * (omega * k as f64 + s.rr_phase).cos();
            let rr = sat_rr - (v_e * u_e + v_n * u_n);

            // Trapezoidal range integration; the detector's Doppler check uses the same rule.
            if k == 0 {
                s.prev_rr = rr;
            } else {
                s.range += 0.5 * (s.prev_rr + rr);
                s.prev_rr = rr;
            }

            let sin_el = s.elevation.to_radians().sin();
            let (mut cn0, multipath, snr_noise) = if urban {
                let mut c = 30.0 + 12.0 * sin_el + gauss(rng, 2.5);
                if rng.gen::<f64>() < 0.03 {
                    c -= 15.0; // short blockage
                }
                (c, 0.15 + 0.3 * (1.0 - sin_el) + 0.2 * gauss(rng, 1.0).abs(), 0.8)
            } else {
                (
                    33.0 + 14.0 * sin_el + gauss(rng, 1.5),
                    0.05 + 0.25 * (1.0 - sin_el) + 0.03 * gauss(rng, 1.0).abs(),
                    0.5,
                )
            };
            cn0 = cn0.max(5.0);

            let wavelength = s.frequency.wavelength_m();
            raw.push(RawMeasurement {
                satellite_id: s.id.clone(),
                constellation: s.constellation,
                frequency: s.frequency,
                snr: cn0 + gauss(rng, snr_noise),
                cn0,
                elevation: s.elevation,
                azimuth: s.azimuth,
                pseudorange: s.range + gauss(rng, 0.5),
                carrier_phase: s.range + s.ambiguity + gauss(rng, 0.003),
                doppler: -rr / wavelength + gauss(rng, 0.1),
                multipath_indicator: multipath,
            });
        }

        let lat = ORIGIN_LAT + (north + gauss(rng, pos_sigma)) / M_PER_DEG_LAT;
        let lon = ORIGIN_LON + (east + gauss(rng, pos_sigma)) / (M_PER_DEG_LAT * ORIGIN_LAT.to_radians().cos());

        out.push(build_measurement(
            lat,
            lon,
            accuracy,
            t_ms,
            n as u32,
            [pdop + gauss(rng, 0.05), hdop + gauss(rng, 0.05), vdop + gauss(rng, 0.05)],
            raw,
        ));
    }
    out
}

fn build_measurement(
    lat: f64,
    lon: f64,
    accuracy: f64,
    timestamp: u64,
    satellite_count: u32,
    dop: [f64; 3],
    raw: Vec<RawMeasurement>,
) -> GNSSMeasurement {
    let signal_quality = SignalQuality {
        snr: raw.iter().map(|m| m.snr).collect(),
        cn0: raw.iter().map(|m| m.cn0).collect(),
        elevation: raw.iter().map(|m| m.elevation).collect(),
        azimuth: raw.iter().map(|m| m.azimuth).collect(),
        pseudorange: raw.iter().map(|m| m.pseudorange).collect(),
        carrier_phase: raw.iter().map(|m| m.carrier_phase).collect(),
        doppler: raw.iter().map(|m| m.doppler).collect(),
    };
    GNSSMeasurement {
        vehicle_id: "SIM-001".to_string(),
        position: GNSSPosition {
            latitude: lat,
            longitude: lon,
            altitude: 120.0,
            accuracy,
            timestamp,
            satellite_count,
            pdop: dop[0],
            hdop: dop[1],
            vdop: dop[2],
        },
        signal_quality,
        raw_measurements: raw,
    }
}

/// Rewrite `m` so that the redundant `signal_quality` arrays follow `raw_measurements`.
fn sync_quality(m: &mut GNSSMeasurement) {
    let raw = &m.raw_measurements;
    m.signal_quality = SignalQuality {
        snr: raw.iter().map(|r| r.snr).collect(),
        cn0: raw.iter().map(|r| r.cn0).collect(),
        elevation: raw.iter().map(|r| r.elevation).collect(),
        azimuth: raw.iter().map(|r| r.azimuth).collect(),
        pseudorange: raw.iter().map(|r| r.pseudorange).collect(),
        carrier_phase: raw.iter().map(|r| r.carrier_phase).collect(),
        doppler: raw.iter().map(|r| r.doppler).collect(),
    };
}

/// Range change of every satellite caused by displacing the receiver by (east, north) metres.
fn range_shift(m: &GNSSMeasurement, east: f64, north: f64) -> Vec<f64> {
    m.raw_measurements
        .iter()
        .map(|r| {
            let (u_e, u_n) = los_en(r.elevation, r.azimuth);
            -(east * u_e + north * u_n)
        })
        .collect()
}

fn shift_position(m: &mut GNSSMeasurement, east: f64, north: f64) {
    m.position.latitude += north / M_PER_DEG_LAT;
    m.position.longitude += east / (M_PER_DEG_LAT * ORIGIN_LAT.to_radians().cos());
}

/// Offset of the drag-off at `s` seconds after onset: a 40 s quadratic ramp up to `rate`,
/// then constant speed (keeps code/carrier/Doppler mutually consistent).
fn drag_offset(rate: f64, s: f64) -> f64 {
    const RAMP: f64 = 40.0;
    if s <= 0.0 {
        0.0
    } else if s < RAMP {
        rate * s * s / (2.0 * RAMP)
    } else {
        rate * (s - RAMP / 2.0)
    }
}

/// Generate the full stream for `scenario`.
pub fn generate(scenario: &Scenario, cfg: &SimConfig) -> Vec<Epoch> {
    let mut rng = StdRng::seed_from_u64(cfg.seed);
    let clean = clean_stream(scenario, cfg, &mut rng);
    let start = cfg.attack_start_s as usize;

    let mut epochs = Vec::with_capacity(clean.len());
    for (k, base) in clean.iter().enumerate() {
        let reference_time_ms = base.position.timestamp;
        let under_attack = scenario.is_attack() && k >= start;
        let mut m = base.clone();

        if under_attack {
            match scenario.attack {
                Attack::None => {}
                Attack::PositionJump { offset_m } => {
                    let shift = range_shift(&m, 0.0, offset_m);
                    for (r, d) in m.raw_measurements.iter_mut().zip(shift) {
                        r.pseudorange += d; // code only: carrier stays continuous
                        r.cn0 = 49.0 + gauss(&mut rng, 0.4);
                        r.snr = r.cn0 + gauss(&mut rng, 0.3);
                    }
                    shift_position(&mut m, 0.0, offset_m);
                }
                Attack::Meaconing { offset_m } => {
                    let shift = range_shift(&m, 0.0, offset_m);
                    for (r, d) in m.raw_measurements.iter_mut().zip(shift) {
                        r.pseudorange += d;
                        r.carrier_phase += d;
                        r.cn0 += 3.0;
                        r.snr += 3.0;
                    }
                    shift_position(&mut m, 0.0, offset_m);
                }
                Attack::DragOff { rate_mps } => {
                    let s = (k - start) as f64;
                    let now = drag_offset(rate_mps, s);
                    let before = drag_offset(rate_mps, s - 1.0);
                    let shift = range_shift(&m, 0.0, now);
                    let shift_before = range_shift(&m, 0.0, before);
                    for (i, r) in m.raw_measurements.iter_mut().enumerate() {
                        r.pseudorange += shift[i];
                        r.carrier_phase += shift[i];
                        // Doppler follows the extra range rate (1 s epochs).
                        r.doppler += -(shift[i] - shift_before[i]) / r.frequency.wavelength_m();
                        r.cn0 = 47.0 + gauss(&mut rng, 0.4);
                        r.snr = r.cn0 + gauss(&mut rng, 0.3);
                    }
                    shift_position(&mut m, 0.0, now);
                }
                Attack::Replay { lag_s } => {
                    let src = k.saturating_sub(lag_s as usize);
                    let mut replayed = clean[src].clone();
                    replayed.position.timestamp = base.position.timestamp;
                    // Receiver noise on top of the recorded signal.
                    shift_position(&mut replayed, gauss(&mut rng, 0.3), gauss(&mut rng, 0.3));
                    m = replayed;
                }
                Attack::TimeShift { offset_s } => {
                    m.position.timestamp = (m.position.timestamp as i64 + (offset_s * 1000.0) as i64) as u64;
                }
            }
            sync_quality(&mut m);
        }

        epochs.push(Epoch { measurement: m, reference_time_ms, under_attack });
    }
    epochs
}
