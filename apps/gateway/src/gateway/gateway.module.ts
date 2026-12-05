import { Module } from '@nestjs/common';
import { GNSSGateway } from './gnss.gateway';
import { TelemetryService } from './telemetry.service';
import { DetectionProcessorService } from './detection-processor.service';
import { AlertsModule } from '../alerts/alerts.module';

@Module({
  imports: [AlertsModule],
  providers: [GNSSGateway, TelemetryService, DetectionProcessorService],
  exports: [TelemetryService, DetectionProcessorService],
})
export class GatewayModule {}
