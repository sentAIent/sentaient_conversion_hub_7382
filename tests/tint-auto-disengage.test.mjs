import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const store = new Map();
const sessionStore = new Map();

globalThis.window = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  },
  sessionStorage: {
    getItem: (k) => (sessionStore.has(k) ? sessionStore.get(k) : null),
    setItem: (k, v) => sessionStore.set(k, String(v)),
    removeItem: (k) => sessionStore.delete(k),
    clear: () => sessionStore.clear(),
  },
  dispatchEvent: () => {},
  CustomEvent: class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  },
};

globalThis.document = {
  documentElement: { dataset: {} },
};

const tmpDir = mkdtempSync(join(tmpdir(), 'tint-pref-test-'));
const bundlePath = join(tmpDir, 'userPreferences.mjs');
execFileSync('node_modules/.bin/esbuild', [
  'src/services/userPreferences.js',
  '--bundle',
  '--format=esm',
  '--platform=node',
  `--outfile=${bundlePath}`,
]);

const {
  DEFAULT_USER_PREFS,
  VALID_TINT_AUTO_DISENGAGE_MODES,
  loadUserPreferences,
  saveUserPreferences,
} = await import(pathToFileURL(bundlePath).href);

test.after(() => {
  rmSync(tmpDir, { recursive: true, force: true });
});

test('DEFAULT_USER_PREFS.tintAutoDisengage defaults to ask', () => {
  assert.equal(DEFAULT_USER_PREFS.tintAutoDisengage, 'ask');
  assert.deepEqual(
    Array.from(VALID_TINT_AUTO_DISENGAGE_MODES).sort(),
    ['ask', 'auto', 'keep']
  );
});

test('saveUserPreferences persists auto and keep tintAutoDisengage modes', () => {
  store.clear();
  const savedAuto = saveUserPreferences({ tintAutoDisengage: 'auto' });
  assert.equal(savedAuto.tintAutoDisengage, 'auto');
  assert.equal(loadUserPreferences().tintAutoDisengage, 'auto');
  assert.equal(document.documentElement.dataset.tintAutoDisengage, 'auto');

  const savedKeep = saveUserPreferences({ tintAutoDisengage: 'keep' });
  assert.equal(savedKeep.tintAutoDisengage, 'keep');
  assert.equal(loadUserPreferences().tintAutoDisengage, 'keep');
  assert.equal(document.documentElement.dataset.tintAutoDisengage, 'keep');
});

test('invalid tintAutoDisengage values sanitize back to ask', () => {
  store.clear();
  const savedInvalid = saveUserPreferences({ tintAutoDisengage: 'bogus_mode' });
  assert.equal(savedInvalid.tintAutoDisengage, 'ask');
  assert.equal(loadUserPreferences().tintAutoDisengage, 'ask');

  store.set(
    'sentaient_user_prefs_v1',
    JSON.stringify({ defaultsVersion: 3, tintAutoDisengage: 'nope' })
  );
  assert.equal(loadUserPreferences().tintAutoDisengage, 'ask');
});
