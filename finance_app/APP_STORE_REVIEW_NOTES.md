# Apple App Store Review Notes — Finance / Contango Quant

- **Demo Credentials:** Pre-configured workspace loads immediately for App Review inspection; Sign in with Apple (`AuthenticationServices`) and email login parity included.
- **StoreKit 2 & Play Billing:** Subscriptions managed via StoreKit 2 (`com.sentaient.financeapp.pro.monthly`) and Google Play Billing (`billing-ktx:7.1.1`).
- **AI Consent & Reporting (Guidelines 5.1.2(i) & 1.2):** Explicit opt-in consent prior to external LLM transmission; local zero-cost fallback mode and AI content reporting included.
- **In-App & Web Account Deletion (Guideline 5.1.1(v)):** Available in Settings -> Account Deletion and at `/account-deletion.html`.
- **Export Compliance:** `ITSAppUsesNonExemptEncryption = false` (HTTPS/TLS only).
