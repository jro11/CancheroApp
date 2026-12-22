import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { resolveRuntimeEnv, rootDir } from './env.mjs';

const runtime = resolveRuntimeEnv();
const frontendDir = path.join(rootDir, 'frontend');
const env = {
  ...process.env,
  FRONTEND_PORT: runtime.frontendPort,
  BACKEND_PORT: runtime.backendPort,
};

const generatedClientEntry = path.join(frontendDir, 'src', 'app', 'api', 'api.ts');
if (!fs.existsSync(generatedClientEntry)) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const gen = spawnSync(npmCmd, ['run', 'api:generate'], {
    cwd: frontendDir,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (gen.status !== 0) {
    process.exit(gen.status ?? 1);
  }
}

const child = spawn(process.execPath, [path.join('scripts', 'serve.mjs')], {
  cwd: frontendDir,
  env,
  stdio: 'inherit',
  detached: process.platform !== 'win32',
});

let stopping = false;
function stopTree(exitCode = 0) {
  if (stopping) {
    return;
  }
  stopping = true;
  if (child?.pid && child.exitCode === null) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        child.kill('SIGTERM');
      }
    }
  }
  process.exit(exitCode);
}

process.on('SIGINT', () => stopTree(0));
process.on('SIGTERM', () => stopTree(0));

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
