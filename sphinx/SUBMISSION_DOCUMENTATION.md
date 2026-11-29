# SPHINX Tactical OS — Production Submission & Compliance Dossier (2026)

## 1. Distribution Metadata
- **Application Name:** SPHINX Tactical OS
- **Package / Bundle ID:** `ai.sentaient.sphinx`
- **Release Version:** 1.0.0 (Build 1)
- **Primary Category:** Navigation / Geospatial OSINT
- **Secondary Category:** Utilities & First Responder Preparedness
- **Age Rating:** 12+ (Infrequent/Mild Tactical Hazard Simulation, Realistic Simulation Themes)

---

## 2. Apple App Store 2026 Guaranteed Acceptance Dossier

| Guideline | Requirement | SPHINX Implementation Evidence |
|---|---|---|
| **1.2** | User-generated content / AI moderation | `AIContentReportModal.tsx` + Terms of Service EULA prohibition |
| **2.1** | Complete app info & demo notes | `APP_STORE_REVIEW_NOTES.md` with verified coordinates (Mt Baldy, Tahoe) |
| **3.1.1** | StoreKit 2 In-App Purchases | `storeKitService.ts` + `TierUpgradeModal.tsx` Restore Purchases flow |
| **4.8** | Sign in with Apple parity | Sign in with Apple button implemented in `TierUpgradeModal.tsx` |
| **5.1.1(v)**| In-App Account Deletion | `AccountDeletionModal.tsx` + `SettingsPanel.tsx` Danger Zone |
| **5.1.2(i)**| Third-party AI data disclosure | `AIConsentModal.tsx` explicit prior opt-in before LLM queries |
| **Export** | Encryption Self-Certification | `ITSAppUsesNonExemptEncryption = false` in `Info.plist` |
| **Privacy** | Required Reason API Manifest | `PrivacyInfo.xcprivacy` declaring `CA92.1`, `C617.1`, `35F9.1`, `E174.1` |

---

## 3. Google Play Console 2026 Mandates Dossier

| Mandate | Requirement | SPHINX Implementation Evidence |
|---|---|---|
| **Target SDK 36** | Android 16 (API 36) | `build.gradle` `targetSdkVersion 36` + `compileSdk 36` |
| **16 KB Pages** | ELF 16KB Page Size Alignment | `packagingOptions.jniLibs.useLegacyPackaging = false` |
| **Data Safety** | Account Deletion URL | Public URL: `https://sentaient.com/delete-account` (`delete-account.html`) |
| **App Links** | Verified AssetLinks | `public/.well-known/assetlinks.json` SHA-256 fingerprint match |
| **Play Integrity**| Anti-Abuse Token Verification | `playIntegrityService.ts` runtime attestation |
| **14-Day Test** | 12 Opted-in Testers Protocol | Documented in `PLAY_STORE_TESTING_PROTOCOL.md` |
| **Optimization**| R8 ProGuard Minification | Configured in `app/proguard-rules.pro` |

---

## 4. Subprocessors List
1. **Supabase Inc.** (Delaware, USA): Database & Auth hosting. SOC 2 Type II certified.
2. **Google Cloud / Anthropic PBC** (USA): Ephemeral AI prompt inference (zero data training).
3. **Apple Inc. / Google LLC** (USA): Platform app distribution & in-app billing.
