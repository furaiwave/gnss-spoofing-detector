# GNSS Spoofing Detector - Fleet Monitoring System

A comprehensive GNSS spoofing detection system for fleet monitoring, built with modern technologies:

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Shadcn/ui
- **Backend Gateway**: NestJS with WebSocket support
- **Core Processor**: Rust (high-performance signal processing)
- **No Python, No Docker** - All services start with a single command: `npm start`

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌────────────────────┐
│   React App     │◄───►│   NestJS Gateway │◄───►│  Rust Processor    │
│   (Port 5173)   │     │   (Port 3001)    │     │  (CLI Process)     │
└─────────────────┘     └──────────────────┘     └────────────────────┘
                              │
                              ▼
                        ┌───────────────┐
                        │  Shared Types │
                        │  (TypeScript) │
                        └───────────────┘
```

## Features

### Spoofing Detection Algorithms
- **Signal Power Analysis**: C/N0 outlier detection, constellation mismatch
- **Doppler Shift Analysis**: Unexpected frequency shifts, unrealistic Doppler values
- **Consistency Checking**: Pseudorange/carrier phase residuals, systematic bias detection
- **Geometry Analysis**: DOP monitoring, satellite distribution quality
- **Time Analysis**: Time offset/drift detection, leap second anomalies
- **Statistical Detection**: CUSUM changepoint detection, replay attack detection, meaconing detection

### Fleet Monitoring
- Real-time vehicle tracking on map
- Live spoofing detection status
- Alert management with acknowledgment
- Historical detection data
- Risk level assessment (Safe/Warning/Danger/Critical)

### Technical Features
- WebSocket real-time updates
- RESTful API for vehicle/alert management
- Type-safe shared types between frontend/backend
- Modular, extensible architecture

## Prerequisites

- **Node.js** 20+
- **Rust** 1.75+ (install via `rustup`)
- **npm** 10+

## Quick Start

```bash
# Clone and install
git clone <repository>
cd gnss-spoofing-detector

# Install all dependencies (Node.js + Rust)
npm run install:all

# Start all services
npm start
```

This will start:
- Frontend at http://localhost:5173
- Gateway API at http://localhost:3001
- Rust processor (communicates via stdin/stdout with gateway)

## Project Structure

```
gnss-spoofing-detector/
├── package.json              # Root workspace config
├── apps/
│   ├── frontend/             # React + Vite + Tailwind + Shadcn/ui
│   ├── gateway/              # NestJS WebSocket/REST gateway
│   └── gnss-processor/       # Rust detection engine
└── packages/
    └── shared/               # Shared TypeScript types
