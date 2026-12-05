"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GatewayModule = void 0;
const common_1 = require("@nestjs/common");
const gnss_gateway_1 = require("./gnss.gateway");
const telemetry_service_1 = require("./telemetry.service");
const detection_processor_service_1 = require("./detection-processor.service");
const alerts_module_1 = require("../alerts/alerts.module");
let GatewayModule = class GatewayModule {
};
exports.GatewayModule = GatewayModule;
exports.GatewayModule = GatewayModule = __decorate([
    (0, common_1.Module)({
        imports: [alerts_module_1.AlertsModule],
        providers: [gnss_gateway_1.GNSSGateway, telemetry_service_1.TelemetryService, detection_processor_service_1.DetectionProcessorService],
        exports: [telemetry_service_1.TelemetryService, detection_processor_service_1.DetectionProcessorService],
    })
], GatewayModule);
//# sourceMappingURL=gateway.module.js.map