# App Store Review Notes — FantasyQuant Mobile

- **Purpose**: Quantitative NFL & fantasy sports analytics wrapper (no real-money gambling).
- **Demo Account**: `reviewer@fantasyquant.com` / `ReviewQuant2026!`
- **Sign in with Apple**: Supported via Apple OAuth parity on `/login` and native `usesAppleSignIn: true` (Guideline 4.8).
- **In-App Purchases**: StoreKit 2 / Google Play Billing with Restore Purchases at `/pricing` (Guideline 3.1.1).
- **Account Deletion**: In-app at `/settings/account` and web URL `https://fantasyquant.com/account-deletion` (Guideline 5.1.1(v)).
- **AI Consent & Moderation**: Explicit prior opt-in consent (Guideline 5.1.2(i)) and Report AI Output flow (Guideline 1.2) included.
- **Export Compliance**: `ITSAppUsesNonExemptEncryption` = `false`.
