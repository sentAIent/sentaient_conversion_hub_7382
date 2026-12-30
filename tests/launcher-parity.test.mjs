import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const OPEN_RING_RIGHT = 'M 4.1 15.9 A 21.5 21.5 0 1 1 4.1 32.1';
const OPEN_RING_LEFT = 'M 43.9 32.1 A 21.5 21.5 0 1 1 43.9 15.9';
const CHEVRON_LEFT = 'M 8.4 3.4 L 2.8 9 L 8.4 14.6';
const CHEVRON_RIGHT = 'M 3.6 3.4 L 9.2 9 L 3.6 14.6';

test('Ask Maya launcher matches MindWave collapse/expand orb and ring arrows everywhere', () => {
  const src = read('src/components/ecosystem/AskMayaConcierge.jsx');
  for (const token of [
    'loadLauncherMinimizedState',
    'saveLauncherMinimizedState',
    'maya-launcher-minimized-lotus',
    'maya-launcher-minimize-btn',
    'maya-launcher-expand-btn',
    'maya-launcher-expanded',
    'sentaient:exempt-sync',
    OPEN_RING_RIGHT,
    OPEN_RING_LEFT,
    CHEVRON_LEFT,
    CHEVRON_RIGHT,
  ]) {
    assert.equal(src.includes(token), true, `AskMayaConcierge.jsx missing ${token}`);
  }
});

test('MindWave and Sphinx React launchers default to minimized and share identical orb/arrow geometry', () => {
  const mw = read('src/components/ecosystem/MindWaveEmbedWidget.jsx');
  const sx = read('src/components/ecosystem/SphinxEmbedHostWidget.jsx');

  // Default minimized when localStorage is unset
  assert.match(mw, /if \(saved === null\) return true;\s*return saved !== '0';/);
  assert.match(sx, /if \(saved !== null\) return saved !== '0';/);
  assert.match(sx, /return true;/);

  for (const token of [OPEN_RING_RIGHT, OPEN_RING_LEFT, CHEVRON_LEFT, CHEVRON_RIGHT]) {
    assert.equal(mw.includes(token), true, `MindWaveEmbedWidget.jsx missing ${token}`);
    assert.equal(sx.includes(token), true, `SphinxEmbedHostWidget.jsx missing ${token}`);
  }

  for (const token of [
    'sphinx-launcher-collapsed-circle',
    'sphinx-launcher-expanded',
    'sphinx-launcher-minimize-btn',
    'sphinx-launcher-expand-btn',
    'data-tint-exempt="sphinx-embed"',
  ]) {
    assert.equal(sx.includes(token), true, `SphinxEmbedHostWidget.jsx missing ${token}`);
  }
});

test('Standalone Sphinx embed script is synced everywhere, matches MindWave arrows, and defaults minimized', () => {
  const pubSx = read('public/sphinx-embed.js');
  for (const copyPath of [
    'sphinx/sphinx-dashboard/public/sphinx-embed.js',
    'dist/sphinx-embed.js',
    'dist/sphinx/sphinx-embed.js',
  ]) {
    assert.equal(read(copyPath), pubSx, `${copyPath} should match public/sphinx-embed.js`);
  }

  for (const token of [
    'sentaient_sphinx_launcher_collapsed_v1',
    'sentaient-sphinx-launcher-circle',
    'sentaient-sphinx-launcher-minimize-btn',
    'sentaient-sphinx-launcher-expand-btn',
    'setCollapsed: setPillCollapsed',
    'isCollapsed:',
    OPEN_RING_RIGHT,
    OPEN_RING_LEFT,
    CHEVRON_LEFT,
    CHEVRON_RIGHT,
  ]) {
    assert.equal(pubSx.includes(token), true, `public/sphinx-embed.js missing ${token}`);
  }

  assert.equal(pubSx.includes("savedCollapsed !== '0'"), true);
});

test('Standalone MindWave embed script is synced to dist and defaults minimized', () => {
  const pubMw = read('public/mindwave-embed.js');
  assert.equal(read('dist/mindwave-embed.js'), pubMw, 'dist/mindwave-embed.js should match public/mindwave-embed.js');
  assert.equal(pubMw.includes("savedCollapsed !== '0'"), true);
  assert.equal(pubMw.includes('data-mindwave-start-expanded'), true);
});

test('Routes stacking observers track both collapsed and expanded launcher states', () => {
  const routes = read('src/Routes.jsx');
  assert.equal(routes.includes('[data-testid="maya-launcher-expanded"]'), true);
  assert.equal(routes.includes('[data-testid="mindwave-launcher-collapsed-circle"]'), true);
  assert.equal(routes.includes('[data-testid="mindwave-launcher-expanded"]'), true);
});

test('MindWave and Sphinx launchers and windows sit above Page Tint with opaque dark backgrounds', () => {
  const mw = read('src/components/ecosystem/MindWaveEmbedWidget.jsx');
  const sx = read('src/components/ecosystem/SphinxEmbedHostWidget.jsx');

  assert.equal(mw.includes('z-[9991]'), true);
  assert.equal(mw.includes('z-[9992]'), true);
  assert.equal(mw.includes('z-[9993]'), true);
  assert.equal(mw.includes('0.985'), true);
  assert.equal(mw.includes('rgba(7, 13, 27, 0.98)'), true);
  assert.equal(mw.includes('data-tint-exempt="mindwave-embed"'), true);

  assert.equal(sx.includes('zIndex: 9991'), true);
  assert.equal(sx.includes('zIndex: 9992'), true);
  assert.equal(sx.includes('zIndex: 9993'), true);
  assert.equal(sx.includes('0.985'), true);
  assert.equal(sx.includes('data-tint-exempt="sphinx-embed"'), true);

  const tint = read('src/components/ui/GlobalPageTint.jsx');
  assert.equal(tint.includes('isAboveTintOverlay'), true);
  assert.equal(tint.includes('createsContext'), true);
  assert.equal(tint.includes('maxTopZ > 9990'), true);

  const maya = read('src/components/ecosystem/AskMayaConcierge.jsx');
  assert.equal(maya.includes('Math.max(9991'), true);
  assert.equal(maya.includes('createPortal(node, document.body)'), true);
  assert.equal(maya.includes('createPortal(conciergeNode, document.body)'), true);
});
