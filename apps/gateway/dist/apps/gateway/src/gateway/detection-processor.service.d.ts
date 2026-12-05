import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GNSSMeasurement, SpoofingDetectionResult } from '@gnss-detector/shared';
export declare class DetectionProcessorService implements OnModuleInit, OnModuleDestroy {
    private configService;
    private readonly logger;
    private processorProcess;
    private requestQueue;
    private requestId;
    private isReady;
    private isStarting;
    constructor(configService: ConfigService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    private startProcessor;
    private waitForReady;
    private handleProcessorResponse;
    private rejectAllPending;
    private stopProcessor;
    processMeasurement(measurement: GNSSMeasurement): Promise<SpoofingDetectionResult>;
    markReady(): void;
}
