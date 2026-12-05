import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn, ChildProcess } from 'child_process';
import { resolve } from 'path';
import { GNSSMeasurement, SpoofingDetectionResult } from '@gnss-detector/shared';

interface ProcessorRequest {
  id: string;
  measurement: GNSSMeasurement;
  resolve: (result: SpoofingDetectionResult) => void;
  reject: (error: Error) => void;
}

@Injectable()
export class DetectionProcessorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DetectionProcessorService.name);
  private processorProcess: ChildProcess | null = null;
  private requestQueue = new Map<string, ProcessorRequest>();
  private requestId = 0;
  private isReady = false;
  private isStarting = false;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    if (!this.isStarting) {
      await this.startProcessor();
    }
  }

  async onModuleDestroy() {
    this.stopProcessor();
  }

  private async startProcessor(): Promise<void> {
    if (this.isStarting || this.processorProcess) {
      this.logger.warn('Processor already starting or running, skipping');
      return;
    }
    this.isStarting = true;

    const processorPath =
      this.configService.get<string>('PROCESSOR_PATH') ||
      '../../gnss-processor/target/release/gnss-processor';

    // Resolve to absolute path to avoid working directory issues
    const absolutePath = resolve(process.cwd(), processorPath);

    this.logger.log(`Starting GNSS processor: ${absolutePath}`);

    this.processorProcess = spawn(absolutePath, [], {
      stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
      env: { ...process.env, RUST_LOG: 'info' },
    });

    let stdoutBuffer = '';

    this.processorProcess.stdout?.on('data', (data) => {
      const output = data.toString();
      stdoutBuffer += output;
      this.logger.debug(`Processor stdout: ${output.trim()}`);

      // Check for READY signal
      if (output.includes('READY')) {
        this.isReady = true;
      }

      // Process complete lines for responses
      const lines = stdoutBuffer.split('\n');
      stdoutBuffer = lines.pop() || '';

      for (const line of lines) {
        if (line.trim()) {
          try {
            const message = JSON.parse(line);
            if (message.type !== 'error') {
              this.handleProcessorResponse(message);
            }
          } catch {
            // Not a JSON message, ignore
          }
        }
      }
    });

    this.processorProcess.stderr?.on('data', (data) => {
      this.logger.error(`Processor stderr: ${data}`);
    });

    this.processorProcess.on('message', (message: SpoofingDetectionResult) => {
      this.handleProcessorResponse(message);
    });

    this.processorProcess.on('error', (error) => {
      this.logger.error(`Processor process error: ${error.message}`);
      this.isReady = false;
      this.isStarting = false;
    });

    this.processorProcess.on('exit', (code, signal) => {
      this.logger.warn(`Processor exited with code ${code}, signal ${signal}`);
      this.isReady = false;
      this.isStarting = false;
      this.processorProcess = null;
      this.rejectAllPending(new Error(`Processor exited: ${code}`));
    });

    // Wait for processor to be ready
    await this.waitForReady();
  }

  private waitForReady(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Processor startup timeout'));
      }, 10000);

      const checkReady = () => {
        if (this.isReady) {
          clearTimeout(timeout);
          resolve();
        } else {
          setTimeout(checkReady, 100);
        }
      };
      checkReady();
    });
  }

  private handleProcessorResponse(result: SpoofingDetectionResult): void {
    const request = this.requestQueue.get(result.vehicleId);
    if (request) {
      this.requestQueue.delete(result.vehicleId);
      request.resolve(result);
    }
  }

  private rejectAllPending(error: Error): void {
    for (const request of this.requestQueue.values()) {
      request.reject(error);
    }
    this.requestQueue.clear();
  }

  private stopProcessor(): void {
    if (this.processorProcess) {
      this.processorProcess.kill('SIGTERM');
      this.processorProcess = null;
      this.isReady = false;
      this.isStarting = false;
    }
  }

  async processMeasurement(measurement: GNSSMeasurement): Promise<SpoofingDetectionResult> {
    if (!this.isReady || !this.processorProcess) {
      throw new Error('Processor not ready');
    }

    const id = `${measurement.vehicleId}-${++this.requestId}`;

    return new Promise((resolve, reject) => {
      const request: ProcessorRequest = { id, measurement, resolve, reject };
      this.requestQueue.set(id, request);

      // Send to processor via stdin
      const message = JSON.stringify({ type: 'process', id, measurement });
      this.processorProcess!.stdin?.write(message + '\n');

      // Timeout after 5 seconds
      setTimeout(() => {
        if (this.requestQueue.has(id)) {
          this.requestQueue.delete(id);
          reject(new Error('Processor timeout'));
        }
      }, 5000);
    });
  }

  // Called when processor sends ready signal
  markReady(): void {
    this.isReady = true;
  }
}
