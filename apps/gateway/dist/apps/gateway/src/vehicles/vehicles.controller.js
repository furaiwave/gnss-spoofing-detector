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
Object.defineProperty(exports, "__esModule", { value: true });
exports.VehiclesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const vehicles_service_1 = require("./vehicles.service");
let VehiclesController = class VehiclesController {
    constructor(vehiclesService) {
        this.vehiclesService = vehiclesService;
    }
    async getAllVehicles(status) {
        if (status) {
            return this.vehiclesService.getVehiclesByStatus(status);
        }
        return this.vehiclesService.getAllVehicles();
    }
    async getStats() {
        return this.vehiclesService.getVehicleStats();
    }
    async getVehicle(id) {
        const vehicle = this.vehiclesService.getVehicle(id);
        return vehicle || null;
    }
    async getVehiclePosition(id) {
        const vehicle = this.vehiclesService.getVehicle(id);
        if (!vehicle)
            return null;
        return vehicle.lastPosition || null;
    }
    async getVehicleDetection(id) {
        const vehicle = this.vehiclesService.getVehicle(id);
        if (!vehicle)
            return null;
        return vehicle.lastDetection || null;
    }
};
exports.VehiclesController = VehiclesController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all vehicles' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'List of all vehicles' }),
    (0, swagger_1.ApiQuery)({
        name: 'status',
        required: false,
        enum: ['online', 'offline', 'warning', 'danger', 'unknown'],
    }),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VehiclesController.prototype, "getAllVehicles", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get vehicle statistics' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vehicle statistics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], VehiclesController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get vehicle by ID' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vehicle details' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vehicle not found' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VehiclesController.prototype, "getVehicle", null);
__decorate([
    (0, common_1.Get)(':id/position'),
    (0, swagger_1.ApiOperation)({ summary: 'Get vehicle last known position' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Vehicle position' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vehicle not found' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VehiclesController.prototype, "getVehiclePosition", null);
__decorate([
    (0, common_1.Get)(':id/detection'),
    (0, swagger_1.ApiOperation)({ summary: 'Get vehicle last detection result' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Last detection result' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Vehicle not found' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], VehiclesController.prototype, "getVehicleDetection", null);
exports.VehiclesController = VehiclesController = __decorate([
    (0, swagger_1.ApiTags)('vehicles'),
    (0, common_1.Controller)('vehicles'),
    __metadata("design:paramtypes", [vehicles_service_1.VehiclesService])
], VehiclesController);
//# sourceMappingURL=vehicles.controller.js.map