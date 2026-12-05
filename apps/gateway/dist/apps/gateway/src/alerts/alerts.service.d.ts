import { Alert, AlertType, AlertSeverity } from '@gnss-detector/shared';
export declare class AlertsService {
    private alerts;
    private maxAlerts;
    createAlert(alert: Omit<Alert, 'id' | 'createdAt'>): Alert;
    getAlerts(filters?: {
        vehicleId?: string;
        type?: AlertType;
        severity?: AlertSeverity;
        acknowledged?: boolean;
        startTime?: number;
        endTime?: number;
        limit?: number;
        offset?: number;
    }): Alert[];
    getAlert(id: string): Alert | undefined;
    acknowledgeAlert(id: string, acknowledgedBy: string): Alert | null;
    getAlertStats(): {
        total: number;
        unacknowledged: number;
        bySeverity: Record<AlertSeverity, number>;
        byType: Record<AlertType, number>;
    };
    clearOldAlerts(olderThan: number): number;
}