```

## Development

### Frontend Only
```bash
cd apps/frontend
npm run dev
```

### Gateway Only
```bash
cd apps/gateway
npm run start:dev
```

### Rust Processor Only
```bash
cd apps/gnss-processor
cargo run
```

### Build All
```bash
npm run build
```

## API Endpoints

### REST (Gateway:3001)
- `GET /api/vehicles` - List all vehicles
- `GET /api/vehicles/:id` - Get vehicle details
- `GET /api/vehicles/stats` - Fleet statistics
- `GET /api/alerts` - List alerts with filters
- `GET /api/alerts/stats` - Alert statistics
- `PATCH /api/alerts/:id/acknowledge` - Acknowledge alert

### WebSocket (Gateway:3001/gnss)
- `vehicle:telemetry` - Send GNSS measurements
- `subscribe/unsubscribe` - Subscribe to vehicle updates
- `detection:result` - Receive detection results
- `alert:created` - Receive new alerts
- `vehicle:status` - Vehicle status changes

## Detection Algorithm Details

### Signal Power Analysis
- Modified Z-score outlier detection on C/N0 values
- Constellation-specific variance analysis
- Multipath indicator monitoring

### Doppler Analysis
- Statistical outlier detection on Doppler shifts
- Physical plausibility checks (max ±10 kHz)
- Cross-satellite consistency

### Consistency Checking
Needs no ephemeris; works on epoch-to-epoch relations of each satellite signal:
- Change of (pseudorange − carrier phase) between epochs: small for authentic signals,
  large when a spoofer jumps the code phase (code-carrier divergence)
- Carrier-phase change vs. integrated Doppler: breaks on phase jumps / relayed signals
- Isolated single-satellite violations are low severity (cycle slips are normal in cities);
  a violation shared by many satellites at once is the spoofing signature
- Common-mode pseudorange bias

**Input units** (see `packages/shared/src/types.ts`): `pseudorange` and `carrierPhase` in
metres (convert receiver cycles by multiplying with the wavelength), `doppler` in Hz with
`doppler = -rangeRate / wavelength`, `position.timestamp` in ms since the Unix epoch.

### Geometry Analysis
- PDOP/HDOP/VDOP threshold monitoring
- Satellite azimuth/elevation distribution scoring
- Minimum satellite count validation

### Time Analysis
- System time vs GNSS time offset tracking
- Clock drift rate estimation (ppm)
- Time jump detection (replay attack indicator)

### Statistical Detection
- CUSUM changepoint detection for sudden changes
- Pattern matching for replay attacks
- Meaconing detection (delayed retransmission)

## Evaluation

The detector is evaluated offline on simulated scenarios (`apps/gnss-processor/src/sim.rs`):
a vehicle driving or parked, in open sky or an urban canyon, with no attack or one of five
attacks starting at t = 120 s. The simulator is seeded, so every number below is reproducible.

```bash
npm run evaluate                      # 20 runs per scenario, prints the table
npm run evaluate -- --causes          # + most frequent causes of false alarms / warnings
npm run evaluate -- --runs 50 --markdown
npm run test:processor                # cargo test: pins these properties as tests
```

Results, 20 runs per scenario (300 s each), alarm = risk level Danger/Critical:

| Scenario | Detected within 30 s | Median delay | Attacked epochs flagged | False alarms (clean epochs) | Warnings on clean |
|---|---|---|---|---|---|
| clean_open_driving | – | – | – | 0.0% | 0.0% |
| clean_open_parked | – | – | – | 0.0% | 0.0% |
| clean_urban_driving | – | – | – | 0.0% | 17.0% |
| position_jump (800 m) | 20/20 | 0 s | 100% | – | – |
| drag_off (3 m/s) | 20/20 | 2 s | 98.9% | – | – |
| meaconing (2 km) | 20/20 | 0 s | 1.1% | – | – |
| replay_driving (lag 90 s) | 20/20 | 0 s | 46.1% | – | – |
| replay_parked (lag 90 s) | 20/20 | 0 s | 7.2% | – | – |
| time_shift (5 s) | 20/20 | 0 s | 100% | – | – |

Same scenarios on the original code (commit `183fa38`, only the reference clock made
injectable so that it can be run on simulated time): precision 43.2%, false-positive rate
52.5%, about 1900 false alarms per hour of clean operation, and an arithmetic overflow when a
timestamp went backwards (a panic in debug builds, silent wrap-around in release). Causes found and fixed while building the harness:

- the consistency check drew its residuals from `rand::random()`, so the same input gave
  different verdicts; it now uses the signal relations described above;
- the "systematic bias" check looked at absolute values, so it fired on every epoch;
- the meaconing time check compared an epoch with itself and fired on every epoch;
  timestamp subtraction on `u64` overflowed when a timestamp went backwards;
- the replay check flagged parked vehicles and ordinary driving (5-25 m/s in the simulation)
  as a replay, because its similarity tolerances were 1 km / 50 dB-Hz;
- the time-drift regression was numerically unstable (squares of epoch milliseconds), and
  the time-jump check compared the sample with itself;
- one weak satellite (blockage, multipath) was a High anomaly and therefore an alarm;
- `E5a`/`E5b` were serialised as `E5A`/`E5B`, unlike the shared TypeScript type.

### Limitations of this evaluation

- **Simulated, not real data.** The simulator reproduces the signal relations the detectors
  use, with Gaussian noise. It is not an RF simulator and the attack models are the author's
  assumptions; results show how the logic behaves on them, not how it would fare against a
  real SDR spoofer. Thresholds were set on the same simulator, so the numbers are optimistic.
  Validation on recorded data (e.g. the TEXBAT spoofing dataset) is still to be done.
- **Event-type attacks are flagged at onset only.** After a meaconing jump the stream is
  internally consistent again, so only the first epoch(s) alarm. Operationally this needs an
  alert latch (keep the vehicle flagged until acknowledged); the gateway does not do this yet.
- **Replay is detected only against recordings already seen.** The detector remembers 10
  minutes (600 epochs) per vehicle; replayed content it has never seen is indistinguishable
  from live data, and a parked receiver repeats legitimately (replay checks are skipped).
- **Urban canyon:** 17% of clean epochs raise a Warning (multipath, low SNR); no alarms.
- **Single-source C/N0 check** needs ≥ 6 satellites and 3 consecutive epochs.
- **The gateway still runs on mock data** (`telemetry.service.ts` seeds fixed vehicles);
  the web UI is not yet fed by this processor with real measurements.

## Configuration

Environment variables (see `.env.example`):

| Variable | Description | Default |
|----------|-------------|---------|
| `GATEWAY_PORT` | NestJS gateway port | 3001 |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:5173 |
| `PROCESSOR_PATH` | Path to Rust binary | ./apps/gnss-processor/target/release/gnss-processor |
| `RUST_LOG` | Rust log level | info |

## Extending the System

### Adding New Detection Algorithms
1. Create new module in `apps/gnss-processor/src/`
2. Implement detection logic returning `Anomaly[]`
3. Register in `SpoofingProcessor::process()`

### Adding New Alert Types
1. Add to `AlertType` in `packages/shared/src/types.ts`
2. Handle in gateway alert service
3. Add UI components in frontend

### Adding New Vehicle Fields
1. Update `Vehicle` interface in shared types
2. Update gateway vehicles service
3. Update frontend vehicle components

## Production Deployment

1. Build all services: `npm run build`
2. Set `NODE_ENV=production`
3. Configure reverse proxy (nginx) for frontend
4. Run gateway with PM2 or systemd
5. Ensure Rust binary has execute permissions

## License

MIT License - see LICENSE file for details.