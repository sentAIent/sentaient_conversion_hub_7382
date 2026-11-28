# App Store Review Notes — FantasyQuant

## 1. App Purpose & Guideline 5.3 Compliance
FantasyQuant is a **quantitative sports analytics, mathematical modeling, and roster research platform** for fantasy football. It does **not** accept real-money wagers, facilitate bookmaking, or process gambling transactions. All probability models, Kelly Criterion calculations, and paper-trading ledgers are educational/analytical tools.

## 2. Demo Account Credentials (Guideline 2.1)
- **Demo Email**: `reviewer@fantasyquant.com`
- **Demo Password**: `ReviewQuant2026!`
- **Sign in with Apple**: Available natively on `/login` and `/register` (Guideline 4.8).

## 3. In-App Purchases & Restore Purchases (Guideline 3.1.1)
- Subscriptions (**Pro** $29.99/mo, **Syndicate Max** $99.99/mo) use StoreKit 2 via RevenueCat on iOS.
- A **Restore Purchases** button is prominently available on `/pricing`.

## 4. Account Deletion & GDPR Export (Guideline 5.1.1(v))
- Users can permanently delete their account and all associated data in-app at `/settings/account` or via the public web URL `/account-deletion`.
- Users can export their full account data (JSON/CSV) via `/settings/account` (`/api/user/export`).

## 5. Third-Party AI Consent & Content Moderation (Guideline 5.1.2(i) & 1.2)
- Before any user prompt is transmitted to a third-party AI model (Google Gemini / OpenAI), an explicit consent modal (`AiConsentAndModerationModal`) discloses data sharing and requires opt-in acceptance.
- Every AI output includes a **Report AI Content** button (`/api/ai/report`) and server-side prompt-injection / safety guardrails.

## 6. Export Compliance
- `ITSAppUsesNonExemptEncryption` is set to `false` in `Info.plist` (standard HTTPS/TLS only).
