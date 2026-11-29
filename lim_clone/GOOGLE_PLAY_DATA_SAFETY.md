# Google Play Data Safety & 2026 Readiness — Contango Quant

- **Target SDK:** `36` (Android 16)
- **16 KB Memory Page Size Alignment:** `packagingOptions.jniLibs.useLegacyPackaging = false` enabled in `android/app/build.gradle`.
- **Play Integrity & Billing:** `com.android.billingclient:billing-ktx` and `com.google.android.play:integrity` integrated.
- **Account Deletion URL:** `https://contangoquant.com/account-deletion.html` + in-app `DELETE /api/auth/account`.
- **Verified App Links:** `https://contangoquant.com/.well-known/assetlinks.json`.
- **Data Collected:** Email Address (account management, encrypted in transit, user-deletable), Optional KYC metadata (user-deletable). Zero third-party ad tracking (`NSPrivacyTracking = false`).
