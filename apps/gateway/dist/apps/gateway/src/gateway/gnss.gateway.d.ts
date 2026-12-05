import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { TelemetryService } from './telemetry.service';
import { DetectionProcessorService } from './detection-processor.service';
import { AlertsService } from '../alerts/alerts.service';
import { GNSSMeasurement, SpoofingDetectionResult, VehicleStatus } from '@gnss-detector/shared';
interface AuthenticatedSocket extends Socket {
    vehicleId?: string;
    subscriptions: Set<string>;
}
export declare class GNSSGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private telemetryService;
    private detectionProcessor;
    private alertsService;
    server: Server;
    private readonly logger;
    private clientSubscriptions;
    constructor(telemetryService: TelemetryService, detectionProcessor: DetectionProcessorService, alertsService: AlertsService);
    handleConnection(client: AuthenticatedSocket): Promise<void>;
    handleDisconnect(client: AuthenticatedSocket): void;
    handleSubscribe(client: AuthenticatedSocket, payload: {
        vehicleIds?: string[];
    }): {
        success: boolean;
        subscriptions: string[];
    };
    handleUnsubscribe(client: AuthenticatedSocket, payload: {
        vehicleIds?: string[];
    }): {
        success: boolean;
        subscriptions: string[];
    };
    handleTelemetry(client: AuthenticatedSocket, measurement: GNSSMeasurement): Promise<{
        success: boolean;
        detection: SpoofingDetectionResult;
        error?: undefined;
    } | {
        success: boolean;
        error: any;
        detection?: undefined;
    }>;
    handleAcknowledgeAlert(client: AuthenticatedSocket, payload: {
        alertId: string;
    }): {
        success: boolean;
        error?: undefined;
    } | {
        success: boolean;
        error: string;
    };
    handleRequestHistory(client: AuthenticatedSocket, payload: {
        vehicleId: string;
        timeRange: {
            start: number;
            end: number;
        };
    }): {
        success: boolean;
        data: never[];
    };
    private broadcastDetectionResult;
    private broadcastAlert;
    private createAlert;
    broadcastVehicleStatus(vehicleId: string, status: VehicleStatus): void;
}
export {};
