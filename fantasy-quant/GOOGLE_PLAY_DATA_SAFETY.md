# Google Play Console — Data Safety Declaration (`org.sentaient.fantasyquant`)

## Summary
- **Data collected**: Email address (Account management & authentication), subscription entitlement history, and anonymized crash diagnostics.
- **Data shared**: Prompt text is transmitted to third-party AI inference providers (Google Gemini / OpenAI) **only after explicit prior user disclosure and opt-in consent**. No data is sold.
- **Security practices**:
  - All data is encrypted in transit over HTTPS/TLS 1.3.
  - Row-Level Security (RLS) enforced across all Supabase user tables.
  - Complete in-app and web-based account deletion: `https://fantasyquant.com/account-deletion` (`https://fantasyquant.com/account-deletion.html`).
- **16 KB Memory Page Size Alignment**: `packagingOptions { jniLibs { useLegacyPackaging = false } }` configured in `android/app/build.gradle` with `targetSdk 36` and R8 minification (`minifyEnabled true`).
