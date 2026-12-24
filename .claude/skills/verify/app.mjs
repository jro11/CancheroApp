// Starts and stops the whole application of this worktree. See SKILL.md.
// Usage: node .claude/skills/verify/app.mjs start | stop [--wipe]
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveRuntimeEnv, rootDir } from '../../../e2e/scripts/env.mjs';

const runDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.run');
const statePath = path.join(runDir, 'processes.json');
const START_TIMEOUT_MS = 240_000;
const isWindows = process.platform === 'win32';

const runtime = resolveRuntimeEnv();
const services = [
  {
    name: 'backend',
    script: 'start-backend.mjs',
    url: `http://localhost:${runtime.backendPort}/actuator/health/readiness`,
  },
  {
    name: 'frontend',
    script: 'start-frontend.mjs',
    url: `http://localhost:${runtime.frontendPort}/clubes`,
  },
];

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function compose(...args) {
  const result = spawnSync('docker', ['compose', ...args], { cwd: rootDir, encoding: 'utf8' });
  if (result.status !== 0) {
    fail(`docker compose ${args.join(' ')} failed.\n${result.stderr || result.error}`);
  }
  return result.stdout;
}

async function answers(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3_000) });
    return response.ok;
  } catch {
    return false;
  }
}

/** Something listens there, even if it answers with an error. */
async function inUse(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(3_000) });
    return true;
  } catch (error) {
    return error.name === 'TimeoutError';
  }
}

/** The command of a running process, to never stop one that is not ours. */
function commandOf(pid) {
  const result = isWindows
    ? spawnSync(
        'powershell.exe',
        ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").CommandLine`],
        { encoding: 'utf8' },
      )
    : spawnSync('ps', ['-o', 'command=', '-p', String(pid)], { encoding: 'utf8' });
  return result.stdout ?? '';
}

function stopProcesses() {
  if (!fs.existsSync(statePath)) {
    return;
  }
  for (const { name, script, pid } of JSON.parse(fs.readFileSync(statePath, 'utf8'))) {
    if (!commandOf(pid).includes(script)) {
      console.log(`${name}: it was not running`);
      continue;
    }
    if (isWindows) {
      spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(-pid, 'SIGTERM');
    }
    console.log(`${name}: stopped`);
  }
  fs.rmSync(statePath);
}

async function start() {
  if (!fs.existsSync(path.join(rootDir, '.env'))) {
    fail('this worktree has no .env with its own ports. Run: bash scripts/worktree-setup.sh');
  }
  for (const { name, url } of services) {
    if (await inUse(url)) {
      fail(`something already answers at ${url}. Stop it first, or you would verify an old ${name}.`);
    }
  }

  compose('up', '-d', '--wait');
  console.log('database and mail catcher: ready');

  fs.mkdirSync(runDir, { recursive: true });
  const running = services.map(({ name, script }) => {
    const log = fs.openSync(path.join(runDir, `${name}.log`), 'w');
    const child = spawn(process.execPath, [path.join(rootDir, 'e2e', 'scripts', script)], {
      cwd: rootDir,
      detached: true,
      windowsHide: true,
      stdio: ['ignore', log, log],
    });
    child.unref();
    return { name, script, pid: child.pid, child };
  });
  fs.writeFileSync(
    statePath,
    JSON.stringify(running.map(({ name, script, pid }) => ({ name, script, pid }))),
  );

  const deadline = Date.now() + START_TIMEOUT_MS;
  for (const [index, { name, url }] of services.entries()) {
    while (!(await answers(url))) {
      const ended = running[index].child.exitCode !== null;
      if (ended || Date.now() > deadline) {
        const log = fs.readFileSync(path.join(runDir, `${name}.log`), 'utf8');
        console.error(log.split(/\r?\n/).slice(-40).join('\n'));
        stopProcesses();
        fail(`the ${name} ${ended ? 'stopped' : 'did not answer in time'}. The end of its log is above.`);
      }
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
    console.log(`${name}: ready`);
  }

  const mailpit = compose('port', 'mailpit', '8025').trim().split(':').pop();
  console.log(`\nApp:     http://localhost:${runtime.frontendPort}`);
  console.log(`API:     http://localhost:${runtime.backendPort}/api/v1`);
  console.log(`Emails:  http://localhost:${mailpit}`);
  console.log(`Logs:    ${path.relative(rootDir, runDir)}`);
  process.exit(0);
}

async function stop() {
  const wipe = process.argv.includes('--wipe');
  if (wipe && JSON.parse(compose('config', '--format', 'json')).name === 'doblepared') {
    fail('this worktree uses the shared Compose project "doblepared". Its data is not only yours.');
  }
  stopProcesses();
  compose('down', ...(wipe ? ['--volumes'] : []));
  console.log(`containers: removed${wipe ? ', with the data' : '. The data is kept'}`);
  for (const { name, url } of services) {
    if (await inUse(url)) {
      fail(`${url} still answers. That ${name} was not started by this script.`);
    }
  }
}

const command = process.argv[2];
if (command === 'start') {
  await start();
} else if (command === 'stop') {
  await stop();
} else {
  fail('usage: node .claude/skills/verify/app.mjs start | stop [--wipe]');
}
