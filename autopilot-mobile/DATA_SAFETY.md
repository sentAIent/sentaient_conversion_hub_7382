# Google Play Data Safety Disclosure & Mapping (2026 Standards)

## Application: AutoPilot Mobile
- **Package Name**: `com.sentaient.autopilotmobile`
- **Target SDK**: 35 (Android 15) with 16KB Page Alignment

---

## 1. Data Collection & Sharing Overview
- **Personal Info**: User email and User ID collected strictly for App Functionality.
- **Audio Files**: Voice recordings processed ephemerally for viseme lipsync; zero permanent retention.
- **Financial Info**: Purchases processed via Google Play Billing Client 6.2+.
- **Zero Third-Party Advertising**: Zero cross-app ad tracking (`isPersonalizedAdvertisingEnabled: false`).

---

## 2. Security Practices
- Data encrypted in transit using TLS 1.3 / HTTPS.
- Data encrypted at rest using AES-256 via `expo-secure-store`.
- Public account deletion request URL: `https://autopilot-mobile.sentaient.com/delete-account.html`
