# Apple App Store Review Notes — Pyramid (com.sentaient.pyramid)

## 1. App Overview
Pyramid is SentAient's Autonomous AI Executive Suite and Enterprise Operations Portal. It enables authenticated business and creator users to orchestrate workflows across legal, finance, marketing, cybersecurity, and quantitative analytics.

## 2. Demo Account & Testing Instructions
- **Sign-In:** Use "Sign in with Apple" or enter `reviewer@sentaient.com` in the Account & Compliance panel.
- **AI Disclosure & Consent (Guideline 5.1.2(i)):** Before any AI workflow runs, an explicit modal discloses third-party AI data processing and requires affirmative opt-in.
- **In-App Account Deletion (Guideline 5.1.1(v)):** Open the Account & Trust Bar -> click "Delete Account" -> confirm permanent removal.
- **AI Content Moderation (Guideline 1.2):** Every AI deliverable includes a "Report AI Output" action that submits a moderation ticket via `POST /api/moderation/report`.
- **Export Compliance:** `ITSAppUsesNonExemptEncryption` is set to `false` (uses only standard OS TLS/HTTPS).
- **Privacy Manifest:** `ios/App/App/PrivacyInfo.xcprivacy` declares all Required Reason APIs (`CA92.1`, `C617.1`, `35F9.1`, `E174.1`) with `NSPrivacyTracking = false`.
