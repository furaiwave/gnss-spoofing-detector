import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { DetectionProcessorService } from './detection-processor.service';
import { AlertsService } from '../alerts/alerts.service';
import {
  GNSSMeasurement,
  SpoofingDetectionResult,
  Alert,
  VehicleStatus,
} from '@gnss-detector/shared';

interface AuthenticatedSocket extends Socket {
  vehicleId?: string;
  subscriptions: Set<string>;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/gnss',
})
@Injectable()
export class GNSSGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GNSSGateway.name);
  private clientSubscriptions = new Map<string, Set<string>>();

  constructor(
    private telemetryService: TelemetryService,
    private detectionProcessor: DetectionProcessorService,
    private alertsService: AlertsService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    this.logger.log(`Client connected: ${client.id}`);
    client.subscriptions = new Set();
    this.clientSubscriptions.set(client.id, new Set());

    // Send current vehicle list
    const vehicles = this.telemetryService.getAllVehicles();
    client.emit('vehicles:list', vehicles);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    this.clientSubscriptions.delete(client.id);
  }

  @SubscribeMessage('subscribe')
  handleSubscribe(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { vehicleIds?: string[] },
  ) {
    const subscriptions = this.clientSubscriptions.get(client.id) || new Set();

    if (payload.vehicleIds) {
      for (const vehicleId of payload.vehicleIds) {
        subscriptions.add(vehicleId);
      }
    } else {
      // Subscribe to all
      subscriptions.add('*');
    }

    this.clientSubscriptions.set(client.id, subscriptions);
    this.logger.debug(`Client ${client.id} subscribed to: ${Array.from(subscriptions).join(', ')}`);

    return { success: true, subscriptions: Array.from(subscriptions) };
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { vehicleIds?: string[] },
  ) {
    const subscriptions = this.clientSubscriptions.get(client.id) || new Set();

    if (payload.vehicleIds) {
      for (const vehicleId of payload.vehicleIds) {
        subscriptions.delete(vehicleId);
      }
    } else {
      subscriptions.clear();
    }

    this.clientSubscriptions.set(client.id, subscriptions);
    return { success: true, subscriptions: Array.from(subscriptions) };
  }

  @SubscribeMessage('vehicle:telemetry')
  async handleTelemetry(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() measurement: GNSSMeasurement,
  ) {
    try {
      this.logger.debug(`Received telemetry from vehicle: ${measurement.vehicleId}`);

      // Process through telemetry service
      this.telemetryService.handleTelemetry(measurement);

      // Process through Rust detector
      const detectionResult = await this.detectionProcessor.processMeasurement(measurement);

      // Handle detection result
      this.telemetryService.handleDetectionResult(detectionResult);

      // Broadcast to subscribed clients
      this.broadcastDetectionResult(detectionResult);

      // If spoofing detected, create and broadcast alert
      if (detectionResult.isSpoofed) {
        const alert = this.createAlert(detectionResult);
        this.broadcastAlert(alert);
      }

      return { success: true, detection: detectionResult };
    } catch (error) {
      this.logger.error(`Telemetry processing error: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('acknowledge_alert')
  handleAcknowledgeAlert(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { alertId: string },
  ) {
    const alert = this.alertsService.acknowledgeAlert(payload.alertId, client.id);
    if (alert) {
      this.logger.log(`Alert acknowledged: ${payload.alertId} by client ${client.id}`);
      // Broadcast updated alert
      this.server.emit('alert:updated', alert);
      return { success: true };
    }
    return { success: false, error: 'Alert not found or already acknowledged' };
  }

  @SubscribeMessage('request_history')
  handleRequestHistory(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { vehicleId: string; timeRange: { start: number; end: number } },
  ) {
    // In a real app, this would fetch from database
    this.logger.log(`History requested for vehicle ${payload.vehicleId}`);
    return { success: true, data: [] };
  }

  private broadcastDetectionResult(result: SpoofingDetectionResult): void {
    // Broadcast to all clients subscribed to this vehicle or all
    for (const [clientId, subscriptions] of this.clientSubscriptions.entries()) {
      if (subscriptions.has('*') || subscriptions.has(result.vehicleId)) {
        this.server.to(clientId).emit('detection:result', result);
      }
    }
  }

  private broadcastAlert(alert: Alert): void {
    // Broadcast to all connected clients
    this.server.emit('alert:created', alert);
  }

  private createAlert(result: SpoofingDetectionResult): Alert {
    const severityMap: Record<string, Alert['severity']> = {
      critical: 'critical',
      danger: 'danger',
      warning: 'warning',
      safe: 'info',
    };

    const alert: Omit<Alert, 'id' | 'createdAt'> = {
      vehicleId: result.vehicleId,
      type: 'spoofing_detected',
      severity: severityMap[result.riskLevel] || 'warning',
      message: `GNSS spoofing detected for vehicle ${result.vehicleId} with ${Math.round(result.confidence * 100)}% confidence`,
      detectionResult: result,
      acknowledged: false,
    };

    // Save to alerts service
    return this.alertsService.createAlert(alert);
  }

  // Method to broadcast vehicle status changes
  broadcastVehicleStatus(vehicleId: string, status: VehicleStatus): void {
    this.server.emit('vehicle:status', { vehicleId, status });
  }
}
