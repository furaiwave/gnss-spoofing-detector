import { TelemetryService } from '../gateway/telemetry.service';
import { Vehicle, VehicleStatus } from '@gnss-detector/shared';
export declare class VehiclesService {
    private telemetryService;
    constructor(telemetryService: TelemetryService);
    getAllVehicles(): Vehicle[];
    getVehicle(id: string): Vehicle | undefined;
    getVehicleCount(): number;
    getVehiclesByStatus(status: VehicleStatus): Vehicle[];
    getOnlineVehicles(): Vehicle[];
    getWarningVehicles(): Vehicle[];
    getDangerVehicles(): Vehicle[];
    getVehicleStats(): {
        total: number;
        online: number;
        warning: number;
        danger: number;
        offline: number;
    };
}
