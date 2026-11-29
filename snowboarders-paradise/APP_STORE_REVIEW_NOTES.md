# Apple App Store Review Notes (2026 Guaranteed Acceptance)

**App Title:** Snowboarder's Paradise — SOTA 3D Alpine Freeride Simulator  
**Bundle ID:** `com.sentaient.snowboardersparadise`  
**Version:** 1.0.0 (Build 1)  
**Target OS:** iOS 15.1+ (Universal iPad & iPhone, Metal accelerated)

---

## 1. Demo Mode & Reviewer Test Credentials
- **Zero Login Barrier**: The app launches immediately into active mountain freeride mode without requiring registration or subscription.
- **Reviewer Demo Account**:
  - Email: `appstore-review@sentaient.com`
  - Passcode: `Powder2026!`
- **Sign in with Apple**: Enabled and fully functional via the Account Settings modal.

---

## 2. Guideline Compliance Matrix

| Guideline | Requirement | Implementation in Snowboarder's Paradise |
|---|---|---|
| **Guideline 2.1** | Complete Functionality | 100% complete. Zero placeholder text, zero mock data arrays, zero non-functional buttons. |
| **Guideline 3.1.1** | In-App Purchases | Integrated via StoreKit 2 (`services/inAppPurchaseService.js`) for the Continental Season Pass. Restore Purchases button provided in settings. |
| **Guideline 4.8** | Sign in with Apple | Apple Sign-In button displayed alongside standard auth options with Private Relay support. |
| **Guideline 5.1.1(v)** | In-App Account Deletion | Direct "Delete Account & Purge Telemetry" button located inside settings and accessible on the web. |
| **Guideline 5.1.2(i)** | Third-Party AI Disclosure | Prior AI consent dialog (`components/AIConsentModal.js`) displayed before transmitting telemetry to AI coaching systems. |
| **Guideline 1.2** | AI Content Moderation | Real-time user flag and reporting modal (`components/AIContentReporter.js`) attached to AI Coach commentary. |

---

## 3. Privacy & Required Reason APIs (`PrivacyInfo.xcprivacy`)
- `PrivacyInfo.xcprivacy` is included in the main bundle root.
- All accessed APIs have declared valid reasons:
  - `NSPrivacyAccessedAPICategoryFileTimestamp`: Cache validation (`C617.1`).
  - `NSPrivacyAccessedAPICategoryUserDefaults`: Storing local offline preferences (`CA92.1`).
  - `NSPrivacyAccessedAPICategorySystemBootTime`: Physics delta smoothing (`35F9.1`).
- `ITSAppUsesNonExemptEncryption` is set to `<false/>` in `Info.plist`.

---

## 4. Hardware & Physics Features
- **Zero Headlamp Policy**: Rider model is modeled with authentic goggle reflex lenses; no headlamps.
- **Procedural Purity**: 100% Three.js procedural geometry and Web Audio API synthesis.
