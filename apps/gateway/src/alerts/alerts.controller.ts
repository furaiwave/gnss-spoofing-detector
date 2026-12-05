import { Controller, Get, Post, Patch, Param, Query, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';
import { Alert, AlertType } from '@gnss-detector/shared';

type AlertSeverity = 'info' | 'warning' | 'danger' | 'critical';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private alertsService: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Get alerts with filters' })
  @ApiResponse({ status: 200, description: 'List of alerts' })
  @ApiQuery({ name: 'vehicleId', required: false })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: [
      'spoofing_detected',
      'signal_anomaly',
      'vehicle_offline',
      'geometry_warning',
      'system_error',
    ],
  })
  @ApiQuery({ name: 'severity', required: false, enum: ['info', 'warning', 'danger', 'critical'] })
  @ApiQuery({ name: 'acknowledged', required: false, type: Boolean })
  @ApiQuery({ name: 'startTime', required: false, type: Number })
  @ApiQuery({ name: 'endTime', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getAlerts(
    @Query()
    query: {
      vehicleId?: string;
      type?: AlertType;
      severity?: AlertSeverity;
      acknowledged?: boolean;
      startTime?: number;
      endTime?: number;
      limit?: number;
      offset?: number;
    },
  ): Promise<Alert[]> {
    return this.alertsService.getAlerts(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get alert statistics' })
  @ApiResponse({ status: 200, description: 'Alert statistics' })
  async getStats() {
    return this.alertsService.getAlertStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get alert by ID' })
  @ApiResponse({ status: 200, description: 'Alert details' })
  @ApiResponse({ status: 404, description: 'Alert not found' })
  async getAlert(@Param('id') id: string): Promise<Alert | null> {
    const alert = this.alertsService.getAlert(id);
    return alert || null;
  }

  @Patch(':id/acknowledge')
  @ApiOperation({ summary: 'Acknowledge an alert' })
  @ApiResponse({ status: 200, description: 'Alert acknowledged' })
  @ApiResponse({ status: 404, description: 'Alert not found' })
  async acknowledgeAlert(
    @Param('id') id: string,
    @Body() body: { acknowledgedBy: string },
  ): Promise<Alert | null> {
    return this.alertsService.acknowledgeAlert(id, body.acknowledgedBy);
  }

  @Post('cleanup')
  @ApiOperation({ summary: 'Clean up old alerts' })
  @ApiResponse({ status: 200, description: 'Number of deleted alerts' })
  async cleanupAlerts(@Body() body: { olderThan: number }): Promise<{ deleted: number }> {
    const deleted = this.alertsService.clearOldAlerts(body.olderThan);
    return { deleted };
  }
}
