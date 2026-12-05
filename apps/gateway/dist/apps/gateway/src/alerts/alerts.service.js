"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertsService = void 0;
const common_1 = require("@nestjs/common");
let AlertsService = class AlertsService {
    constructor() {
        this.alerts = [];
        this.maxAlerts = 10000;
    }
    createAlert(alert) {
        const newAlert = {
            ...alert,
            id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            createdAt: Date.now(),
        };
        this.alerts.unshift(newAlert);
        if (this.alerts.length > this.maxAlerts) {
            this.alerts = this.alerts.slice(0, this.maxAlerts);
        }
        return newAlert;
    }
    getAlerts(filters) {
        let result = [...this.alerts];
        if (filters) {
            if (filters.vehicleId) {
                result = result.filter((a) => a.vehicleId === filters.vehicleId);
            }
            if (filters.type) {
                result = result.filter((a) => a.type === filters.type);
            }
            if (filters.severity) {
                result = result.filter((a) => a.severity === filters.severity);
            }
            if (filters.acknowledged !== undefined) {
                result = result.filter((a) => a.acknowledged === filters.acknowledged);
            }
            if (filters.startTime) {
                result = result.filter((a) => a.createdAt >= filters.startTime);
            }
            if (filters.endTime) {
                result = result.filter((a) => a.createdAt <= filters.endTime);
            }
        }
        const offset = filters?.offset || 0;
        const limit = filters?.limit || 100;
        return result.slice(offset, offset + limit);
    }
    getAlert(id) {
        return this.alerts.find((a) => a.id === id);
    }
    acknowledgeAlert(id, acknowledgedBy) {
        const alert = this.alerts.find((a) => a.id === id);
        if (alert && !alert.acknowledged) {
            alert.acknowledged = true;
            alert.acknowledgedAt = Date.now();
            alert.acknowledgedBy = acknowledgedBy;
            return alert;
        }
        return null;
    }
    getAlertStats() {
        const bySeverity = {
            info: 0,
            warning: 0,
            danger: 0,
            critical: 0,
        };
        const byType = {
            spoofing_detected: 0,
            signal_anomaly: 0,
            vehicle_offline: 0,
            geometry_warning: 0,
            system_error: 0,
        };
        let unacknowledged = 0;
        for (const alert of this.alerts) {
            bySeverity[alert.severity]++;
            byType[alert.type]++;
            if (!alert.acknowledged)
                unacknowledged++;
        }
        return {
            total: this.alerts.length,
            unacknowledged,
            bySeverity,
            byType,
        };
    }
    clearOldAlerts(olderThan) {
        const initialLength = this.alerts.length;
        this.alerts = this.alerts.filter((a) => a.createdAt > olderThan);
        return initialLength - this.alerts.length;
    }
};
exports.AlertsService = AlertsService;
exports.AlertsService = AlertsService = __decorate([
    (0, common_1.Injectable)()
], AlertsService);
//# sourceMappingURL=alerts.service.js.map