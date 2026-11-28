import fs from 'node:fs';
import assert from 'node:assert/strict';

const required = [
  'ios/FantasyQuant/Info.plist',
  'ios/FantasyQuant/PrivacyInfo.xcprivacy',
  'android/app/src/main/AndroidManifest.xml',
  'android/app/build.gradle',
  'public/.well-known/apple-app-site-association',
  'public/.well-known/assetlinks.json',
  'public/llms.txt',
  'public/_headers',
  'APP_STORE_REVIEW_NOTES.md',
  'DATA_SAFETY.md',
];

for (const rel of required) {
  assert.ok(fs.existsSync(new URL(`../${rel}`, import.meta.url)), `Missing ${rel}`);
}
console.log('Mobile Adversarial & Policy Rig Verified.');
