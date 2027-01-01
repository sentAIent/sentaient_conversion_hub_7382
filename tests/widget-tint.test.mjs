import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  DEFAULT_WIDGET_TINTS,
  WIDGET_TINT_EVENT,
  WIDGET_TINT_IDS,
  WIDGET_TINT_STORAGE_KEY,
  loadWidgetTints,
  resetWidgetTint,
  resolveEffectiveSurfaceTint,
  sanitizeSurfaceTint,
  sanitizeWidgetTints,
  updateWidgetSurfaceTint,
} from '../src/services/widgetTint.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function withMockWindow(fn) {
  const store = new Map();
  const events = [];
  const prevWindow = globalThis.window;
  const prevCustomEvent = globalThis.CustomEvent;
  globalThis.CustomEvent = class MockCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    dispatchEvent: (ev) => events.push(ev),
  };
  try {
    return fn({ store, events });
  } finally {
    globalThis.window = prevWindow;
    globalThis.CustomEvent = prevCustomEvent;
  }
}

test('DEFAULT_WIDGET_TINTS starts off for every widget and surface', () => {
  assert.deepEqual(WIDGET_TINT_IDS, ['maya', 'mindwave', 'sphinx', 'icebreaker']);
  for (const id of WIDGET_TINT_IDS) {
    assert.equal(DEFAULT_WIDGET_TINTS[id].button.mode, 'off');
    assert.equal(DEFAULT_WIDGET_TINTS[id].window.mode, 'off');
  }
});

test('sanitizeSurfaceTint and sanitizeWidgetTints reject invalid inputs safely', () => {
  const sanitized = sanitizeSurfaceTint(
    { mode: 'bogus', color: 'not-hex', rainbow: 1, intensity: 9, blend: 'invalid' },
    '#22d3ee'
  );
  assert.deepEqual(sanitized, {
    mode: 'off',
    color: '#22D3EE',
    rainbow: true,
    intensity: 1.0,
    blend: 'color',
  });

  const clampedLow = sanitizeSurfaceTint({ mode: 'custom', color: '#ff00aa', intensity: 0.001, blend: 'soft-light' });
  assert.equal(clampedLow.intensity, 0.05);
  assert.equal(clampedLow.color, '#FF00AA');
  assert.equal(clampedLow.blend, 'soft-light');

  const all = sanitizeWidgetTints(null);
  assert.equal(all.sphinx.button.mode, 'off');
  assert.equal(all.icebreaker.window.color, '#00FFCC');
});

test('updateWidgetSurfaceTint persists button, window, and both independently and emits event', () => {
  withMockWindow(({ store, events }) => {
    updateWidgetSurfaceTint('sphinx', 'button', { mode: 'custom', color: '#10b981', intensity: 0.7 });
    let loaded = loadWidgetTints();
    assert.equal(loaded.sphinx.button.mode, 'custom');
    assert.equal(loaded.sphinx.button.color, '#10B981');
    assert.equal(loaded.sphinx.button.intensity, 0.7);
    assert.equal(loaded.sphinx.window.mode, 'off');
    assert.equal(loaded.mindwave.button.mode, 'off');

    updateWidgetSurfaceTint('mindwave', 'window', { mode: 'match-page' });
    loaded = loadWidgetTints();
    assert.equal(loaded.mindwave.button.mode, 'off');
    assert.equal(loaded.mindwave.window.mode, 'match-page');

    updateWidgetSurfaceTint('maya', 'both', { mode: 'custom', rainbow: true, blend: 'ambient' });
    loaded = loadWidgetTints();
    assert.equal(loaded.maya.button.mode, 'custom');
    assert.equal(loaded.maya.button.rainbow, true);
    assert.equal(loaded.maya.window.rainbow, true);
    assert.equal(loaded.maya.window.blend, 'ambient');

    assert.equal(store.has(WIDGET_TINT_STORAGE_KEY), true);
    assert.equal(events.length, 3);
    assert.equal(events[2].type, WIDGET_TINT_EVENT);

    resetWidgetTint('sphinx');
    loaded = loadWidgetTints();
    assert.equal(loaded.sphinx.button.mode, 'off');
    assert.equal(loaded.maya.button.mode, 'custom');
  });
});

test('resolveEffectiveSurfaceTint handles off, match-page, and custom modes accurately', () => {
  assert.equal(resolveEffectiveSurfaceTint({ mode: 'off' }, { enabled: true, intensity: 1, color: '#EF4444' }).active, false);

  const matchOff = resolveEffectiveSurfaceTint({ mode: 'match-page' }, { enabled: false, intensity: 1, color: '#EF4444' });
  assert.equal(matchOff.active, false);

  const matchOn = resolveEffectiveSurfaceTint(
    { mode: 'match-page' },
    { enabled: true, color: '#ef4444', rainbow: true, intensity: 0.82, mode: 'soft-light' }
  );
  assert.deepEqual(matchOn, {
    active: true,
    mode: 'match-page',
    color: '#EF4444',
    rainbow: true,
    intensity: 0.82,
    blend: 'soft-light',
  });

  const custom = resolveEffectiveSurfaceTint(
    { mode: 'custom', color: '#a855f7', rainbow: false, intensity: 0.6, blend: 'ambient' },
    { enabled: false }
  );
  assert.equal(custom.active, true);
  assert.equal(custom.color, '#A855F7');
  assert.equal(custom.blend, 'ambient');
});

test('all 4 widgets and GlobalPageTint wire up independent button/window tint controls and Icebreaker zIndex 9991', () => {
  const globalTint = read('src/components/ui/GlobalPageTint.jsx');
  for (const token of ['WidgetTintControls', 'tint-tab-', 'WIDGET_TINT_IDS', 'widgetTints']) {
    assert.equal(globalTint.includes(token), true, `GlobalPageTint.jsx missing ${token}`);
  }

  const mw = read('src/components/ecosystem/MindWaveEmbedWidget.jsx');
  for (const token of ['useWidgetTint', 'mindwave-button-tint-overlay', 'mindwave-window-tint-overlay', 'WidgetTintHeaderControl']) {
    assert.equal(mw.includes(token), true, `MindWaveEmbedWidget.jsx missing ${token}`);
  }

  const sx = read('src/components/ecosystem/SphinxEmbedHostWidget.jsx');
  for (const token of ['useWidgetTint', 'sphinx-button-tint-overlay', 'sphinx-window-tint-overlay', 'WidgetTintHeaderControl']) {
    assert.equal(sx.includes(token), true, `SphinxEmbedHostWidget.jsx missing ${token}`);
  }

  const ib = read('src/components/ecosystem/IcebreakerEmbedWidget.jsx');
  for (const token of ['useWidgetTint', 'icebreaker-button-tint-overlay', 'icebreaker-window-tint-overlay', 'WidgetTintHeaderControl', 'zIndex: 9991']) {
    assert.equal(ib.includes(token), true, `IcebreakerEmbedWidget.jsx missing ${token}`);
  }
  assert.equal(ib.includes('bottomOffset}px + env(safe-area-inset-bottom, 0px))`,\n            ...sideStyle,\n            zIndex: 9992'), false);

  const maya = read('src/components/ecosystem/AskMayaConcierge.jsx');
  for (const token of ['useWidgetTint', 'maya-button-tint-overlay', 'maya-window-tint-overlay', 'WidgetTintHeaderControl']) {
    assert.equal(maya.includes(token), true, `AskMayaConcierge.jsx missing ${token}`);
  }
});
