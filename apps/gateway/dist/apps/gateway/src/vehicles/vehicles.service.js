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
Object.defineProperty(exports, "__esModule", { value: true });
exports.VehiclesService = void 0;
const common_1 = require("@nestjs/common");
const telemetry_service_1 = require("../gateway/telemetry.service");
let VehiclesService = class VehiclesService {
    constructor(telemetryService) {
        this.telemetryService = telemetryService;
    }
    getAllVehicles() {
        return this.telemetryService.getAllVehicles();
    }
    getVehicle(id) {
        return this.telemetryService.getVehicle(id);
    }
    getVehicleCount() {
        return this.telemetryService.getVehicleCount();
    }
    getVehiclesByStatus(status) {
        return this.telemetryService.getAllVehicles().filter((v) => v.status === status);
    }
    getOnlineVehicles() {
        return this.getVehiclesByStatus('online');
    }
    getWarningVehicles() {
        return this.getVehiclesByStatus('warning');
    }
    getDangerVehicles() {
        return this.getVehiclesByStatus('danger');
    }
    getVehicleStats() {
        const vehicles = this.getAllVehicles();
        return {
            total: vehicles.length,
            online: vehicles.filter((v) => v.status === 'online').length,
            warning: vehicles.filter((v) => v.status === 'warning').length,
            danger: vehicles.filter((v) => v.status === 'danger').length,
            offline: vehicles.filter((v) => v.status === 'offline').length,
        };
    }
};
exports.VehiclesService = VehiclesService;
exports.VehiclesService = VehiclesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [telemetry_service_1.TelemetryService])
], VehiclesService);
//# sourceMappingURL=vehicles.service.js.map