import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MATRIX_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viteBin = path.join(MATRIX_ROOT, 'node_modules', '.bin', 'vite');

const backend = spawn('node', [path.join(MATRIX_ROOT, 'server', 'index.mjs')], {
  cwd: MATRIX_ROOT,
  stdio: 'inherit',
});

const frontend = spawn(viteBin, ['--port', '5175'], {
  cwd: MATRIX_ROOT,
  stdio: 'inherit',
});

function shutdown(signal) {
  for (const child of [backend, frontend]) {
    if (!child.killed) child.kill(signal);
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

backend.on('exit', (code) => {
  if (code && code !== 0) shutdown('SIGTERM');
});
frontend.on('exit', (code) => {
  if (code && code !== 0) shutdown('SIGTERM');
});
