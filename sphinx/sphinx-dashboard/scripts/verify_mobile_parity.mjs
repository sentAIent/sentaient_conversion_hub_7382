#!/usr/bin/env node
// verify_mobile_parity.mjs
// Checks Capacitor iOS/Android configuration, native API origin routing, and store-required static export files.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dashRoot = path.resolve(__dirname, '..');

// 1. capacitor.config.ts
const capCfg = fs.readFileSync(path.join(dashRoot, 'capacitor.config.ts'), 'utf8');
assert.ok(capCfg.includes("appId: 'ai.sentaient.sphinx'"), 'capacitor.config.ts must define appId');
assert.ok(capCfg.includes("webDir: 'out'"), 'capacitor.config.ts must point webDir to out');
assert.ok(capCfg.includes("androidScheme: 'https'"), 'capacitor.config.ts must enforce https androidScheme');
assert.ok(capCfg.includes('cleartext: false'), 'capacitor.config.ts must disable cleartext');

// 2. Android Gradle parity
const gradle = fs.readFileSync(path.join(dashRoot, 'android/app/build.gradle'), 'utf8');
assert.ok(gradle.includes('applicationId "ai.sentaient.sphinx"'), 'Android applicationId mismatch');
const targetSdkMatch = gradle.match(/targetSdkVersion\s+(\d+)/);
assert.ok(targetSdkMatch && Number(targetSdkMatch[1]) >= 35, 'Android targetSdkVersion must be >= 35');
assert.ok(gradle.includes('minifyEnabled true'), 'Android release build must enable minifyEnabled');

// 3. iOS Info.plist parity
const plist = fs.readFileSync(path.join(dashRoot, 'ios/App/App/Info.plist'), 'utf8');
assert.ok(plist.includes('NSLocationWhenInUseUsageDescription'), 'iOS Info.plist missing location usage description');
assert.ok(plist.includes('remote-notification'), 'iOS Info.plist missing remote-notification background mode');
assert.ok(plist.includes('ITSAppUsesNonExemptEncryption'), 'iOS Info.plist missing ITSAppUsesNonExemptEncryption');

// 4. Native API origin safety
const apiCfg = fs.readFileSync(path.join(dashRoot, 'src/lib/apiConfig.ts'), 'utf8');
for (const helper of [
  'getGeocodeApiUrl',
  'getWeatherModApiUrl',
  'getWaterIntelApiUrl',
  'getAnalyticsIngestUrl',
  'getSoilIntelUrl',
  'getAlertProfileUrl',
  'getAlertDispatchUrl',
]) {
  assert.ok(apiCfg.includes(`export function ${helper}`), `apiConfig.ts missing ${helper}`);
}
assert.ok(apiCfg.includes("return 'https://sentaient.com'"), 'apiConfig.ts must route native Capacitor calls to https://sentaient.com');

// 5. Static export & App Store / Play Store legal artifacts
const outDir = path.join(dashRoot, 'out');
if (fs.existsSync(outDir)) {
  const required = [
    ['index.html'],
    ['embed/index.html'],
    ['manifest.json'],
    ['sw.js'],
    ['data/noaa-weather-modification.json'],
    ['privacy/index.html', 'privacy.html'],
    ['terms/index.html', 'terms.html'],
    ['delete-account/index.html', 'delete-account.html'],
  ];
  for (const alts of required) {
    assert.ok(
      alts.some((rel) => fs.existsSync(path.join(outDir, rel))),
      `Missing required mobile export artifact: ${alts.join(' or ')}`
    );
  }
  const swText = fs.readFileSync(path.join(outDir, 'sw.js'), 'utf8');
  assert.ok(swText.includes('sphinx-grid-down-v5'), 'Exported sw.js must be v5');
  assert.ok(swText.includes('noaa-weather-modification.json'), 'Exported sw.js must precache NOAA registry');
}

console.log('MOBILE_PARITY_VERIFIED');
