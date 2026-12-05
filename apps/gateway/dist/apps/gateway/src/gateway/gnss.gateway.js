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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var GNSSGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GNSSGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
const common_1 = require("@nestjs/common");
const telemetry_service_1 = require("./telemetry.service");
const detection_processor_service_1 = require("./detection-processor.service");
const alerts_service_1 = require("../alerts/alerts.service");
let GNSSGateway = GNSSGateway_1 = class GNSSGateway {
    constructor(telemetryService, detectionProcessor, alertsService) {
        this.telemetryService = telemetryService;
        this.detectionProcessor = detectionProcessor;
        this.alertsService = alertsService;
        this.logger = new common_1.Logger(GNSSGateway_1.name);
        this.clientSubscriptions = new Map();
    }
    async handleConnection(client) {
        this.logger.log(`Client connected: ${client.id}`);
        client.subscriptions = new Set();
        this.clientSubscriptions.set(client.id, new Set());
        const vehicles = this.telemetryService.getAllVehicles();
        client.emit('vehicles:list', vehicles);
    }
    handleDisconnect(client) {
        this.logger.log(`Client disconnected: ${client.id}`);
        this.clientSubscriptions.delete(client.id);
    }
    handleSubscribe(client, payload) {
        const subscriptions = this.clientSubscriptions.get(client.id) || new Set();
        if (payload.vehicleIds) {
            for (const vehicleId of payload.vehicleIds) {
                subscriptions.add(vehicleId);
            }
        }
        else {
            subscriptions.add('*');
        }
        this.clientSubscriptions.set(client.id, subscriptions);
        this.logger.debug(`Client ${client.id} subscribed to: ${Array.from(subscriptions).join(', ')}`);
        return { success: true, subscriptions: Array.from(subscriptions) };
    }
    handleUnsubscribe(client, payload) {
        const subscriptions = this.clientSubscriptions.get(client.id) || new Set();
        if (payload.vehicleIds) {
            for (const vehicleId of payload.vehicleIds) {
                subscriptions.delete(vehicleId);
            }
        }
        else {
            subscriptions.clear();
        }
        this.clientSubscriptions.set(client.id, subscriptions);
        return { success: true, subscriptions: Array.from(subscriptions) };
    }
    async handleTelemetry(client, measurement) {
        try {
            this.logger.debug(`Received telemetry from vehicle: ${measurement.vehicleId}`);
            this.telemetryService.handleTelemetry(measurement);
            const detectionResult = await this.detectionProcessor.processMeasurement(measurement);
            this.telemetryService.handleDetectionResult(detectionResult);
            this.broadcastDetectionResult(detectionResult);
            if (detectionResult.isSpoofed) {
                const alert = this.createAlert(detectionResult);
                this.broadcastAlert(alert);
            }
            return { success: true, detection: detectionResult };
        }
        catch (error) {
            this.logger.error(`Telemetry processing error: ${error.message}`);
            return { success: false, error: error.message };
        }
    }
    handleAcknowledgeAlert(client, payload) {
        const alert = this.alertsService.acknowledgeAlert(payload.alertId, client.id);
        if (alert) {
            this.logger.log(`Alert acknowledged: ${payload.alertId} by client ${client.id}`);
            this.server.emit('alert:updated', alert);
            return { success: true };
        }
        return { success: false, error: 'Alert not found or already acknowledged' };
    }
    handleRequestHistory(client, payload) {
        this.logger.log(`History requested for vehicle ${payload.vehicleId}`);
        return { success: true, data: [] };
    }
    broadcastDetectionResult(result) {
        for (const [clientId, subscriptions] of this.clientSubscriptions.entries()) {
            if (subscriptions.has('*') || subscriptions.has(result.vehicleId)) {
                this.server.to(clientId).emit('detection:result', result);
            }
        }
    }
    broadcastAlert(alert) {
        this.server.emit('alert:created', alert);
    }
    createAlert(result) {
        const severityMap = {
            critical: 'critical',
            danger: 'danger',
            warning: 'warning',
            safe: 'info',
        };
        const alert = {
            vehicleId: result.vehicleId,
            type: 'spoofing_detected',
            severity: severityMap[result.riskLevel] || 'warning',
            message: `GNSS spoofing detected for vehicle ${result.vehicleId} with ${Math.round(result.confidence * 100)}% confidence`,
            detectionResult: result,
            acknowledged: false,
        };
        return this.alertsService.createAlert(alert);
    }
    broadcastVehicleStatus(vehicleId, status) {
        this.server.emit('vehicle:status', { vehicleId, status });
    }
};
exports.GNSSGateway = GNSSGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], GNSSGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('subscribe'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], GNSSGateway.prototype, "handleSubscribe", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('unsubscribe'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], GNSSGateway.prototype, "handleUnsubscribe", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('vehicle:telemetry'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], GNSSGateway.prototype, "handleTelemetry", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('acknowledge_alert'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], GNSSGateway.prototype, "handleAcknowledgeAlert", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('request_history'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], GNSSGateway.prototype, "handleRequestHistory", null);
exports.GNSSGateway = GNSSGateway = GNSSGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:5173',
            credentials: true,
        },
        namespace: '/gnss',
    }),
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [telemetry_service_1.TelemetryService,
        detection_processor_service_1.DetectionProcessorService,
        alerts_service_1.AlertsService])
], GNSSGateway);
//# sourceMappingURL=gnss.gateway.js.map