"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var DetectionProcessorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DetectionProcessorService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const child_process_1 = require("child_process");
const path_1 = require("path");
let DetectionProcessorService = DetectionProcessorService_1 = class DetectionProcessorService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(DetectionProcessorService_1.name);
        this.processorProcess = null;
        this.requestQueue = new Map();
        this.requestId = 0;
        this.isReady = false;
        this.isStarting = false;
    }
    async onModuleInit() {
        if (!this.isStarting) {
            await this.startProcessor();
        }
    }
    async onModuleDestroy() {
        this.stopProcessor();
    }
    async startProcessor() {
        if (this.isStarting || this.processorProcess) {
            this.logger.warn('Processor already starting or running, skipping');
            return;
        }
        this.isStarting = true;
        const processorPath = this.configService.get('PROCESSOR_PATH') ||
            '../../gnss-processor/target/release/gnss-processor';
        const absolutePath = (0, path_1.resolve)(process.cwd(), processorPath);
        this.logger.log(`Starting GNSS processor: ${absolutePath}`);
        this.processorProcess = (0, child_process_1.spawn)(absolutePath, [], {
            stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
            env: { ...process.env, RUST_LOG: 'info' },
        });
        let stdoutBuffer = '';
        this.processorProcess.stdout?.on('data', (data) => {
            const output = data.toString();
            stdoutBuffer += output;
            this.logger.debug(`Processor stdout: ${output.trim()}`);
            if (output.includes('READY')) {
                this.isReady = true;
            }
            const lines = stdoutBuffer.split('\n');
            stdoutBuffer = lines.pop() || '';
            for (const line of lines) {
                if (line.trim()) {
                    try {
                        const message = JSON.parse(line);
                        if (message.type !== 'error') {
                            this.handleProcessorResponse(message);
                        }
                    }
                    catch {
                    }
                }
            }
        });
        this.processorProcess.stderr?.on('data', (data) => {
            this.logger.error(`Processor stderr: ${data}`);
        });
        this.processorProcess.on('message', (message) => {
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
        await this.waitForReady();
    }
    waitForReady() {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Processor startup timeout'));
            }, 10000);
            const checkReady = () => {
                if (this.isReady) {
                    clearTimeout(timeout);
                    resolve();
                }
                else {
                    setTimeout(checkReady, 100);
                }
            };
            checkReady();
        });
    }
    handleProcessorResponse(result) {
        const request = this.requestQueue.get(result.vehicleId);
        if (request) {
            this.requestQueue.delete(result.vehicleId);
            request.resolve(result);
        }
    }
    rejectAllPending(error) {
        for (const request of this.requestQueue.values()) {
            request.reject(error);
        }
        this.requestQueue.clear();
    }
    stopProcessor() {
        if (this.processorProcess) {
            this.processorProcess.kill('SIGTERM');
            this.processorProcess = null;
            this.isReady = false;
            this.isStarting = false;
        }
    }
    async processMeasurement(measurement) {
        if (!this.isReady || !this.processorProcess) {
            throw new Error('Processor not ready');
        }
        const id = `${measurement.vehicleId}-${++this.requestId}`;
        return new Promise((resolve, reject) => {
            const request = { id, measurement, resolve, reject };
            this.requestQueue.set(id, request);
            const message = JSON.stringify({ type: 'process', id, measurement });
            this.processorProcess.stdin?.write(message + '\n');
            setTimeout(() => {
                if (this.requestQueue.has(id)) {
                    this.requestQueue.delete(id);
                    reject(new Error('Processor timeout'));
                }
            }, 5000);
        });
    }
    markReady() {
        this.isReady = true;
    }
};
exports.DetectionProcessorService = DetectionProcessorService;
exports.DetectionProcessorService = DetectionProcessorService = DetectionProcessorService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], DetectionProcessorService);
//# sourceMappingURL=detection-processor.service.js.map