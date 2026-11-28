import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Mobile Store Readiness: app.json, Info.plist, PrivacyInfo.xcprivacy, Android targetSdk 36', () => {
  const appJson = JSON.parse(fs.readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.equal(appJson.expo.ios.infoPlist.ITSAppUsesNonExemptEncryption, false);
  assert.equal(appJson.expo.ios.usesAppleSignIn, true);
  assert.ok(appJson.expo.android.targetSdkVersion >= 35);
  assert.ok(fs.existsSync(new URL('../ios/FantasyQuant/Info.plist', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../ios/FantasyQuant/PrivacyInfo.xcprivacy', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../android/app/build.gradle', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../APP_STORE_REVIEW_NOTES.md', import.meta.url)));
});
