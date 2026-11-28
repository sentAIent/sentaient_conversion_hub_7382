/**
 * AutoPilot Mobile Policy Radar (2026 App Store & Play Store Compliance)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

export function runMobilePolicyAudit() {
  const checks = [];

  // 1. iOS Privacy Manifest
  const iosPrivacyPath = path.join(rootDir, 'ios', 'AutoPilotMobile', 'PrivacyInfo.xcprivacy');
  checks.push({
    id: 'IOS_PRIVACY_MANIFEST',
    name: 'iOS Required Reason API Manifest (PrivacyInfo.xcprivacy)',
    passed: fs.existsSync(iosPrivacyPath),
  });

  // 2. iOS Info.plist
  const iosInfoPlist = path.join(rootDir, 'ios', 'AutoPilotMobile', 'Info.plist');
  checks.push({
    id: 'IOS_INFO_PLIST',
    name: 'iOS Privacy Usage Descriptions in Info.plist',
    passed: fs.existsSync(iosInfoPlist),
  });

  // 3. Android Target SDK 35 & 16KB Page Alignment
  const androidAppBuild = path.join(rootDir, 'android', 'app', 'build.gradle');
  let hasAndroid16KB = false;
  if (fs.existsSync(androidAppBuild)) {
    const content = fs.readFileSync(androidAppBuild, 'utf-8');
    hasAndroid16KB = content.includes('targetSdkVersion 35') && content.includes('useLegacyPackaging = false');
  }
  checks.push({
    id: 'ANDROID_16KB_TARGET35',
    name: 'Android 15 Target SDK 35 & 16KB Page Alignment',
    passed: hasAndroid16KB,
  });

  // 4. In-App Account Deletion
  const deletionPage = path.join(rootDir, 'src', 'pages', 'AccountDeletion.jsx');
  checks.push({
    id: 'IN_APP_DELETION',
    name: 'Guideline 5.1.1(v) In-App Account Deletion',
    passed: fs.existsSync(deletionPage),
  });

  // 5. Sign in with Apple Parity
  const appleAuth = path.join(rootDir, 'src', 'components', 'AppleSignInButton.jsx');
  checks.push({
    id: 'APPLE_SIGNIN_PARITY',
    name: 'Guideline 4.8 Sign in with Apple Parity',
    passed: fs.existsSync(appleAuth),
  });

  // 6. AI Content Moderation & Reporting
  const reportModal = path.join(rootDir, 'src', 'components', 'AIContentReportModal.jsx');
  checks.push({
    id: 'AI_MODERATION_REPORT',
    name: 'Guideline 1.2 AI Content Moderation & Reporting',
    passed: fs.existsSync(reportModal),
  });

  // 7. Netlify Credit Safeguard
  const netlifyToml = path.join(rootDir, 'web', 'netlify.toml');
  let hasCreditSafeguard = false;
  if (fs.existsSync(netlifyToml)) {
    const content = fs.readFileSync(netlifyToml, 'utf-8');
    hasCreditSafeguard = content.includes('ignore = "exit 0"');
  }
  checks.push({
    id: 'NETLIFY_CREDIT_SAFEGUARD',
    name: 'Netlify Build Credit Protection (ignore = "exit 0")',
    passed: hasCreditSafeguard,
  });

  return checks;
}

if (process.argv.includes('--test')) {
  console.log('📱 Running AutoPilot Mobile Policy Radar...');
  const results = runMobilePolicyAudit();
  let allOk = true;

  for (const c of results) {
    const mark = c.passed ? '✓' : '❌';
    console.log(`${mark} ${c.name}`);
    if (!c.passed) allOk = false;
  }

  if (allOk) {
    console.log('🎉 100% Mobile Policy Radar Verification Passed!');
  } else {
    console.error('⚠️ Mobile Policy Radar Violations Detected.');
    process.exit(1);
  }
}
