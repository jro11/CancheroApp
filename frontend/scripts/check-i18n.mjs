import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REQUIRED_LANGS = ['es', 'en'];

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flattenKeys(value, fullKey));
    } else if (typeof value === 'string') {
      keys.push(fullKey);
    } else {
      throw new Error(`Translation key "${fullKey}" must be a string or nested object`);
    }
  }
  return keys.sort();
}

export function validateI18nDirectory(i18nRoot) {
  const errors = [];

  if (!fs.existsSync(i18nRoot)) {
    return [`Translation directory not found: ${i18nRoot}`];
  }

  const scopes = fs
    .readdirSync(i18nRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  if (scopes.length === 0) {
    return [`No translation scopes found in ${i18nRoot}`];
  }

  for (const scope of scopes) {
    const scopeDir = path.join(i18nRoot, scope);
    const keysByLang = new Map();

    for (const lang of REQUIRED_LANGS) {
      const filePath = path.join(scopeDir, `${lang}.json`);
      if (!fs.existsSync(filePath)) {
        errors.push(`Missing translation file: ${scope}/${lang}.json`);
        continue;
      }

      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          errors.push(`Translation file must contain a JSON object: ${scope}/${lang}.json`);
          continue;
        }
        keysByLang.set(lang, new Set(flattenKeys(parsed)));
      } catch (err) {
        errors.push(`Invalid translation file ${scope}/${lang}.json: ${err.message}`);
      }
    }

    if (keysByLang.size === REQUIRED_LANGS.length) {
      const esKeys = keysByLang.get('es');
      const enKeys = keysByLang.get('en');

      for (const key of esKeys) {
        if (!enKeys.has(key)) {
          errors.push(`Missing key in ${scope}/en.json: "${key}"`);
        }
      }
      for (const key of enKeys) {
        if (!esKeys.has(key)) {
          errors.push(`Missing key in ${scope}/es.json: "${key}"`);
        }
      }
    }
  }

  return errors;
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(currentFile)) {
  const i18nRoot = path.resolve(path.dirname(currentFile), '..', 'public', 'i18n');
  const errors = validateI18nDirectory(i18nRoot);
  if (errors.length > 0) {
    console.error('i18n key check failed:');
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }
  console.log('i18n key check passed.');
}
