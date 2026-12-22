import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { resolveRuntimeEnv, rootDir } from './env.mjs';

const runtime = resolveRuntimeEnv();
const backendDir = path.join(rootDir, 'backend');
const jarPath = process.env.E2E_BACKEND_JAR
  ? path.resolve(rootDir, process.env.E2E_BACKEND_JAR)
  : null;

const env = {
  ...process.env,
  BACKEND_PORT: runtime.backendPort,
  APP_BASE_URL: runtime.appBaseUrl,
  SPRING_DATASOURCE_URL: runtime.datasourceUrl,
  SPRING_DATASOURCE_USERNAME: runtime.datasourceUsername,
  SPRING_DATASOURCE_PASSWORD: runtime.datasourcePassword,
  SPRING_MAIL_PORT: runtime.mailPort,
  SPRING_PROFILES_ACTIVE: 'dev',
};

let child;
if (jarPath && fs.existsSync(jarPath)) {
  const javaBin = process.env.JAVA_HOME
    ? path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')
    : 'java';
  child = spawn(javaBin, ['-jar', jarPath, '--spring.profiles.active=dev'], {
    cwd: backendDir,
    env,
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  });
} else if (process.platform === 'win32') {
  child = spawn('cmd.exe', ['/d', '/c', '.\\mvnw.cmd', 'spring-boot:run', '-B'], {
    cwd: backendDir,
    env,
    stdio: 'inherit',
  });
} else {
  child = spawn('./mvnw', ['spring-boot:run', '-B'], {
    cwd: backendDir,
    env,
    stdio: 'inherit',
    detached: true,
  });
}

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
