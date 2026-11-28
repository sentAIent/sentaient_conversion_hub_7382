# Google Play Data Safety & Compliance Declaration — Pyramid

- **Package:** `com.sentaient.pyramid`
- **Target SDK:** 36 (`compileSdk 36`, `targetSdk 36`, `minSdk 26`)
- **R8 / ProGuard:** Enabled (`minifyEnabled true`, `shrinkResources true`)
- **Data Collected:**
  - Email address (App functionality, Account management — encrypted in transit, user-deletable)
  - Enterprise directive text (App functionality — processed only after explicit AI data-sharing consent)
- **Data Shared with Third Parties:** None sold; AI inference providers receive only user-consented task prompts.
- **Data Deletion:** Available both in-app (`POST /api/account/delete`) and via web URL (`https://sentaient.com/pyramid/account-deletion`).
- **Anti-Abuse:** Google Play Integrity API (`com.google.android.play:integrity:1.4.0`) + `/api/mobile/attest`.
- **AI Content Safety:** Built-in Dual-Auditor consensus filter and user "Report AI Output" flow (`POST /api/moderation/report`).
