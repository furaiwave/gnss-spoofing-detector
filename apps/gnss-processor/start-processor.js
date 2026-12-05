const { spawn } = require('child_process');
const path = require('path');

const processorPath = path.join(__dirname, 'target', 'release', 'gnss-processor.exe');

console.log('Starting GNSS Processor...');
console.log(`Binary path: ${processorPath}`);

const processor = spawn(processorPath, [], {
  stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
  env: { ...process.env, RUST_LOG: 'info' },
});

processor.stdout.on('data', (data) => {
  const output = data.toString().trim();
  if (output) {
    console.log(`[PROCESSOR] ${output}`);
  }
});

processor.stderr.on('data', (data) => {
  const output = data.toString().trim();
  if (output) {
    console.error(`[PROCESSOR ERROR] ${output}`);
  }
});

processor.on('error', (err) => {
  console.error(`Failed to start processor: ${err.message}`);
  process.exit(1);
});

processor.on('exit', (code, signal) => {
  console.log(`Processor exited with code ${code}, signal ${signal}`);
  process.exit(code || 0);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down processor...');
  processor.kill('SIGTERM');
});

process.on('SIGTERM', () => {
  console.log('Shutting down processor...');
  processor.kill('SIGTERM');
});

// Keep the process alive
setInterval(() => {}, 1000);