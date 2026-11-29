# Apple App Store Review Notes — Contango Quant

## 1. Demo Account & Testing Access
- **App URL / API Environment:** Contango Quant ships with a self-contained analytical mode and optional live broker/market-data credentials. Reviewers can access all 50+ institutional quant engines immediately without external brokerage credentials.
- **Sign in with Apple & Account Parity (Guideline 4.8):** Sign in with Apple is supported alongside email/password and biometric Face ID confirmation inside the Compliance & Account Center (`🛡️ Compliance` in the header).
- **In-App Account Deletion (Guideline 5.1.1(v)):** Open `🛡️ Compliance` -> `Delete Account & Purge Data` (wired to `DELETE /api/auth/account` and `https://contangoquant.com/account-deletion.html`).

## 2. StoreKit 2 Subscriptions & In-App Purchases (Guideline 3.1.1)
- Institutional Pro tier subscriptions use StoreKit 2 (`com.sentaient.contangoquant.pro.monthly` / `.annual`) with restore purchases and sandbox receipt verification.

## 3. Third-Party AI Disclosure, Consent & Content Reporting (Guidelines 5.1.2(i) & 1.2)
- Before sending prompts to external LLM providers (Gemini / OpenAI), users are presented with an explicit **AI Data-Sharing Consent** modal (`ComplianceCenterModal`) detailing what data is transmitted and allowing opt-out to local zero-cost inference.
- Every AI-generated output (`Text-to-Alpha`, `Voice Copilot`, `Transcript Tone Analyzer`) includes a **Report AI Output** button (`POST /api/ai/report`) for immediate moderation logging.

## 4. Export Compliance
- `ITSAppUsesNonExemptEncryption` is set to `false` in `Info.plist` (standard HTTPS/TLS transport encryption only).
