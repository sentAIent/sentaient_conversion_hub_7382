import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  MAYA_VIEW_MODES,
  computeMayaLayoutMetrics,
  sanitizeMayaViewMode,
} from '../src/hooks/useAdaptiveMayaLayout.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('sanitizeMayaViewMode allows mini, standard, and expanded and falls back safely', () => {
  assert.deepEqual(MAYA_VIEW_MODES, ['mini', 'standard', 'expanded']);
  assert.equal(sanitizeMayaViewMode('mini'), 'mini');
  assert.equal(sanitizeMayaViewMode('STANDARD'), 'standard');
  assert.equal(sanitizeMayaViewMode('expanded'), 'expanded');
  assert.equal(sanitizeMayaViewMode('bogus'), 'standard');
  assert.equal(sanitizeMayaViewMode(null, 'mini'), 'mini');
});

test('computeMayaLayoutMetrics sizes mini view to match MindWave and Sphinx on desktop and clamps on mobile', () => {
  const desktop = computeMayaLayoutMetrics({ width: 1440, height: 900, viewMode: 'mini' });
  assert.equal(desktop.viewMode, 'mini');
  assert.equal(desktop.isMini, true);
  assert.equal(desktop.useSplitLayout, false);
  assert.equal(desktop.modalWidth, 410);
  assert.equal(desktop.modalHeight, 595);
  assert.equal(desktop.stageWidth, 410);
  assert.ok(desktop.stageHeight >= 145 && desktop.stageHeight <= 210);
  assert.equal(desktop.compactHeader, true);
  assert.equal(desktop.compactComposer, true);
  assert.equal(desktop.singleColDrawer, true);

  const mobile = computeMayaLayoutMetrics({ width: 375, height: 667, viewMode: 'mini' });
  assert.equal(mobile.isMini, true);
  assert.equal(mobile.useSplitLayout, false);
  assert.ok(mobile.modalWidth <= 351);
  assert.ok(mobile.modalHeight <= 595);

  const withPanel = computeMayaLayoutMetrics({
    width: 1440,
    height: 900,
    viewMode: 'mini',
    hasActivePanel: true,
  });
  assert.ok(withPanel.stageHeight >= 110 && withPanel.stageHeight <= 155);
});

test('computeMayaLayoutMetrics preserves standard split layout, expanded view, and legacy boolean fallback', () => {
  const standard = computeMayaLayoutMetrics({ width: 1440, height: 900, viewMode: 'standard' });
  assert.equal(standard.viewMode, 'standard');
  assert.equal(standard.isMini, false);
  assert.equal(standard.useSplitLayout, true);
  assert.ok(standard.modalWidth >= 660 && standard.modalWidth <= 860);

  const expanded = computeMayaLayoutMetrics({ width: 1440, height: 900, viewMode: 'expanded' });
  assert.equal(expanded.viewMode, 'expanded');
  assert.equal(expanded.isMini, false);
  assert.equal(expanded.useSplitLayout, true);
  assert.ok(expanded.modalWidth > standard.modalWidth);

  const legacyExpanded = computeMayaLayoutMetrics({ width: 1440, height: 900, expanded: true });
  assert.equal(legacyExpanded.viewMode, 'expanded');
  assert.equal(legacyExpanded.modalWidth, expanded.modalWidth);
});

test('AskMayaConcierge, demo3d, and GlobalPageTint wire up the always-available mini view cleanly', () => {
  const mayaSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ecosystem/AskMayaConcierge.jsx'),
    'utf8'
  );
  const demoSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/demo3d/index.jsx'),
    'utf8'
  );
  const tintSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ui/GlobalPageTint.jsx'),
    'utf8'
  );

  for (const id of [
    'maya-view-mode-switcher',
    'maya-view-mini-btn',
    'maya-view-standard-btn',
    'maya-view-expanded-btn',
    'maya-mini-window',
    'ask-maya-window',
  ]) {
    assert.equal(mayaSrc.includes(id), true, `AskMayaConcierge should contain ${id}`);
  }

  assert.equal(demoSrc.includes("setMayaViewMode('mini')"), true);
  assert.equal(demoSrc.includes('viewMode={mayaViewMode}'), true);
  assert.equal(demoSrc.includes('onViewModeChange={setMayaViewMode}'), true);

  assert.equal(tintSrc.includes('ask-maya-window'), true);
  assert.equal(tintSrc.includes('maya-mini-window'), true);
});

test('single active WebGL context and Safe Mode GPU guards are enforced', () => {
  const mayaSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ecosystem/AskMayaConcierge.jsx'),
    'utf8'
  );
  const stageSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ecosystem/MayaAvatarStage.jsx'),
    'utf8'
  );
  const sceneSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/demo3d/components/Scene3D.jsx'),
    'utf8'
  );

  assert.equal(mayaSrc.includes('mini3dOptIn'), true);
  assert.equal(mayaSrc.includes('isStagePausedForGpu'), true);

  assert.equal(sceneSrc.includes('!safeMode && !ultraLowMem && !webglContextLost'), true);
  assert.equal(sceneSrc.includes('ev?.detail?.open || ev?.detail?.expanded'), true);
  assert.equal(sceneSrc.includes('webglcontextlost'), true);

  assert.equal(stageSrc.includes('isSafePerformanceMode'), true);
  assert.equal(stageSrc.includes('safeMode ? [1, 1.25] : [1, 1.5]'), true);
});

test('tablet Chrome full-viewport CanvasViewportGuard and root sizing are enforced', () => {
  const sceneSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/demo3d/components/Scene3D.jsx'),
    'utf8'
  );
  const cssSrc = fs.readFileSync(
    path.join(ROOT, 'src/styles/index.css'),
    'utf8'
  );

  assert.equal(sceneSrc.includes('CanvasViewportGuard'), true);
  assert.equal(sceneSrc.includes("position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block'"), true);
  assert.equal(cssSrc.includes('html, body, #root'), true);
  assert.equal(cssSrc.includes('width: 100%;'), true);
});
