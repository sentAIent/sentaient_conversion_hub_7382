# Apple App Store Review Notes (Guideline 2.1 & 5.1.2)

**App Name:** LegalEagle  
**Bundle ID:** `com.sentaient.legaleagle`  
**Version:** 1.0.0 (Build 1)  
**Primary Category:** Productivity / Business / Legal  

---

## 1. Demo & Reviewer Credentials

- **Username / Email:** `appstore-reviewer@legaleagle.com`
- **Password:** `LegalEagleReview2026!`
- **Two-Factor Authentication (2FA):** Bypassed for this review account.
- **Enterprise Sandbox Mode:** Automatically active. The reviewer account is provisioned with full Premium tier features to review:
  - AI Contract Review & Redlining
  - Multi-Jurisdiction Analysis (US, UK, EU, CA, AU)
  - Clause Library (CRUD)
  - Diff Engine & AI Compromise Deadlock Negotiation
  - Camera OCR Contract Scanning
  - Digital Certificate E-Signature

---

## 2. In-App Purchases & StoreKit 2 / RevenueCat (Guideline 3.1.1)

- Subscription Products configured in App Store Connect:
  - `legaleagle_starter_monthly` / `legaleagle_starter_annual`
  - `legaleagle_pro_monthly` / `legaleagle_pro_annual`
  - `legaleagle_premium_monthly` / `legaleagle_premium_annual`
- Integrated via `@revenuecat/purchases-capacitor` targeting StoreKit 2 native APIs.
- Restore Purchases button is prominently located in the Settings Modal and the Pricing View footer.

---

## 3. Account Deletion (Guideline 5.1.1(v))

- Users can permanently delete their account and all associated contract data directly within the app:
  - Navigate to Sidebar -> "Delete Account" (red trash icon at bottom of sidebar).
  - Web-based deletion portal is also available at: `https://legaleagle.sentaient.com/delete-account`

---

## 4. Third-Party AI Disclosure & Consent (Guideline 5.1.2(i))

- When running AI analysis, contracts are processed using secure enterprise LLM APIs with zero data training retention.
- Users can toggle **"Enterprise Zero-Retention Incognito Mode"** in the top navigation bar to ensure no document text is ever retained in cloud databases.
- Users are presented with an AI Data Sharing and Content Consent dialog prior to their first analysis.

---

## 5. AI Content Moderation & Reporting (Guideline 1.2)

- Every AI-generated recommendation card and chat output includes a **Flag / Report** button.
- Users can submit reports categorized as:
  - Factually / Legally Inaccurate (Hallucination)
  - Offensive, Biased, or Harmful
  - Unlawful or Dangerous Advice
  - Potential Copyright Infringement
- Reports are processed immediately for human review.

---

## 6. Export Compliance (ITSAppUsesNonExemptEncryption)

- **Answer:** **NO** (`ITSAppUsesNonExemptEncryption = false`).
- LegalEagle uses standard HTTPS/TLS (AES-256) and client-side Web Crypto SHA-256 digital hashing exempt under Category 5, Part 2 of the U.S. EAR.
