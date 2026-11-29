# Google Play Data Safety Declaration — Contango Quant

- **Data Encrypted in Transit**: Yes (HTTPS / TLS 1.3 & Secure WebSocket WSS)
- **Web Account Deletion URL**: `https://contangoquant.com/delete-account.html` (`/delete-account`)
- **In-App Account Deletion**: Compliance Center -> Delete Account & Purge Data (`DELETE /api/auth/account`)
- **Data Types Collected**:
  - **Account Info** (Email address, User ID) — App functionality, RBAC, and WORM audit trail; user-deletable.
  - **Optional Voice Commands** — Ephemeral speech recognition for Voice Quant Copilot; never sold or used for advertising.
- **Play Integrity / Anti-Abuse**: `com.google.android.play:integrity:1.4.0` + `src/lib/app-integrity.ts` request attestation.
- **16 KB Memory Page Size Alignment**: `packagingOptions.jniLibs.useLegacyPackaging = false` configured in `android/app/build.gradle`.
- **AI Content Reporting**: In-app Report AI Content control on all AI-generated outputs (`/api/ai/report` & `/api/report-content`).
