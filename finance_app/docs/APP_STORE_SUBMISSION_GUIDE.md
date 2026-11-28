# Apple App Store Submission Guide (2026 Guaranteed Acceptance)
**App Name:** Liquid  
**Bundle ID:** `com.sentaient.liquid`  
**Category:** Finance / Business  

---

## 1. App Review Guidelines Compliance Checklist

- [x] **Guideline 1.2 (User Generated & AI Content):** Built-in flag/report modal on every AI CFO response (`AiContentReportModal.tsx`) with `/api/ai-report` moderation queue.
- [x] **Guideline 3.1.1 (StoreKit 2 / In-App Purchases):** Native subscription tiers integrated via `subscriptionService.ts` (`STARTER_MONTHLY`, `PRO_CFO_MONTHLY`, `ENTERPRISE_TREASURY`).
- [x] **Guideline 4.8 (Sign in with Apple):** Equal prominence Apple Sign-In button on `/login` and signup routes (`AppleSignInButton.tsx`).
- [x] **Guideline 5.1.1(v) (Account Deletion):** In-app self-serve deletion (`/compliance`) and off-app web URL (`/account-deletion`).
- [x] **Guideline 5.1.2(i) (Third-Party AI Data Consent):** Explicit opt-in modal before financial data or queries are transmitted to Google Gemini/OpenAI (`AiDataConsentModal.tsx`).
- [x] **Export Compliance:** `ITSAppUsesNonExemptEncryption` set to `<false/>` in `Info.plist`.
- [x] **Universal Links:** Valid `apple-app-site-association` hosted at `/.well-known/apple-app-site-association` and `/apple-app-site-association`.
- [x] **Privacy Usage Descriptions:** Explicit user-facing strings for `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, and `NSFaceIDUsageDescription`.

---

## 2. Test Accounts for Apple App Review
- **Reviewer Demo Mode:** Enabled automatically when Plaid keys are unconfigured (instant simulated sync on `/banking`).
- **Demo Credentials:** Can test all 48 routes without live bank credentials.
