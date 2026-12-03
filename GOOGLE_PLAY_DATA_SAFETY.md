# Google Play Console — Data Safety Declaration (`sentaient.com` / `com.sentaient.mindwave`)

## Summary
- **Data collected:** Email address and display name (Account management), optional feedback/prompts (App functionality), and anonymized crash/performance diagnostics.
- **Data shared:** Prompt text is transmitted to third-party AI inference providers only after explicit user disclosure/consent; no data is sold to data brokers.
- **Security practices:**
  - All data is encrypted in transit over HTTPS/TLS 1.3.
  - Users can request complete account and data deletion in-app or via the public Web Deletion URL: `https://sentaient.com/account-deletion` (`https://sentaient.com/account-deletion.html`).
- **16 KB Memory Page Size Alignment:** Configured `packagingOptions { jniLibs { useLegacyPackaging = false } }` in `android/app/build.gradle`.
