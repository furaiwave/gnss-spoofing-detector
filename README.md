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
- Least-squares position solution residuals
- Pseudorange/carrier phase residual analysis
- Systematic bias detection (common spoofing indicator)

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