# App Store Review Notes — Maya / Sentaient

## 1. App Overview
Maya (Sentaient) is a 3D AI companion, interactive language tutor (24 bidirectional tracks across 13 languages), and productivity coach powered by WebGL/VRM, real-time voice/speech, and tiered LLM routing.

## 2. Demo & Test Account Instructions
- **Guest / Immediate Evaluation**: Launch the app directly to test the 3D avatar, voice interaction, language immersion HUD, and interactive curriculum without creating an account.
- **Authenticated Features**: Sign in via Email/Password or **Sign in with Apple** on `/login` or `/signup`.
- **In-App Purchases**: Uses StoreKit 2 / RevenueCat / Stripe tier checks in sandbox mode; restore purchases is available in Settings.

## 3. AI Safety, Moderation & Reporting (Guideline 1.2 & 5.1.2(i))
- **Third-Party AI Disclosure**: Users are presented with an explicit AI data-sharing consent notice before transmitting prompts to external LLM providers.
- **User Content Reporting**: Every AI response includes a **Report AI Content** button allowing users to flag unsafe, inaccurate, or inappropriate output. Reports are logged via `/api/report-content` and local moderation audit storage.
- **Input/Output Filtering**: Prompt injection sanitization and content moderation guardrails (`VisionModerator` / `pii-redaction`) run prior to model inference.

## 4. Account Deletion & Data Export (Guideline 5.1.1(v))
- **In-App Account Deletion**: Settings → Account → **Delete Account** immediately invokes Supabase `delete_user` RPC and signs the user out.
- **Web Account Deletion URL**: `/delete-account` (also `/delete-account.html`).
- **GDPR Data Portability**: Settings → Account → **Export My Data (JSON)** downloads a complete JSON bundle of user settings, conversation history, SRS cards, and progress.

## 5. Export Compliance
- `ITSAppUsesNonExemptEncryption` is set to `false` in `ios/App/App/Info.plist` (standard HTTPS/TLS only).

## 6. Age Rating & Age-Signal APIs (2026 Compliance)
- Supports Apple `DeclaredAgeRange` and Google Play `PlayAgeSignals` via `src/lib/storeComplianceGuard.ts` (`13+` / `18+` AI Companion safeguards).
