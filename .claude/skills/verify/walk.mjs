// Walks through journeys in a real browser, with screenshots. See SKILL.md.
// Usage: node .claude/skills/verify/walk.mjs <journey> [<journey>...]
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { e2eDir, resolveRuntimeEnv } from '../../../e2e/scripts/env.mjs';

const { chromium, expect } = createRequire(path.join(e2eDir, 'package.json'))('@playwright/test');

const skillDir = path.dirname(fileURLToPath(import.meta.url));
const baseURL = `http://localhost:${resolveRuntimeEnv().frontendPort}`;
const WIDTHS = [390, 1280];
const LANGS = { es: 'es-AR', en: 'en-US' };

/** What no screen may have, whatever the journey. Runs inside the page. */
function findDefects() {
  const defects = [];
  const extra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (extra > 0) {
    defects.push(`${extra}px of horizontal scroll`);
  }
  const keys = document.body.innerText.match(/^[a-z][\w-]*(\.[a-zA-Z][\w-]*)+$/gm);
  if (keys) {
    defects.push(`texts without translation: ${[...new Set(keys)].join(', ')}`);
  }
  return defects;
}

async function walk(browser, name, journey, width, lang) {
  const context = await browser.newContext({
    baseURL,
    locale: LANGS[lang],
    // Not the zone of the clubs, so an hour shown in the zone of the browser is noticed.
    timezoneId: 'Europe/Madrid',
    viewport: { width, height: width < 600 ? 844 : 800 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);

  const problems = [];
  page.on('pageerror', (error) => problems.push(`error in the page: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(`console: ${message.text()} (${message.location().url})`);
    }
  });

  let shots = 0;
  const shot = async (label) => {
    shots += 1;
    // The picture shows the final state: with the fonts and after the animations.
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .every((animation) => animation.effect?.getTiming().iterations === Infinity || animation.playState !== 'running'),
    );
    problems.push(...(await page.evaluate(findDefects)).map((defect) => `${label}: ${defect}`));
    const file = `${width}-${lang}-${shots}-${label}.png`;
    await page.screenshot({ path: path.join(skillDir, '.run', name, file), fullPage: true });
  };

  /** Calls the API as this browser would, with its cookies and the CSRF header. */
  const api = async (method, url, { headers = {}, data } = {}) => {
    if (method !== 'GET') {
      await context.request.get('/api/v1/auth/session');
      const cookies = await context.cookies(baseURL);
      headers['X-XSRF-TOKEN'] = cookies.find((cookie) => cookie.name === 'XSRF-TOKEN')?.value ?? '';
    }
    const response = await context.request.fetch(`/api/v1${url}`, { method, headers, data });
    if (!response.ok()) {
      throw new Error(`${method} ${url} answered ${response.status()}: ${await response.text()}`);
    }
    return response.status() === 204 ? null : response.json();
  };

  try {
    await journey({ page, api, shot, expect, lang, width });
  } catch (error) {
    problems.push(error.message.replace(/\u001b\[\d+m/g, ''));
    await page.screenshot({ path: path.join(skillDir, '.run', name, `${width}-${lang}-FAILED.png`) });
  }
  await context.close();
  return { shots, problems };
}

const names = process.argv.slice(2);
const available = fs
  .readdirSync(path.join(skillDir, 'journeys'))
  .map((file) => path.basename(file, '.mjs'));
if (names.length === 0 || names.some((name) => !available.includes(name))) {
  console.error(`Usage: node .claude/skills/verify/walk.mjs <journey>...\nJourneys: ${available.join(', ')}`);
  process.exit(1);
}

const browser = await chromium.launch();
let failed = false;
console.log('| Journey | Width | Language | Screenshots | Result |\n|---|---|---|---|---|');
for (const name of names) {
  const { default: journey } = await import(`./journeys/${name}.mjs`);
  fs.rmSync(path.join(skillDir, '.run', name), { recursive: true, force: true });
  for (const width of WIDTHS) {
    for (const lang of Object.keys(LANGS)) {
      const { shots, problems } = await walk(browser, name, journey, width, lang);
      failed ||= problems.length > 0;
      const result = problems.length ? `FAILED: ${problems.join('; ').replace(/\s*\n\s*/g, ' ')}` : 'ok';
      console.log(`| ${name} | ${width} | ${lang} | ${shots} | ${result} |`);
    }
  }
}
await browser.close();
console.log(`\nScreenshots: ${path.join(skillDir, '.run')}`);
process.exit(failed ? 1 : 0);
