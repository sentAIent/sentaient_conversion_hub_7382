import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ATTESTATION_DEFS, readAttestationFile, saveAttestationFile } from '../server/storeComplianceDeepChecks.mjs';

const WORKSPACE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const TIER_1_2_APPS = [
  { id: 'interstellar', tier: 1, dir: 'public/interstellar-game', ios: 'public/interstellar-game/ios/App/App/Info.plist', android: 'public/interstellar-game/android', fastlane: 'public/interstellar-game/fastlane', aasa: 'public/interstellar-game/.well-known/apple-app-site-association', assetlinks: 'public/interstellar-game/.well-known/assetlinks.json' },
  { id: 'legaleagle', tier: 1, dir: 'legaleagle', ios: 'legaleagle/ios/App/App/Info.plist', android: 'legaleagle/android', fastlane: 'legaleagle/fastlane', aasa: 'legaleagle/public/.well-known/apple-app-site-association', assetlinks: 'legaleagle/public/.well-known/assetlinks.json' },
  { id: 'sphinx', tier: 1, dir: 'sphinx', ios: 'sphinx/ios/App/App/Info.plist', android: 'sphinx/android', fastlane: 'sphinx/fastlane', aasa: 'sphinx/sphinx-dashboard/public/.well-known/apple-app-site-association', assetlinks: 'sphinx/sphinx-dashboard/public/.well-known/assetlinks.json' },
  { id: 'liquid', tier: 1, dir: 'finance_app', ios: 'finance_app/ios/App/App/Info.plist', android: 'finance_app/android', fastlane: 'finance_app/fastlane', aasa: 'finance_app/public/.well-known/apple-app-site-association', assetlinks: 'finance_app/public/.well-known/assetlinks.json' },
  { id: 'icebreaker', tier: 2, dir: 'icebreaker', ios: 'icebreaker/mobile/ios/Icebreaker/Info.plist', android: 'icebreaker/mobile/android', fastlane: 'icebreaker/mobile/fastlane', aasa: 'icebreaker/b2b-portal/public/.well-known/apple-app-site-association', assetlinks: 'icebreaker/b2b-portal/public/.well-known/assetlinks.json' },
  { id: 'maya', tier: 2, dir: 'maya', ios: 'maya/ios/App/App/Info.plist', android: 'maya/android', fastlane: 'maya/fastlane', aasa: 'maya/public/.well-known/apple-app-site-association', assetlinks: 'maya/public/.well-known/assetlinks.json' },
  { id: 'contango', tier: 2, dir: 'lim_clone', ios: 'lim_clone/ios/App/App/Info.plist', android: 'lim_clone/android', fastlane: 'lim_clone/fastlane', aasa: 'lim_clone/public/.well-known/apple-app-site-association', assetlinks: 'lim_clone/public/.well-known/assetlinks.json' },
  { id: 'mindwave', tier: 2, dir: 'mindwave', ios: 'ios/App/App/Info.plist', android: 'android', fastlane: 'mindwave/fastlane', aasa: 'public/.well-known/apple-app-site-association', assetlinks: 'public/.well-known/assetlinks.json' },
];

const argv = process.argv.slice(2);
if (argv[0] === '--attest') {
  const [, appId, checkKey, status, ...reasonParts] = argv;
  const app = TIER_1_2_APPS.find((a) => a.id === appId);
  const validKeys = new Set(ATTESTATION_DEFS.map((d) => d.key));
  if (!app || !validKeys.has(checkKey) || !['passed', 'na', 'pending'].includes(status)) {
    console.error('Usage: npm --prefix matrix run preflight:tiers12 -- --attest <appId> <checkKey> <passed|na|pending> [reason]');
    console.error(`Valid appIds: ${TIER_1_2_APPS.map((a) => a.id).join(', ')}`);
    console.error(`Valid checkKeys: ${Array.from(validKeys).join(', ')}`);
    process.exit(1);
  }
  const saved = saveAttestationFile(path.join(WORKSPACE_ROOT, app.dir), {
    [checkKey]: { status, reason: reasonParts.join(' ').trim() },
  });
  const count = Object.values(saved.checks || {}).filter((c) => c && (c.status === 'passed' || c.status === 'na')).length;
  console.log(`[ATTESTED] ${app.id}: ${checkKey} = ${status} (${count}/${ATTESTATION_DEFS.length} Tier C complete)`);
  process.exit(0);
}

