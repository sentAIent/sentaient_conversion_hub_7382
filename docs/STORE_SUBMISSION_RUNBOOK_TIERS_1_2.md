# Apple App Store & Google Play Store Submission Runbook — Tiers 1 & 2

*Covers all 8 Tier 1 & Tier 2 sentAIent apps: **Interstellar**, **Legal Eagle**, **SPHINX**, **Liquid**, **Icebreaker**, **Maya**, **Contango**, and **MindWave**.*

---

## 1. Per-App Bundle IDs & Release Build Commands

| App | Tier | Workspace Dir | iOS / Android Bundle ID | Release Command (iOS + Android) |
|---|---|---|---|---|
| **Interstellar** | 1 | `public/interstellar-game` | `com.sentaient.interstellar` | `npx cap sync && fastlane ios release && fastlane android release` |
| **Legal Eagle** | 1 | `legaleagle` | `com.sentaient.legaleagle` | `npx cap sync && fastlane ios release && fastlane android release` |
| **SPHINX** | 1 | `sphinx` | `ai.sentaient.sphinx` | `npx cap sync && fastlane ios release && fastlane android release` |
| **Liquid** | 1 | `finance_app` | `com.sentaient.liquid` | `npx cap sync && fastlane ios release && fastlane android release` |
| **Icebreaker** | 2 | `icebreaker/mobile` | `com.sentaient.icebreaker` | `eas build --platform all --auto-submit` (or `fastlane ios release && fastlane android release`) |
| **Maya** | 2 | `maya` | `com.sentaient.maya` | `npx cap sync && fastlane ios release && fastlane android release` |
| **Contango** | 2 | `lim_clone` | `com.sentaient.contangoquant` | `npx cap sync && fastlane ios release && fastlane android release` |
| **MindWave** | 2 | `mindwave` (root `ios/` & `android/`) | `com.sentaient.mindwave` | `npx cap sync && fastlane ios release && fastlane android release` *(run inside `mindwave/`)* |

---

## 2. Manual Signing Placeholders (Require Your Developer Accounts)

Replace these account-specific identifiers once generated in Apple Developer / Google Play Console:

- **Apple Team ID (`apple-app-site-association`)**
  - `public/.well-known/apple-app-site-association` (shared by **MindWave**): replace `YOUR_APPLE_TEAM_ID` with your 10-character Apple Team ID.
- **Google Play App Signing SHA-256 (`assetlinks.json`)**
  - `icebreaker/b2b-portal/public/.well-known/assetlinks.json`: replace the `00:00:...` fingerprint with Play Console → Setup → App integrity → App signing key certificate SHA-256.
  - `maya/public/.well-known/assetlinks.json`: package name updated to `com.sentaient.maya`; replace the `00:00:...` fingerprint with Play App Signing SHA-256.

---

## 3. Category-Specific Store Requirements

- **FinTech Org D-U-N-S (`Liquid`, `Contango`)**: Google Play requires verified Organization account + D-U-N-S number before production rollout. Confirm Play Billing v8 (`com.android.billingclient:billing-ktx:8.0.0` updated on `Liquid`).
- **AI Companion Declaration (`Maya`)**: Complete Apple's updated AI companion / shared-content age-rating questionnaire in App Store Connect (deadline **January 12, 2027**).
- **China Mainland App Store (`All 8 if distributing in CN`)**: Complete MIIT / generative AI algorithm filing declarations (deadline **January 31, 2027**), or uncheck China mainland territory in App Store Connect.

---

## 4. Mandatory 9 Tier C Console Attestations (`.app-review-readiness.json`)

For each of the 8 apps, verify in App Store Connect / Play Console and attest via Matrix (`Launch Readiness Checklist` → **Pass** / **N/A** buttons):

1. `privacyNutritionLabelsSynced` — Apple Privacy Nutrition Labels & Play Data Safety match live runtime SDK calls.
2. `demoAccountLiveVerified` — Working demo account & step-by-step path in `APP_STORE_REVIEW_NOTES.md`.
3. `realDeviceColdLaunchIapDelete` — Physical device cold launch, live IAP receipt, and end-to-end account deletion.
4. `higPrePermissionPrompts` — Pre-permission modals use `Continue`/`Next` only (no custom `Allow`/`Cancel`).
5. `euDsaEaaPublished` — EU DSA Trader Status verified & EAA Annex V accessibility info published.
6. `developerAccountDunsLicenses` — Active developer membership, Org D-U-N-S (`Liquid`/`Contango`), and license attachments accepted.
7. `playClosedTestAndIdentity` — Play 12-tester/14-day closed test (new personal accounts) & Android Developer Identity verification.
8. `ageRatingIarcChinaFiling` — Apple 2026 age questionnaire (`4+/9+/13+/16+/18+`), Play IARC, social capability & China filing.
9. `storeCreativesDuoFoldableAndLegal` — Clean previews (no device frames/promo pricing), foldable screenshots, and US/BIPA/OFAC checks.
