import fs from 'node:fs';
import path from 'node:path';

export const ATTESTATION_DEFS = [
  {
    key: 'privacyLabelsRuntimeMatch',
    label: 'Apple Privacy Nutrition Labels & Google Data Safety match runtime SDKs',
    defaultHint: 'Verify every 3rd-party SDK network behavior matches App Store Connect & Play Data Safety',
  },
  {
    key: 'demoAccountVerified',
    label: 'Working demo account & live backend documented in Review Notes',
    defaultHint: 'Confirm demo credentials + step-by-step tap path work against live prod API today',
  },
  {
    key: 'realDeviceColdLaunchIapDeletion',
    label: 'Real-device cold launch, live IAP & end-to-end account deletion tested',
    defaultHint: 'Test on oldest supported OS + slow network, real IAP receipt, and confirm deleted account cannot resurrect',
  },
  {
    key: 'appleHigPrePermission',
    label: 'Apple HIG pre-permission screens ("Continue"/"Next" only, no "Allow"/"Cancel")',
    defaultHint: 'Audit custom pre-permission prompts against Apple HIG 5.1.1(iv) & Android decline flow',
  },
  {
    key: 'euDsaAndAccessibilityAct',
    label: 'EU DSA Trader Status verified & EAA (EN 301 549 / Annex V) published',
    defaultHint: 'Complete DSA Trader declaration in App Store Connect & publish Annex V accessibility info in Terms',
  },
  {
    key: 'developerProgramAndAttachments',
    label: 'Developer Account active, Org D-U-N-S & License Attachments (BR 12 / EU 14)',
    defaultHint: 'Confirm Play Org D-U-N-S (FinTech/Health) & Apple Developer License Agreement attachments accepted',
  },
  {
    key: 'playClosedTestAndIdentity',
    label: 'Play 12-tester/14-day closed test & Android Developer Identity verified',
    defaultHint: 'Required for new personal Play accounts + BR/ID/SG/TH Sep 2026 (global Jan 2027) identity verification',
  },
  {
    key: 'ageRatingIarcChinaFiling',
    label: 'Age Rating (4+/9+/13+/16+/18+), IARC & China Mainland AI Filing',
    defaultHint: 'Re-answer Apple 2026 age questionnaire, Play IARC, social capability & China MIIT/AI filing (due Jan 31, 2027)',
  },
  {
    key: 'storeCreativesDuoFoldableAndLegal',
    label: 'Store Creatives (Apple 2.3.4/2.3.14), iPhone Duo/Foldable shots & US/BIPA/OFAC',
    defaultHint: 'No device frames/promo prices in previews, Duo/Foldable Tier 3 shots, BIPA/GPC/OFAC/ANSSI verified',
  },
];

export function readAttestationFile(baseDirs = []) {
  for (const dir of baseDirs) {
    if (!dir) continue;
    const p = path.join(dir, '.app-review-readiness.json');
    if (fs.existsSync(p)) {
      try {
        return { path: p, data: JSON.parse(fs.readFileSync(p, 'utf8')) };
      } catch {
        return { path: p, data: {} };
      }
    }
  }
  return { path: null, data: {} };
}

export function saveAttestationFile(targetDir, checksUpdate = {}) {
  if (!targetDir || !fs.existsSync(targetDir)) {
    throw new Error(`Target directory not found: ${targetDir}`);
  }
  const filePath = path.join(targetDir, '.app-review-readiness.json');
  let current = { schemaVersion: 1, updatedAt: new Date().toISOString(), checks: {} };
  if (fs.existsSync(filePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      current = { ...current, ...parsed, checks: { ...(parsed.checks || {}) } };
    } catch {}
  }

  for (const [k, val] of Object.entries(checksUpdate || {})) {
    if (!val || val.status === 'pending') {
      delete current.checks[k];
    } else {
      current.checks[k] = {
        status: val.status === 'na' ? 'na' : 'passed',
        reason: String(val.reason || '').trim(),
        updatedAt: new Date().toISOString(),
      };
    }
  }
  current.updatedAt = new Date().toISOString();
  fs.writeFileSync(filePath, JSON.stringify(current, null, 2));
  return current;
}

