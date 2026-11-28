# Google Play Data Safety Declaration Guide (2026 Mandate)

**App Package:** `com.sentaient.snowboardersparadise`  
**Target SDK:** 35+ (Android 15)  
**16 KB Page Alignment:** `useLegacyPackaging = false` (Validated)

---

## Data Collection & Sharing Overview

| Category | Data Field | Collected? | Shared? | Purpose | Retention / Deletion |
|---|---|---|---|---|---|
| **App Activity** | In-app actions (tricks, runs, gear equipped) | Yes | No | Game functionality, local progression, leaderboard | Deleted upon account deletion request |
| **App Performance** | Crash logs, ANR diagnostics | Yes | No | App stability, performance optimization | 90 days rolling purge |
| **User Identifiers** | Anonymized Player UUID | Yes | No | Account management, cross-tab session sync | Deleted upon account deletion request |
| **Financial Info** | Purchase history (StoreKit/Play Billing tokens) | Yes | No | Entitlement fulfillment | Stored in Play Billing backend |
| **Location** | Precise GPS / Coarse GPS | **No** | **No** | Not collected (mountain coordinates are 100% procedural) | N/A |
| **Personal Info** | Real Name, Phone, Physical Address | **No** | **No** | Not collected | N/A |

---

## Security Practices
- **Data Encrypted in Transit**: All network requests to Supabase and multiplayer sync utilize TLS 1.3 / HTTPS / WSS.
- **Account Deletion URL**: Dedicated web portal available at `https://snowboardersparadise.app/account-deletion.html`.
- **Zero Third-Party Advertising Trackers**: No third-party ad networks (AdMob, Unity Ads, etc.) are embedded.
