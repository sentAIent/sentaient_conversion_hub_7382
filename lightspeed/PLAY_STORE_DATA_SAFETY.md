# Google Play Data Safety Declaration — LightSpeed Sentinel

**Application Name**: LightSpeed Sentinel: Autonomous Cloud Runtime & Security Mesh  
**Package Name**: `com.sentaient.lightspeed`  
**Last Updated**: November 2026  

---

## 1. Overview of Data Practices

| Category | Declaration |
| :--- | :--- |
| **Data Collection** | LightSpeed collects minimal user data strictly necessary for security authentication and enterprise incident monitoring. |
| **Data Sharing** | **NO DATA IS SHARED WITH THIRD PARTIES**. Strictly zero data is shared with data brokers, ad networks, or external AI providers. |
| **Data Security** | Encryption in transit is enforced across all connections using TLS 1.3. Stored cryptographic evidence is sealed using SHA-256 Merkle proofs. |
| **Account Deletion** | Users can request complete in-app account deletion via **Settings ➔ Account Privacy & Legal Rights** or via the public web URL: `https://lightspeed.sentaient.com/account-deletion`. |

---

## 2. Google Play Data Safety Questionnaire Mapping

### Section: Personal Info
- **Email Address**:
  - *Collected?* Yes (for authentication and critical incident paging).
  - *Shared?* No.
  - *Ephemeral?* No.
  - *Required or Optional?* Required for account access.
  - *Purpose:* App functionality, Account management.

### Section: App Activity
- **App Interactions**:
  - *Collected?* Yes (runtime security actions, e.g., isolating a compromised pod or approving an MCP tool call).
  - *Shared?* No.
  - *Purpose:* Security, Compliance audit trails.

### Section: Device or Other IDs
- **Device ID / Biometric Attestation**:
  - *Collected?* No biometric data leaves the device (evaluated locally via Android BiometricPrompt). Device integrity token validated locally with Google Play Integrity API.
  - *Shared?* No.

---

## 3. 16 KB Page Alignment & Architecture Compliance

- **Android 15/16 16 KB Page Size**: Validated with `useLegacyPackaging = false` in `android/app/build.gradle`.
- **Target SDK**: Configured for `targetSdk 35+`.
- **R8 Minification**: Enabled with `minifyEnabled true` and `proguard-rules.pro`.
- **Verified App Links**: Configured in `AndroidManifest.xml` and validated via `https://lightspeed.sentaient.com/.well-known/assetlinks.json`.
