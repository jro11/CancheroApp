import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { validateI18nDirectory } from './check-i18n.mjs';

test('AC-11-03: passes when all translation scopes have matching es and en keys', () => {
  const i18nRoot = path.resolve(import.meta.dirname, '..', 'public', 'i18n');
  assert.deepEqual(validateI18nDirectory(i18nRoot), []);
});

test('AC-11-03: fails when a key is missing from an English translation file', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'doblepared-i18n-'));
  try {
    const scopeDir = path.join(tmpRoot, 'common');
    fs.mkdirSync(scopeDir, { recursive: true });
    fs.writeFileSync(
      path.join(scopeDir, 'es.json'),
      JSON.stringify({ app: { name: 'Doble Pared', tagline: 'Reservá tu cancha.' } }),
    );
    fs.writeFileSync(
      path.join(scopeDir, 'en.json'),
      JSON.stringify({ app: { name: 'Doble Pared' } }),
    );

    const errors = validateI18nDirectory(tmpRoot);
    assert.ok(errors.includes('Missing key in common/en.json: "app.tagline"'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