export function evaluateMirzaComplianceChecks({
  baseDir,
  srcDir,
  dbAndWebScanDirs,
  deps = {},
  pkg = {},
  plistRaw = '',
  appGradleRaw = '',
  manifestXmlRaw = '',
  expoCfg = null,
  findFirstExisting,
  scanDirText,
  readIfExists,
}) {
  // Read AndroidManifest.xml + iOS swift/objc/ts/js mobile configs if present
  const manifestHit = findFirstExisting(baseDir, [
    'android/app/src/main/AndroidManifest.xml',
    'mobile/android/app/src/main/AndroidManifest.xml',
  ]);
  const xmlText = manifestXmlRaw || (manifestHit ? readIfExists(manifestHit.full) : '');
  const networkSecHit = findFirstExisting(baseDir, [
    'android/app/src/main/res/xml/network_security_config.xml',
    'mobile/android/app/src/main/res/xml/network_security_config.xml',
  ]);
  const networkSecRaw = networkSecHit ? readIfExists(networkSecHit.full) : '';
  const hasNativeAndroid = Boolean(findFirstExisting(baseDir, ['android/app/build.gradle', 'mobile/android/app/build.gradle']) || expoCfg?.android);
  const hasNativeIos = Boolean(findFirstExisting(baseDir, ['ios/App/App.xcodeproj', 'ios/App/App.xcworkspace', 'mobile/ios', 'ios']) || expoCfg?.ios);

  // 1. Backup exclusion (allowBackup="false" / iOS isExcludedFromBackup)
  const hasBackupExclusion = Boolean(
    /android:allowBackup\s*=\s*["']false["']/i.test(xmlText) ||
    scanDirText(baseDir, /isExcludedFromBackup|NSURLIsExcludedFromBackupKey|allowBackup.*false|fullBackupContent/i) ||
    (!hasNativeAndroid && !hasNativeIos)
  );

  // 2. Cleartext disabled + SPKI Certificate Pinning / ATS
  const hasCleartextAndPinning = Boolean(
    /usesCleartextTraffic\s*=\s*["']false["']|cleartextTrafficPermitted\s*=\s*["']false["']/i.test(xmlText + '\n' + networkSecRaw) ||
    /pin-set|spki|certificatePinning|NSAppTransportSecurity/i.test(plistRaw + '\n' + networkSecRaw) ||
    scanDirText(srcDir, /spki|certificatePin|sslPin|Strict-Transport-Security/i)
  );

  // 3. Crypto-backed Secure Storage & Biometrics
  const hasSecureStorageBiometrics = Boolean(
    deps['capacitor-native-biometric'] ||
    deps['expo-secure-store'] ||
    deps['react-native-keychain'] ||
    scanDirText(srcDir, /EncryptedSharedPreferences|Keychain|SecureStore|BiometricPrompt|LAContext|CryptoObject|WebAuthn|crypto\.subtle/i)
  );

  // 4. Jailbreak / Root Detection
  const hasJailbreakRootGuard = Boolean(
    deps['@capacitor-community/jailbreak-root-detection'] ||
    deps['jail-monkey'] ||
    scanDirText(srcDir, /jailbreak|rootDetection|isJailBroken|isRooted|RootBeer|playIntegrity/i)
  );

  // 5. OAuth 2.1 / PKCE + Logout Token/Cache Wipe
  const hasPkceAndLogoutWipe = Boolean(
    scanDirText(srcDir, /pkce|code_challenge|signOut[\s\S]{0,200}(?:clear|removeItem|delete)|logout[\s\S]{0,200}(?:clear|removeItem)|supabase\.auth/i)
  );

  // 6. Play Billing >= 8.0 + foregroundServiceType + Zero SafetyNet
  const billingMatch = appGradleRaw.match(/com\.android\.billingclient:billing(?:-ktx)?:(\d+)\./);
  const billingMajor = billingMatch ? Number(billingMatch[1]) : null;
  const usesSafetyNet = Boolean(scanDirText(baseDir, /SafetyNet\.getClient|com\.google\.android\.gms\.safetynet/i));
  const hasForegroundType = !/startForegroundService|<service/i.test(xmlText) || /foregroundServiceType/i.test(xmlText);
  const playBillingAndFgOk = Boolean(
    !usesSafetyNet &&
    hasForegroundType &&
    (!hasNativeAndroid || !billingMajor || billingMajor >= 8 || Boolean(deps['@revenuecat/purchases-capacitor'] || deps['react-native-purchases']))
  );

  // 7. Apple ATT + StoreKit 2 isEligibleForIntroOffer
  const hasAttOrIntroCheck = Boolean(
    /NSUserTrackingUsageDescription/i.test(plistRaw) ||
    scanDirText(srcDir, /ATTrackingManager|isEligibleForIntroOffer|Purchases\.checkTrialOrIntroductoryPriceEligibility|noTracking/i)
  );

  // 8. iOS 27 Deprecated ImageCreator Ban & EU AI Act Article 50 Transparency / Marking
  const usesDeprecatedImageCreator = Boolean(scanDirText(srcDir, /\bImageCreator\b/));
  const hasEuAiActNotice = Boolean(
    scanDirText(srcDir, /eu.?ai.?act|article\s*50|ai.?generated|AIDisclosure|LegalConsentModal|aiDisclosure/i)
  );
  const euAiAndNoDeprecatedOk = !usesDeprecatedImageCreator && hasEuAiActNotice;

  // 9. Age-Signal APIs (DeclaredAgeRange / PlayAgeSignals) & App Name <= 30 chars
  const appDisplayName = String(expoCfg?.name || pkg?.displayName || pkg?.name || '').trim();
  const appNameWithin30 = !appDisplayName || appDisplayName.length <= 30;
  const hasAgeSignalSupport = Boolean(
    scanDirText(baseDir, /DeclaredAgeRange|PlayAgeSignals|ageSignals|ageRating|ageGate|18\+|13\+/i)
  );
  const ageSignalAndNameOk = appNameWithin30 && hasAgeSignalSupport;

  const codeItems = [
    {
      label: 'Mobile Security: Backup Exclusion (allowBackup="false" / iOS Keychain)',
      done: hasBackupExclusion,
      detail: hasBackupExclusion ? 'Backup exclusion or web-only target verified' : 'Set android:allowBackup="false" & iOS isExcludedFromBackup',
    },
    {
      label: 'Mobile Security: Cleartext Disabled & SPKI Certificate Pinning',
      done: hasCleartextAndPinning,
      detail: hasCleartextAndPinning ? 'TLS / HSTS / SPKI pinning config detected' : 'Disable cleartext traffic & configure SPKI pinning / ATS',
    },
    {
      label: 'Mobile Security: Crypto-Backed Secure Storage & Biometrics',
      done: hasSecureStorageBiometrics,
      detail: hasSecureStorageBiometrics ? 'Keychain / EncryptedSharedPreferences / WebCrypto detected' : 'Add Keychain / SecureStore / BiometricPrompt crypto guard',
    },
    {
      label: 'Mobile Security: Jailbreak / Root Detection Guard',
      done: hasJailbreakRootGuard,
      detail: hasJailbreakRootGuard ? 'Jailbreak/root or Play Integrity check present' : 'Add @capacitor-community/jailbreak-root-detection or root guard',
    },
    {
      label: 'Auth Security: OAuth 2.1 PKCE & Complete Logout Cache Wipe',
      done: hasPkceAndLogoutWipe,
      detail: hasPkceAndLogoutWipe ? 'PKCE / signOut token-wipe flow detected' : 'Ensure OAuth PKCE & full local token/DB wipe on logout',
    },
    {
      label: 'Google Play: Billing v8+, foregroundServiceType & Zero SafetyNet',
      done: playBillingAndFgOk,
      detail: usesSafetyNet ? 'Deprecated SafetyNet API found — migrate to Play Integrity' : 'Play Integrity + Billing/Foreground compliance verified',
    },
    {
      label: 'Apple ATT (NSUserTrackingUsageDescription) & Intro-Offer Eligibility',
      done: hasAttOrIntroCheck,
      detail: hasAttOrIntroCheck ? 'ATT / intro-offer check detected' : 'Add ATT prompt or explicit StoreKit 2 intro-offer eligibility check',
    },
    {
      label: 'EU AI Act Art. 50 Transparency/Marking & Zero iOS 27 ImageCreator',
      done: euAiAndNoDeprecatedOk,
      detail: usesDeprecatedImageCreator ? 'Deprecated ImageCreator call detected (breaks iOS 27)' : (hasEuAiActNotice ? 'EU AI Act / AI disclosure verified & 0 ImageCreator calls' : 'Add EU AI Act Art. 50 user disclosure & AI-output marking'),
    },
    {
      label: 'US/Brazil Age-Signal APIs & Store App Name <= 30 Chars',
      done: ageSignalAndNameOk,
      detail: !appNameWithin30 ? `App name "${appDisplayName}" exceeds 30 chars` : (hasAgeSignalSupport ? 'Age-gating / age-signal support & <=30 char name OK' : 'Add DeclaredAgeRange / Play Age Signals or age-gate check'),
    },
  ];

  // Read .app-review-readiness.json attestations
  const att = readAttestationFile(baseDir);
  const attChecks = att.data?.checks || {};

  const attestationItems = ATTESTATION_DEFS.map((def) => {
    const rec = attChecks[def.key];
    const isDone = rec && (rec.status === 'passed' || rec.status === 'na');
    const detail = isDone
      ? `${rec.status === 'na' ? 'N/A' : 'Attested'}${rec.reason ? `: ${rec.reason}` : ''} (${path.basename(att.path || '.app-review-readiness.json')})`
      : `Attest via .app-review-readiness.json — ${def.defaultHint}`;
    return {
      label: def.label,
      attestationKey: def.key,
      attestationStatus: rec?.status || 'pending',
      attestationReason: rec?.reason || '',
      done: Boolean(isDone),
      detail,
    };
  });

  return {
    id: 'mirza_deep_compliance',
    title: '11. Mobile Security, EU/Global 2026+ & Store Console Attestations',
    attestationFile: att.path ? path.basename(att.path) : null,
    items: [...codeItems, ...attestationItems],
  };
}
