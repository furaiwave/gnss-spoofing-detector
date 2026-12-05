import { OnModuleInit } from '@nestjs/common';
import { Observable } from 'rxjs';
import { GNSSMeasurement, SpoofingDetectionResult, Vehicle } from '@gnss-detector/shared';
import { AlertsService } from '../alerts/alerts.service';
export declare class TelemetryService implements OnModuleInit {
    private alertsService;
    private readonly logger;
    private vehicles;
    private telemetrySubject;
    private detectionSubject;
    constructor(alertsService: AlertsService);
    onModuleInit(): Promise<void>;
    private seedMockData;
    private createAlertForDetection;
    getTelemetryStream(): Observable<GNSSMeasurement>;
    getDetectionStream(): Observable<SpoofingDetectionResult>;
    handleTelemetry(measurement: GNSSMeasurement): void;
    handleDetectionResult(result: SpoofingDetectionResult): void;
    private updateVehicleFromMeasurement;
    private updateVehicleFromDetection;
    private determineStatus;
    getVehicle(id: string): Vehicle | undefined;
    getAllVehicles(): Vehicle[];
    getVehicleCount(): number;
}
