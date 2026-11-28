# Google Play Data Safety Declaration — FantasyQuant

- **Data Collected**:
  - **Email Address** (Account management, authentication; encrypted in transit via TLS 1.3; user can delete via `/settings/account` or `/account-deletion`).
  - **Purchase History** (Subscription entitlement verification via Google Play Billing v7 / RevenueCat).
  - **App Interactions / Crash Logs** (First-party telemetry for ErrorBoundary crash recovery).
- **Data Shared with Third Parties**:
  - User-initiated AI queries are shared with Google Gemini / OpenAI **only after explicit prior user opt-in consent**.
- **Security Practices**:
  - Data encrypted in transit (HTTPS/TLS).
  - Row-Level Security (RLS) enforced on all Supabase user tables.
  - Web & in-app account deletion supported: `https://fantasyquant.com/account-deletion`.
