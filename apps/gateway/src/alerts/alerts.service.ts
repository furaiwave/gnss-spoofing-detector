import { Injectable } from '@nestjs/common';
import { Alert, AlertType, AlertSeverity } from '@gnss-detector/shared';

@Injectable()
export class AlertsService {
  private alerts: Alert[] = [];
  private maxAlerts = 10000;

  createAlert(alert: Omit<Alert, 'id' | 'createdAt'>): Alert {
    const newAlert: Alert = {
      ...alert,
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      createdAt: Date.now(),
    };

    this.alerts.unshift(newAlert);

    // Keep only max alerts
    if (this.alerts.length > this.maxAlerts) {
      this.alerts = this.alerts.slice(0, this.maxAlerts);
    }

    return newAlert;
  }

  getAlerts(filters?: {
    vehicleId?: string;
    type?: AlertType;
    severity?: AlertSeverity;
    acknowledged?: boolean;
    startTime?: number;
    endTime?: number;
    limit?: number;
    offset?: number;
  }): Alert[] {
    let result = [...this.alerts];

    if (filters) {
      if (filters.vehicleId) {
        result = result.filter((a) => a.vehicleId === filters.vehicleId);
      }
      if (filters.type) {
        result = result.filter((a) => a.type === filters.type);
      }
      if (filters.severity) {
        result = result.filter((a) => a.severity === filters.severity);
      }
      if (filters.acknowledged !== undefined) {
        result = result.filter((a) => a.acknowledged === filters.acknowledged);
      }
      if (filters.startTime) {
        result = result.filter((a) => a.createdAt >= filters.startTime!);
      }
      if (filters.endTime) {
        result = result.filter((a) => a.createdAt <= filters.endTime!);
      }
    }

    const offset = filters?.offset || 0;
    const limit = filters?.limit || 100;

    return result.slice(offset, offset + limit);
  }

  getAlert(id: string): Alert | undefined {
    return this.alerts.find((a) => a.id === id);
  }

  acknowledgeAlert(id: string, acknowledgedBy: string): Alert | null {
    const alert = this.alerts.find((a) => a.id === id);
    if (alert && !alert.acknowledged) {
      alert.acknowledged = true;
      alert.acknowledgedAt = Date.now();
      alert.acknowledgedBy = acknowledgedBy;
      return alert;
    }
    return null;
  }

  getAlertStats(): {
    total: number;
    unacknowledged: number;
    bySeverity: Record<AlertSeverity, number>;
    byType: Record<AlertType, number>;
  } {
    const bySeverity: Record<AlertSeverity, number> = {
      info: 0,
      warning: 0,
      danger: 0,
      critical: 0,
    };

    const byType: Record<AlertType, number> = {
      spoofing_detected: 0,
      signal_anomaly: 0,
      vehicle_offline: 0,
      geometry_warning: 0,
      system_error: 0,
    };

    let unacknowledged = 0;

    for (const alert of this.alerts) {
      bySeverity[alert.severity]++;
      byType[alert.type]++;
      if (!alert.acknowledged) unacknowledged++;
    }

    return {
      total: this.alerts.length,
      unacknowledged,
      bySeverity,
      byType,
    };
  }

  clearOldAlerts(olderThan: number): number {
    const initialLength = this.alerts.length;
    this.alerts = this.alerts.filter((a) => a.createdAt > olderThan);
    return initialLength - this.alerts.length;
  }
}
