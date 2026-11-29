# Google Play Data Safety Declaration & Specification

**App Name:** LegalEagle  
**Package Name:** `com.legaleagle.app`  
**Target SDK:** 36 (Android 15+ / 2026+ Ready)  
**16 KB Page Alignment:** Configured (`useLegacyPackaging = false`)  

---

## 1. Overview of Data Practices

| Question | Answer | Details |
|---|---|---|
| **Does your app collect or share user data?** | **Yes** | Account credentials, subscription status, and optional user-uploaded legal files. |
| **Is all data encrypted in transit?** | **Yes** | Enforced via TLS 1.3 / HTTPS across all network requests. |
| **Do you provide a way for users to request data deletion?** | **Yes** | In-app deletion and web-based deletion at `https://legaleagle.sentaient.com/delete-account`. |

---

## 2. Data Types Collected & Purpose

### A. Personal Info
- **Name & Email Address:**
  - *Collected:* Yes
  - *Shared:* No
  - *Purpose:* App functionality (Account management, team collaboration, document sharing)
  - *Ephemeral:* No
  - *Optional:* Required for cloud accounts; optional for local offline demo mode.

### B. Financial Info
- **Purchase History:**
  - *Collected:* Yes
  - *Shared:* Handled directly by Google Play Billing / RevenueCat.
  - *Purpose:* In-App Purchases, subscription entitlement unlocking.

### C. Files & Documents
- **Legal Documents & Contracts:**
  - *Collected:* Yes (User uploads for review)
  - *Shared:* Dispatched strictly to enterprise AI processing endpoints with zero-training retention.
  - *Zero Retention Mode:* User can activate Incognito Zero-Retention Mode to prevent storage in cloud database.

### D. App Activity & Performance
- **Diagnostics / Crash Logs:**
  - *Collected:* Yes (anonymized crash telemetry via Crashlytics/PostHog)
  - *Purpose:* App reliability, bug fixes, performance monitoring.

---

## 3. Account Deletion URL (Mandatory Play Console Field)

- **Web Deletion URL:** `https://legaleagle.sentaient.com/delete-account`
- **In-App Deletion Path:** Sidebar -> Settings -> Delete Account
- **Retention Period:** Immediate credential suspension; full database and storage wipe within 30 days.
