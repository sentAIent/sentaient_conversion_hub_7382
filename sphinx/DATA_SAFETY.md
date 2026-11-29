# SPHINX Tactical OS — Google Play Data Safety Form Answers (2026 Mandate)

This document provides exact responses for the Google Play Console Data Safety questionnaire for **SPHINX Tactical OS** (`ai.sentaient.sphinx`).

---

## 1. Data Collection & Sharing Overview
- **Does your app collect or share any of the required user data types?** Yes.
- **Is all of the user data collected by your app encrypted in transit?** Yes (TLS 1.3 / HTTPS / Secure Enclave).
- **Do you provide a way for users to request that their data be deleted?** Yes.
  - In-app Account Deletion: Settings -> Danger Zone -> Delete Account (`AccountDeletionModal.tsx`)
  - Web-based Deletion URL: `https://sentaient.com/delete-account` / `https://sentaient.com/sphinx/delete-account`

---

## 2. Data Types Collected and Purpose

### Category: Location
- **Approximate Location:** Collected. Ephemeral. Used for App Functionality (spatial weather overlay, local airspace lookup). Not shared with third parties.
- **Precise Location:** Collected. Ephemeral. Used for App Functionality (SAR search pattern anchoring, RF line-of-sight elevation, geofence tripwires). Optional (user permission prompted).

### Category: Personal Info
- **Email Address:** Collected. Stored encrypted. Used for Account Management and Subscription entitlement.
- **Name:** Optional. Used for team SAR callsigns.

### Category: Photos and Videos
- **Photos:** Collected only when user attaches ground reconnaissance images to a tactical SITREP. Stored locally or in user-designated encrypted Supabase bucket.

### Category: Audio Files
- **Voice / Audio recordings:** Collected only during PTT (Push-To-Talk) or acoustic signature capture. Ephemeral.

### Category: App Activity & Diagnostics
- **Crash logs:** Collected via anonymous client-side telemetry (zero PII) for app stability and performance diagnosis.

---

## 3. Data Transfer & Third-Party Disclosure
- **Third-Party AI Models (Gemini / Claude):** Ephemeral query inference only with explicit prior user consent (`AIConsentModal.tsx`). Zero telemetry retained for AI training.
- **Advertising / Analytics SDKs:** ZERO 3rd-party advertising networks. Zero cross-app tracking.
