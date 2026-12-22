const fs = require('node:fs');
const path = require('node:path');

function loadRootEnv() {
  const envPath = path.resolve(__dirname, '..', '.env');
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
const backendPort = process.env.BACKEND_PORT || env.BACKEND_PORT || '8080';

module.exports = {
  '/api': {
    target: `http://127.0.0.1:${backendPort}`,
    secure: false,
    changeOrigin: true,
  },
};
