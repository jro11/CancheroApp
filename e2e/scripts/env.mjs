import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
export const e2eDir = path.resolve(scriptsDir, '..');
export const rootDir = path.resolve(e2eDir, '..');

export function loadRootEnv() {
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

export function resolveRuntimeEnv() {
  const fileEnv = loadRootEnv();
  const pick = (key, fallback) => process.env[key] || fileEnv[key] || fallback;

  const postgresPort = pick('POSTGRES_PORT', '5432');
  const backendPort = pick('BACKEND_PORT', '8080');
  const frontendPort = pick('FRONTEND_PORT', '4200');
  const mailPort = pick('SPRING_MAIL_PORT', pick('MAILPIT_SMTP_PORT', '1025'));

  return {
    postgresPort,
    backendPort,
    frontendPort,
    mailPort,
    datasourceUrl: pick(
      'SPRING_DATASOURCE_URL',
      `jdbc:postgresql://localhost:${postgresPort}/${pick('POSTGRES_DB', 'courtbooking')}`,
    ),
    datasourceUsername: pick('SPRING_DATASOURCE_USERNAME', pick('POSTGRES_USER', 'courtbooking')),
    datasourcePassword: pick(
      'SPRING_DATASOURCE_PASSWORD',
      pick('POSTGRES_PASSWORD', 'courtbooking'),
    ),
    appBaseUrl: pick('APP_BASE_URL', `http://localhost:${frontendPort}`),
  };
}
