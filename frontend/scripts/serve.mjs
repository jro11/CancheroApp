import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(scriptDir, '..');
const rootDir = path.resolve(frontendDir, '..');

function loadRootEnv() {
  const envPath = path.join(rootDir, '.env');
  const values = {};
  if (!fs.existsSync(envPath)) {
    return values;
  }
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex > 0) {
      values[line.slice(0, eqIndex).trim()] = line.slice(eqIndex + 1).trim();
    }
  }
  return values;
}

const env = loadRootEnv();
const frontendPort = process.env.FRONTEND_PORT || env.FRONTEND_PORT || '4200';
const mockApiPort = process.env.MOCK_API_PORT || env.MOCK_API_PORT || '4010';
const isMock = process.argv.includes('--mock');

const ngBin = path.join(frontendDir, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const prismBin = path.join(frontendDir, 'node_modules', '@stoplight', 'prism-cli', 'dist', 'index.js');

const children = [];
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

function launch(entry, args) {
  const child = spawn(process.execPath, [entry, ...args], {
    cwd: frontendDir,
    stdio: 'inherit',
  });
  children.push(child);
  child.on('exit', (code) => {
    shutdown(code ?? 0);
  });
  return child;
}

if (isMock) {
  launch(prismBin, ['mock', '../docs/contracts/openapi.yaml', '-h', '127.0.0.1', '-p', mockApiPort]);
  launch(ngBin, ['serve', '--port', frontendPort, '--proxy-config', 'proxy.mock.conf.js']);
} else {
  launch(ngBin, ['serve', '--port', frontendPort, '--proxy-config', 'proxy.conf.js']);
}
