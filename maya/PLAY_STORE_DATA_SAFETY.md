# Google Play Data Safety Declaration — Maya / Sentaient

- **Data Encrypted in Transit**: Yes (HTTPS/TLS 1.3)
- **Web Account Deletion URL**: `https://sentaient.ai/maya/delete-account` (`/delete-account`)
- **In-App Account Deletion**: Settings → Account → Delete Account
- **Data Types Collected**:
  - **Account Info** (Email address, User ID) — App functionality, account management; optional for guest mode.
  - **App Activity & Messages** (Chat prompts, language learning progress, SRS flashcards) — Stored locally first; optionally synced to Supabase when signed in.
  - **Audio / Camera (Ephemeral)** — Used on-device for voice recognition, pronunciation scoring, and optional vision mirror; not sold to third parties.
- **Play Integrity / Anti-Abuse**: `com.google.android.play:integrity:1.4.0` + `src/lib/app-integrity.ts` request attestation.
- **16 KB Memory Page Size Alignment**: `packagingOptions.jniLibs.useLegacyPackaging = false` configured in `android/app/build.gradle`.
- **AI Content Reporting**: In-app Report button on all AI-generated messages (`/api/report-content`).
