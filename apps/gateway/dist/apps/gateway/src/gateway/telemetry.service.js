"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var TelemetryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelemetryService = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const alerts_service_1 = require("../alerts/alerts.service");
let TelemetryService = TelemetryService_1 = class TelemetryService {
    constructor(alertsService) {
        this.alertsService = alertsService;
        this.logger = new common_1.Logger(TelemetryService_1.name);
        this.vehicles = new Map();
        this.telemetrySubject = new rxjs_1.Subject();
        this.detectionSubject = new rxjs_1.Subject();
    }
    async onModuleInit() {
        await this.seedMockData();
    }
    async seedMockData() {
        if (this.vehicles.size > 0)
            return;
        const now = Date.now();
        const mockVehicles = [
            {
                id: 'VHC-001',
                name: 'Truck Alpha',
                imei: '861234056789012',
                status: 'danger',
                lastPosition: {
                    latitude: 40.7128,
                    longitude: -74.006,
                    altitude: 10,
                    accuracy: 5,
                    timestamp: now - 1000 * 60 * 2,
                    satelliteCount: 12,
                    hdop: 1.2,
                    vdop: 1.5,
                    pdop: 1.8,
                },
                lastDetection: {
                    vehicleId: 'VHC-001',
                    timestamp: now - 1000 * 60 * 2,
                    isSpoofed: true,
                    confidence: 0.92,
                    riskLevel: 'critical',
                    anomalies: [],
                    details: {},
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 30,
                updatedAt: now,
            },
            {
                id: 'VHC-002',
                name: 'Truck Beta',
                imei: '861234056789013',
                status: 'online',
                lastPosition: {
                    latitude: 34.0522,
                    longitude: -118.2437,
                    altitude: 15,
                    accuracy: 3,
                    timestamp: now - 1000 * 60 * 5,
                    satelliteCount: 10,
                    hdop: 1.1,
                    vdop: 1.3,
                    pdop: 1.6,
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 15,
                updatedAt: now,
            },
            {
                id: 'VHC-003',
                name: 'Van Beta',
                imei: '861234056789014',
                status: 'warning',
                lastPosition: {
                    latitude: 41.8781,
                    longitude: -87.6298,
                    altitude: 8,
                    accuracy: 7,
                    timestamp: now - 1000 * 60 * 15,
                    satelliteCount: 8,
                    hdop: 1.8,
                    vdop: 2.1,
                    pdop: 2.5,
                },
                lastDetection: {
                    vehicleId: 'VHC-003',
                    timestamp: now - 1000 * 60 * 15,
                    isSpoofed: true,
                    confidence: 0.78,
                    riskLevel: 'danger',
                    anomalies: [],
                    details: {},
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 7,
                updatedAt: now,
            },
            {
                id: 'VHC-004',
                name: 'Car Gamma',
                imei: '861234056789015',
                status: 'online',
                lastPosition: {
                    latitude: 29.7604,
                    longitude: -95.3698,
                    altitude: 5,
                    accuracy: 2,
                    timestamp: now - 1000 * 60 * 1,
                    satelliteCount: 11,
                    hdop: 1.0,
                    vdop: 1.2,
                    pdop: 1.4,
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 60,
                updatedAt: now,
            },
            {
                id: 'VHC-005',
                name: 'Truck Delta',
                imei: '861234056789016',
                status: 'online',
                lastPosition: {
                    latitude: 33.4484,
                    longitude: -112.074,
                    altitude: 12,
                    accuracy: 4,
                    timestamp: now - 1000 * 60 * 3,
                    satelliteCount: 9,
                    hdop: 1.3,
                    vdop: 1.6,
                    pdop: 1.9,
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 45,
                updatedAt: now,
            },
            {
                id: 'VHC-006',
                name: 'Van Epsilon',
                imei: '861234056789017',
                status: 'online',
                lastPosition: {
                    latitude: 47.6062,
                    longitude: -122.3321,
                    altitude: 20,
                    accuracy: 3,
                    timestamp: now - 1000 * 60 * 10,
                    satelliteCount: 13,
                    hdop: 0.9,
                    vdop: 1.1,
                    pdop: 1.3,
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 20,
                updatedAt: now,
            },
            {
                id: 'VHC-007',
                name: 'Truck Gamma',
                imei: '861234056789018',
                status: 'online',
                lastPosition: {
                    latitude: 32.7157,
                    longitude: -117.1611,
                    altitude: 10,
                    accuracy: 5,
                    timestamp: now - 1000 * 60 * 30,
                    satelliteCount: 10,
                    hdop: 1.2,
                    vdop: 1.4,
                    pdop: 1.7,
                },
                lastDetection: {
                    vehicleId: 'VHC-007',
                    timestamp: now - 1000 * 60 * 30,
                    isSpoofed: false,
                    confidence: 0.12,
                    riskLevel: 'safe',
                    anomalies: [],
                    details: {},
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 90,
                updatedAt: now,
            },
            {
                id: 'VHC-008',
                name: 'Car Eta',
                imei: '861234056789019',
                status: 'online',
                lastPosition: {
                    latitude: 39.9526,
                    longitude: -75.1652,
                    altitude: 8,
                    accuracy: 3,
                    timestamp: now - 1000 * 60 * 45,
                    satelliteCount: 11,
                    hdop: 1.1,
                    vdop: 1.3,
                    pdop: 1.5,
                },
                createdAt: now - 1000 * 60 * 60 * 24 * 10,
                updatedAt: now,
            },
        ];
        for (const vehicle of mockVehicles) {
            this.vehicles.set(vehicle.id, vehicle);
            if (vehicle.lastDetection?.isSpoofed) {
                this.createAlertForDetection(vehicle.lastDetection);
            }
        }
        this.logger.log(`Seeded ${mockVehicles.length} mock vehicles`);
    }
    createAlertForDetection(detection) {
        const severityMap = {
            critical: 'critical',
            danger: 'danger',
            warning: 'warning',
            safe: 'info',
        };
        const alert = {
            vehicleId: detection.vehicleId,
            type: 'spoofing_detected',
            severity: severityMap[detection.riskLevel] || 'warning',
            message: `GNSS spoofing detected for vehicle ${detection.vehicleId} with ${Math.round(detection.confidence * 100)}% confidence`,
            detectionResult: detection,
            acknowledged: false,
        };
        this.alertsService.createAlert(alert);
        this.logger.log(`Created alert for spoofing detection on vehicle ${detection.vehicleId}`);
    }
    getTelemetryStream() {
        return this.telemetrySubject.asObservable();
    }
    getDetectionStream() {
        return this.detectionSubject.asObservable();
    }
    handleTelemetry(measurement) {
        this.telemetrySubject.next(measurement);
        this.updateVehicleFromMeasurement(measurement);
    }
    handleDetectionResult(result) {
        this.detectionSubject.next(result);
        this.updateVehicleFromDetection(result);
    }
    updateVehicleFromMeasurement(measurement) {
        const existing = this.vehicles.get(measurement.vehicleId);
        const now = Date.now();
        const vehicle = {
            id: measurement.vehicleId,
            name: existing?.name || `Vehicle ${measurement.vehicleId.slice(0, 8)}`,
            imei: existing?.imei || '',
            status: this.determineStatus(existing?.lastDetection),
            lastPosition: measurement.position,
            lastDetection: existing?.lastDetection,
            createdAt: existing?.createdAt || now,
            updatedAt: now,
        };
        this.vehicles.set(measurement.vehicleId, vehicle);
    }
    updateVehicleFromDetection(result) {
        const existing = this.vehicles.get(result.vehicleId);
        const now = Date.now();
        if (existing) {
            existing.lastDetection = result;
            existing.status = this.determineStatus(result);
            existing.updatedAt = now;
        }
    }
    determineStatus(detection) {
        if (!detection)
            return 'online';
        if (detection.isSpoofed) {
            switch (detection.riskLevel) {
                case 'critical':
                    return 'danger';
                case 'danger':
                    return 'danger';
                case 'warning':
                    return 'warning';
                default:
                    return 'warning';
            }
        }
        return 'online';
    }
    getVehicle(id) {
        return this.vehicles.get(id);
    }
    getAllVehicles() {
        return Array.from(this.vehicles.values());
    }
    getVehicleCount() {
        return this.vehicles.size;
    }
};
exports.TelemetryService = TelemetryService;
exports.TelemetryService = TelemetryService = TelemetryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [alerts_service_1.AlertsService])
], TelemetryService);
//# sourceMappingURL=telemetry.service.js.map