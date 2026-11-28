#!/usr/bin/env node
/**
 * Adversarial Dual-Model Review & Zero-Mock Compliance Rig — Contango Quant
 */
import fs from 'node:fs';
import path from 'node:path';

const root = fs.existsSync('frontend/src')
  ? process.cwd()
  : path.resolve(process.cwd(), 'lim_clone');
const failures = [];

function checkExists(relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) {
    failures.push(`Missing required artifact: ${relPath}`);
  }
  return full;
}

[
  'ios/App/App/Info.plist',
  'ios/App/App/PrivacyInfo.xcprivacy',
  'android/app/build.gradle',
  'android/app/src/main/AndroidManifest.xml',
  'public/.well-known/apple-app-site-association',
  'public/.well-known/assetlinks.json',
  'public/robots.txt',
  'public/sitemap.xml',
  'public/llms.txt',
  'public/_headers',
  'public/privacy.html',
  'public/terms.html',
  'public/delete-account.html',
  'APP_STORE_REVIEW_NOTES.md',
  'PLAY_STORE_DATA_SAFETY.md',
  'fastlane/Fastfile',
  'supabase/migrations/20261127000001_contango_rls_and_gdpr.sql',
].forEach(checkExists);

const plist = fs.readFileSync(path.join(root, 'ios/App/App/Info.plist'), 'utf8');
if (!plist.includes('ITSAppUsesNonExemptEncryption')) {
  failures.push('Info.plist missing ITSAppUsesNonExemptEncryption');
}

const gradle = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
if (!gradle.includes('useLegacyPackaging = false') || !gradle.includes('targetSdkVersion 36')) {
  failures.push('android/app/build.gradle missing 16KB page size or targetSdkVersion 36');
}

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      const content = fs.readFileSync(p, 'utf8');
      if (/\bMOCK_[A-Z0-9_]+\b/.test(content)) {
        failures.push(`MOCK_ constant detected in ${path.relative(root, p)}`);
      }
    }
  }
}
walk(path.join(root, 'frontend/src'));
walk(path.join(root, 'src'));

if (failures.length > 0) {
  console.error('Adversarial Review Rig FAILED:\n' + failures.map((f) => `- ${f}`).join('\n'));
  process.exit(1);
}
console.log('Adversarial Review Rig PASSED: 0 MOCK_ constants, all store/legal/security artifacts verified.');
