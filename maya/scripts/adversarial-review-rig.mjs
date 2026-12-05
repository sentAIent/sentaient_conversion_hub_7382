#!/usr/bin/env node
/**
 * Adversarial Dual-Check & Zero-Mock Compliance Rig
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd(), fs.existsSync('src') ? '.' : 'maya');
const failures = [];

function checkExists(relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) {
    failures.push(`Missing required artifact: ${relPath}`);
  }
  return full;
}

checkExists('ios/App/App/Info.plist');
checkExists('ios/App/App/PrivacyInfo.xcprivacy');
checkExists('android/app/build.gradle');
checkExists('public/.well-known/apple-app-site-association');
checkExists('public/.well-known/assetlinks.json');
checkExists('public/robots.txt');
checkExists('public/llms.txt');
checkExists('public/_headers');
checkExists('public/privacy.html');
checkExists('public/terms.html');
checkExists('public/delete-account.html');
checkExists('APP_STORE_REVIEW_NOTES.md');
checkExists('PLAY_STORE_DATA_SAFETY.md');
checkExists('supabase/migrations/20261126_rls_and_gdpr.sql');

const plist = fs.readFileSync(path.join(root, 'ios/App/App/Info.plist'), 'utf8');
if (!plist.includes('ITSAppUsesNonExemptEncryption')) {
  failures.push('Info.plist missing ITSAppUsesNonExemptEncryption');
}

const gradle = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
if (!gradle.includes('useLegacyPackaging = false')) {
  failures.push('android/app/build.gradle missing 16KB page size jniLibs useLegacyPackaging = false');
}

// Zero-Mock check in src/
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(entry.name)) {
      const content = fs.readFileSync(p, 'utf8');
      if (/\bMOCK_[A-Z0-9_]+\b/.test(content)) {
        failures.push(`MOCK_ constant detected in ${path.relative(root, p)}`);
      }
    }
  }
}
walk(path.join(root, 'src'));

if (failures.length > 0) {
  console.error('Adversarial Review Rig FAILED:\n' + failures.map((f) => `- ${f}`).join('\n'));
  process.exit(1);
}
console.log('Adversarial Review Rig PASSED: 0 MOCK_ constants, all store/legal/security artifacts verified.');
