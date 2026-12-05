import { VehiclesService } from './vehicles.service';
import { Vehicle, VehicleStatus } from '@gnss-detector/shared';
export declare class VehiclesController {
    private vehiclesService;
    constructor(vehiclesService: VehiclesService);
    getAllVehicles(status?: VehicleStatus): Promise<Vehicle[]>;
    getStats(): Promise<{
        total: number;
        online: number;
        warning: number;
        danger: number;
        offline: number;
    }>;
    getVehicle(id: string): Promise<Vehicle | null>;
    getVehiclePosition(id: string): Promise<import("@gnss-detector/shared").GNSSPosition | null>;
    getVehicleDetection(id: string): Promise<import("@gnss-detector/shared").SpoofingDetectionResult | null>;
}
