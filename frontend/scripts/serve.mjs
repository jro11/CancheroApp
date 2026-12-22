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

const binExt = process.platform === 'win32' ? '.cmd' : '';
const bin = (name) => path.join(frontendDir, 'node_modules', '.bin', `${name}${binExt}`);

const child = isMock
  ? spawn(
      bin('concurrently'),
      [
        '--kill-others-on-fail',
        '--names',
        'mock-api,web',
        '--prefix-colors',
        'cyan,green',
        `prism mock ../docs/contracts/openapi.yaml -h 127.0.0.1 -p ${mockApiPort}`,
        `ng serve --port ${frontendPort} --proxy-config proxy.mock.conf.js`,
      ],
      { cwd: frontendDir, stdio: 'inherit', shell: process.platform === 'win32' },
    )
  : spawn(
      bin('ng'),
      ['serve', '--port', frontendPort, '--proxy-config', 'proxy.conf.js'],
      { cwd: frontendDir, stdio: 'inherit', shell: process.platform === 'win32' },
    );

child.on('exit', (code) => process.exit(code ?? 0));
