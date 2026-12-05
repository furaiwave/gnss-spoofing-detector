import { AlertsService } from './alerts.service';
import { Alert, AlertType } from '@gnss-detector/shared';
type AlertSeverity = 'info' | 'warning' | 'danger' | 'critical';
export declare class AlertsController {
    private alertsService;
    constructor(alertsService: AlertsService);
    getAlerts(query: {
        vehicleId?: string;
        type?: AlertType;
        severity?: AlertSeverity;
        acknowledged?: boolean;
        startTime?: number;
        endTime?: number;
        limit?: number;
        offset?: number;
    }): Promise<Alert[]>;
    getStats(): Promise<{
        total: number;
        unacknowledged: number;
        bySeverity: Record<import("@gnss-detector/shared").AlertSeverity, number>;
        byType: Record<AlertType, number>;
    }>;
    getAlert(id: string): Promise<Alert | null>;
    acknowledgeAlert(id: string, body: {
        acknowledgedBy: string;
    }): Promise<Alert | null>;
    cleanupAlerts(body: {
        olderThan: number;
    }): Promise<{
        deleted: number;
    }>;
}
export {};
