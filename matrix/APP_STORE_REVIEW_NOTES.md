# Apple App Store & Google Play Review Notes — Matrix Engineering Lab

## Demo Reviewer Access
- **Environment:** Production / Sandbox-Safe Workspace
- **Demo Account Email:** `reviewer@sentaient.com`
- **Access:** Matrix Studio loads immediately with local WebGPU inference (`LocalWebLLM`), real repository inspection, and compliance tooling. No gated paywall blocks core inspection features.

## Guideline Compliance Notes
- **Guideline 3.1.1 (IAP):** Digital credits and workspace subscriptions on iOS route through `@revenuecat/purchases-capacitor` (StoreKit 2).
- **Guideline 5.1.1(v) (Account Deletion):** Users can permanently delete their account and local/cloud data in-app via the Account & Data Deletion control (`NukeDataButton` / `/delete-account`).
- **Guideline 5.1.2(i) (Third-Party AI Consent):** Explicit prior user consent is requested via `AIConsentModal` before sending prompts to external cloud AI providers; users may also run 100% locally via WebGPU.
- **Guideline 1.2 (AI Content Safety):** Input/output moderation (`VisionModerator`, `DOMPurify`) and content reporting are active.
- **Export Compliance:** `ITSAppUsesNonExemptEncryption` is set to `false` (standard HTTPS/TLS only).
