import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isMobileOrTabletBrowser,
  isLowSpecHardware,
  isUltraLowMemoryDevice,
  getSafeModeOverride,
  detectSafePerformanceMode,
  applySafeModeDocumentClass,
} from '../src/utils/devicePerformance.js';

function makeEnv({
  ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  platform = 'MacIntel',
  maxTouchPoints = 0,
  deviceMemory = 16,
  hardwareConcurrency = 10,
  mobileHint = false,
  coarsePointer = false,
  hoverNone = false,
  screenWidth = 2560,
  screenHeight = 1440,
  search = '',
  storedValue = null,
} = {}) {
  const classes = new Set();
  const dataset = {};
  return {
    win: {
      location: { search },
      localStorage: {
        getItem: (k) => (k === 'sentaient_safe_mode' ? storedValue : null),
      },
      matchMedia: (query) => ({
        matches:
          (query.includes('pointer: coarse') && coarsePointer) ||
          (query.includes('hover: none') && hoverNone),
      }),
    },
    nav: {
      userAgent: ua,
      platform,
      maxTouchPoints,
      deviceMemory,
      hardwareConcurrency,
      userAgentData: { mobile: mobileHint },
    },
    scr: {
      width: screenWidth,
      height: screenHeight,
    },
    doc: {
      documentElement: {
        dataset,
        classList: {
          toggle: (name, force) => {
            if (force) classes.add(name);
            else classes.delete(name);
          },
          contains: (name) => classes.has(name),
        },
      },
    },
  };
}

test('detects iPhone Safari as mobile/tablet and enables Safe Mode', () => {
  const env = makeEnv({
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    platform: 'iPhone',
    maxTouchPoints: 5,
    deviceMemory: undefined,
    hardwareConcurrency: 6,
    coarsePointer: true,
    hoverNone: true,
    screenWidth: 390,
    screenHeight: 844,
  });
  assert.equal(isMobileOrTabletBrowser(env), true);
  assert.equal(detectSafePerformanceMode(env), true);
});

test('detects iPadOS desktop-mode Safari (MacIntel + touch) and enables Safe Mode', () => {
  const env = makeEnv({
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
    platform: 'MacIntel',
    maxTouchPoints: 5,
    deviceMemory: undefined,
    hardwareConcurrency: 8,
    screenWidth: 1024,
    screenHeight: 1366,
  });
  assert.equal(isMobileOrTabletBrowser(env), true);
  assert.equal(detectSafePerformanceMode(env), true);
});

test('detects Android phone Chrome and enables Safe Mode', () => {
  const env = makeEnv({
    ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    platform: 'Linux armv8l',
    maxTouchPoints: 5,
    deviceMemory: 8,
    hardwareConcurrency: 8,
    mobileHint: true,
    coarsePointer: true,
    screenWidth: 412,
    screenHeight: 915,
  });
  assert.equal(isMobileOrTabletBrowser(env), true);
  assert.equal(detectSafePerformanceMode(env), true);
});

test('detects Android tablet (SM-T) and enables Safe Mode', () => {
  const env = makeEnv({
    ua: 'Mozilla/5.0 (Linux; Android 13; SM-T870) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    platform: 'Linux armv8l',
    maxTouchPoints: 5,
    deviceMemory: 6,
    hardwareConcurrency: 8,
    screenWidth: 800,
    screenHeight: 1280,
  });
  assert.equal(isMobileOrTabletBrowser(env), true);
  assert.equal(detectSafePerformanceMode(env), true);
});

test('detects coarse-pointer / hover-none tablet even with desktop UA', () => {
  const env = makeEnv({
    coarsePointer: true,
    hoverNone: true,
    deviceMemory: undefined,
    hardwareConcurrency: 8,
  });
  assert.equal(isMobileOrTabletBrowser(env), true);
  assert.equal(detectSafePerformanceMode(env), true);
});

test('detects 2017 Intel 4-core iMac in Safari (no deviceMemory API)', () => {
  const env = makeEnv({
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15',
    deviceMemory: undefined,
    hardwareConcurrency: 4,
  });
  assert.equal(isMobileOrTabletBrowser(env), false);
  assert.equal(isLowSpecHardware(env), true);
  assert.equal(detectSafePerformanceMode(env), true);
});

test('detects 8 GB RAM Mac in Chrome', () => {
  const env = makeEnv({
    deviceMemory: 8,
    hardwareConcurrency: 8,
  });
  assert.equal(isMobileOrTabletBrowser(env), false);
  assert.equal(isLowSpecHardware(env), true);
  assert.equal(detectSafePerformanceMode(env), true);
});

test('keeps Safe Mode off on high-spec non-touch desktop Mac', () => {
  const env = makeEnv({
    deviceMemory: 16,
    hardwareConcurrency: 10,
  });
  assert.equal(isMobileOrTabletBrowser(env), false);
  assert.equal(isLowSpecHardware(env), false);
  assert.equal(detectSafePerformanceMode(env), false);
});

test('honors explicit ?safemode=1 and ?safemode=0 URL overrides and applies html class', () => {
  const forcedOn = makeEnv({ deviceMemory: 16, hardwareConcurrency: 10, search: '?safemode=1' });
  assert.equal(applySafeModeDocumentClass(forcedOn), true);
  assert.equal(forcedOn.doc.documentElement.classList.contains('sentaient-safe-mode'), true);
  assert.equal(forcedOn.doc.documentElement.dataset.safeMode, 'true');

  const forcedOff = makeEnv({ deviceMemory: 4, hardwareConcurrency: 2, search: '?safemode=0' });
  assert.equal(applySafeModeDocumentClass(forcedOff), false);
  assert.equal(forcedOff.doc.documentElement.classList.contains('sentaient-safe-mode'), false);
  assert.equal(forcedOff.doc.documentElement.dataset.safeMode, 'false');
});

test('isUltraLowMemoryDevice only triggers on <= 3 GB RAM devices', () => {
  assert.equal(isUltraLowMemoryDevice(makeEnv({ deviceMemory: 2 })), true);
  assert.equal(isUltraLowMemoryDevice(makeEnv({ deviceMemory: 3 })), true);
  assert.equal(isUltraLowMemoryDevice(makeEnv({ deviceMemory: 4 })), false);
  assert.equal(isUltraLowMemoryDevice(makeEnv({ deviceMemory: 8 })), false);
  assert.equal(isUltraLowMemoryDevice(makeEnv({ deviceMemory: undefined })), false);
});

test('getSafeModeOverride returns safe, hd, or auto based on URL or localStorage', () => {
  assert.equal(getSafeModeOverride(makeEnv({ search: '?safemode=1' })), 'safe');
  assert.equal(getSafeModeOverride(makeEnv({ search: '?safemode=0' })), 'hd');
  assert.equal(getSafeModeOverride(makeEnv({ storedValue: '1' })), 'safe');
  assert.equal(getSafeModeOverride(makeEnv({ storedValue: '0' })), 'hd');
  assert.equal(getSafeModeOverride(makeEnv({})), 'auto');
});