function tryCmd(bin, args = []) {
  try {
    return execFileSync(bin, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return null;
  }
}

console.log('=== LOCAL MAC BUILD TOOLCHAIN ===');
const xcodeVer = tryCmd('xcodebuild', ['-version']);
const javaVer = tryCmd('java', ['-version']);
const podVer = tryCmd('pod', ['--version']);
const fastlaneVer = tryCmd('fastlane', ['--version']);
const easVer = tryCmd('eas', ['--version']);
const androidSdkExists = fs.existsSync(path.join(os.homedir(), 'Library/Android/sdk'));

console.log(`Xcode CLI:    ${xcodeVer ? xcodeVer.split('\n')[0] : 'NOT ACTIVE (install Xcode.app & run: sudo xcode-select -s /Applications/Xcode.app/Contents/Developer)'}`);
console.log(`JDK (Java):   ${javaVer ? javaVer.split('\n')[0] : 'MISSING (run: brew install openjdk@17)'}`);
console.log(`Android SDK:  ${androidSdkExists ? 'OK (~Library/Android/sdk)' : 'MISSING (install Android Studio SDK)'}`);
console.log(`CocoaPods:    ${podVer ? podVer : 'MISSING (run: brew install cocoapods)'}`);
console.log(`Fastlane:     ${fastlaneVer ? fastlaneVer.split('\n')[0] : 'MISSING (run: brew install fastlane)'}`);
console.log(`EAS CLI:      ${easVer ? easVer : 'MISSING (needed only for Icebreaker cloud builds: npm i -g eas-cli)'}`);

console.log('\n=== TIER 1 & 2 RELEASE PREFLIGHT (8 APPS) ===');
let nativeReadyCount = 0;
for (const app of TIER_1_2_APPS) {
  const gradlePath = path.join(WORKSPACE_ROOT, app.android, 'app/build.gradle');
  const manifestPath = path.join(WORKSPACE_ROOT, app.android, 'app/src/main/AndroidManifest.xml');
  const plistPath = path.join(WORKSPACE_ROOT, app.ios);
  const fastfilePath = path.join(WORKSPACE_ROOT, app.fastlane, 'Fastfile');
  const appfilePath = path.join(WORKSPACE_ROOT, app.fastlane, 'Appfile');
  const aasaPath = path.join(WORKSPACE_ROOT, app.aasa);
  const assetLinksPath = path.join(WORKSPACE_ROOT, app.assetlinks);

  const gradlePropsPath = path.join(WORKSPACE_ROOT, app.android, 'gradle.properties');
  const gradle = fs.existsSync(gradlePath) ? fs.readFileSync(gradlePath, 'utf8') : '';
  const gradleProps = fs.existsSync(gradlePropsPath) ? fs.readFileSync(gradlePropsPath, 'utf8') : '';
  const manifest = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, 'utf8') : '';
  const plist = fs.existsSync(plistPath) ? fs.readFileSync(plistPath, 'utf8') : '';
  const aasa = fs.existsSync(aasaPath) ? fs.readFileSync(aasaPath, 'utf8') : '';
  const assetlinks = fs.existsSync(assetLinksPath) ? fs.readFileSync(assetLinksPath, 'utf8') : '';

  const hasSigning = /signingConfigs/.test(gradle);
  const hasR8 = /minifyEnabled\s+true/.test(gradle) || /android\.enableMinifyInReleaseBuilds\s*=\s*true/.test(gradleProps);
  const billingMatch = gradle.match(/billing(?:-ktx)?:(\d+)\./);
  const billingOk = !billingMatch || Number(billingMatch[1]) >= 8;
  const manifestOk = /allowBackup="false"/.test(manifest) && /usesCleartextTraffic="false"/.test(manifest);
  const attOk = /NSUserTrackingUsageDescription/.test(plist);
  const fastlaneOk = fs.existsSync(fastfilePath) && fs.existsSync(appfilePath);

  const aasaOk = aasa ? !/YOUR_APPLE_TEAM_ID|TEAM_ID|TEAMID|REPLACE_ME/i.test(aasa) : false;
  const linksOk = assetlinks ? !/00:00:00:00:00:00|REPLACE_WITH|PLACEHOLDER/i.test(assetlinks) : false;

  const att = readAttestationFile([path.join(WORKSPACE_ROOT, app.dir)]);
  const attestedCount = Object.values(att?.data?.checks || {}).filter((c) => c && (c.status === 'passed' || c.status === 'na')).length;

  const codeChecksOk = hasSigning && hasR8 && billingOk && manifestOk && attOk && fastlaneOk;
  if (codeChecksOk) nativeReadyCount += 1;

  const flags = [
    `sign=${hasSigning ? 'OK' : 'MISS'}`,
    `r8=${hasR8 ? 'OK' : 'MISS'}`,
    `billing=${billingOk ? 'OK' : 'v<8'}`,
    `sec=${manifestOk ? 'OK' : 'MISS'}`,
    `att=${attOk ? 'OK' : 'MISS'}`,
    `fl=${fastlaneOk ? 'OK' : 'MISS'}`,
    `aasa=${aasaOk ? 'OK' : 'PLACEHOLDER'}`,
    `links=${linksOk ? 'OK' : 'PLACEHOLDER'}`,
    `tierC=${attestedCount}/${ATTESTATION_DEFS.length}`,
  ];
  console.log(`${codeChecksOk ? '✔' : '✖'} [T${app.tier}] ${app.id.padEnd(13)} ${flags.join(' | ')}`);
}

console.log(`\nNative Release Config Ready: ${nativeReadyCount}/${TIER_1_2_APPS.length}`);
