# Google Play Console — Data Safety Form & ASO Documentation
**Application Name:** Liquid (Autonomous Accounting, Tax & Treasury)  
**Package ID:** `com.sentaient.liquid`  
**Evaluation Standard:** Google Play 2026 Guaranteed Acceptance  

---

## 1. Data Collection & Sharing Declarations

| Data Type | Collected | Shared with 3rd Parties | Purpose | Ephemeral Processing | Optional / Required |
|---|---|---|---|---|---|
| **User IDs / Email** | Yes | No | Account management, authentication | No | Required |
| **Financial Info (Bank balances, transactions)** | Yes | Plaid (for read-only sync) | Core app functionality, accounting, tax | No | Required |
| **Photos / Receipts** | Yes | Google Gemini / OpenAI (OCR processing) | Document OCR scanning, expense extraction | Yes (Expunged after inference) | Optional |
| **App Performance & Crash Logs** | Yes | Sentry / Firebase Crashlytics | Analytics, diagnostic reliability | No | Optional |
| **Device IDs / Integrity** | Yes | Google Play Integrity | Fraud prevention, security | Yes | Required |

---

## 2. Security Practices
- **Encryption in Transit:** All data encrypted via TLS 1.3 enterprise standards.
- **Data Deletion URL:** `https://liquid.sentaient.com/account-deletion` allows any registered user to request complete off-app deletion.
- **In-App Account Deletion:** Available under `/compliance` via `<DeleteAccount />`.
- **Target Audience:** Strictly 18+ (FinTech / Enterprise Business).

---

## 3. App Store Optimization (ASO) Metadata
- **App Title:** Liquid: Autonomous AI CFO & Tax
- **Short Description:** Real-time AI accounting, Form 1120/1065 tax schedules, and Web3 treasury.
- **Full Description:** Liquid is the next-generation sovereign financial operating system for startups, businesses, and Web3 treasuries. Features include continuous double-entry ledger sync, multi-entity GAAP financial statements, automated Schedule C, Form 1120/1065/4562 preparation, Gnosis Safe multi-sig treasury sweeps, and an autonomous AI CFO Co-Pilot.
