import { Injectable } from '@nestjs/common';
import { TelemetryService } from '../gateway/telemetry.service';
import { Vehicle, VehicleStatus } from '@gnss-detector/shared';

@Injectable()
export class VehiclesService {
  constructor(private telemetryService: TelemetryService) {}

  getAllVehicles(): Vehicle[] {
    return this.telemetryService.getAllVehicles();
  }

  getVehicle(id: string): Vehicle | undefined {
    return this.telemetryService.getVehicle(id);
  }

  getVehicleCount(): number {
    return this.telemetryService.getVehicleCount();
  }

  getVehiclesByStatus(status: VehicleStatus): Vehicle[] {
    return this.telemetryService.getAllVehicles().filter((v) => v.status === status);
  }

  getOnlineVehicles(): Vehicle[] {
    return this.getVehiclesByStatus('online');
  }

  getWarningVehicles(): Vehicle[] {
    return this.getVehiclesByStatus('warning');
  }

  getDangerVehicles(): Vehicle[] {
    return this.getVehiclesByStatus('danger');
  }

  getVehicleStats(): {
    total: number;
    online: number;
    warning: number;
    danger: number;
    offline: number;
  } {
    const vehicles = this.getAllVehicles();
    return {
      total: vehicles.length,
      online: vehicles.filter((v) => v.status === 'online').length,
      warning: vehicles.filter((v) => v.status === 'warning').length,
      danger: vehicles.filter((v) => v.status === 'danger').length,
      offline: vehicles.filter((v) => v.status === 'offline').length,
    };
  }
}
