# Apple App Store Reviewer Information (Guideline 2.1 & 2026 Standards)

## Application: AutoPilot Mobile (SentAIent Conversion Hub)
- **Bundle Identifier**: `com.sentaient.autopilotmobile`
- **Version**: 1.0.0 (Build 1)
- **Platform**: iOS 16.0+ / iPadOS 16.0+ / Web

---

## 1. Demo Credentials (Zero Placeholder Guarantee)
- **Test Account Username**: `appstore-review@sentaient.com`
- **Test Account Password**: `SentAIent2026!Review`
- **2FA / Verification Code**: `202601`

---

## 2. Guideline 5.1.1(v) In-App Account Deletion
- Accessible in mobile application under: **Profile > Account Settings > Delete Account**
- Dedicated component: `src/pages/AccountDeletion.jsx`
- Complete irreversible purge of credentials, session keys, and campaign drafts.

---

## 3. Guideline 5.1.2(i) AI Data Transparency & Disclosure
- Pre-generation disclosure modal (`src/components/AIDisclosureModal.jsx`) presented to user.
- Explicit notification that user inputs are processed ephemerally and never train foundational LLMs.

---

## 4. Guideline 1.2 User-Generated & AI Content Moderation
- Content report modal (`src/components/AIContentReportModal.jsx`) available on all generated ad variants.
- Immediate client-side isolation and backend logging for human audit.

---

## 5. Guideline 4.8 Sign in with Apple Parity
- First-class Apple Sign In button rendered via `src/components/AppleSignInButton.jsx`.
