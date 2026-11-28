# LightSpeed Sentinel — Apple App Store Reviewer Notes (2026 Guaranteed Acceptance)

**Application Name**: LightSpeed Sentinel: Autonomous Cloud Runtime & Security Mesh  
**Bundle Identifier**: `com.sentaient.lightspeed`  
**Version**: `1.0.0` (Build 1)  
**Target OS**: iOS 15.0+ / iPadOS 15.0+ / macOS 13.0+ (Universal Binary)  
**Category**: Developer Tools / Business / Security  

---

## 1. Demo Credentials & Reviewer Access (Guideline 2.1)

To test the application without creating external cloud infrastructure, use either the **1-Click Instant Evaluation** buttons on the login screen or these dedicated test credentials:

| Role | Username / Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Chief Information Security Officer (CISO)** | `ciso@sentaient.internal` | `SentinelEnterprise2026!` | CISO War Room, Merkle Evidence Vault, Blast Radius, Compliance, Board Reports |
| **SecOps Engineer** | `secops@sentaient.internal` | `SentinelEnterprise2026!` | eBPF Micro-Segmentation, Memory Drift, Threat Map, Incidents, Honeynet |
| **DevOps Lead** | `devops@sentaient.internal` | `SentinelEnterprise2026!` | App Directory, Runtime & OTel Traces, GitOps Remediation, Access Logs |

*Note: You can also tap **"Instant Evaluation (CISO)"** directly on the login screen for 1-tap sandbox onboarding.*

---

## 2. In-App Purchase & Subscription Tier Testing (Guideline 3.1.1)

LightSpeed uses StoreKit 2 for auto-renewable enterprise subscriptions. Test in Sandbox with any Apple Sandbox tester account:

| Product ID | Type | Price | Description |
| :--- | :--- | :--- | :--- |
| `com.sentaient.lightspeed.pro.monthly` | Auto-Renewable Subscription | $499.00 / month | 25 Cloud Workloads, eBPF Kernel Tracing, Automated GitOps PRs |
| `com.sentaient.lightspeed.enterprise.annual` | Auto-Renewable Subscription | $4,999.00 / year | Unlimited Workloads, Dedicated Merkle Vault, 24/7 SLA Underwriting |

Navigate to **Settings ➔ Subscription & Licensing** or tap **"Upgrade License"** in the top navigation to test the native StoreKit purchase sheet and receipt validation.

---

## 3. Sovereign AI Privacy & Data Disclosure (Guideline 5.1.2)

- **Zero-OpenAI Policy**: LightSpeed does NOT route customer source code, cloud credentials, or security telemetry to OpenAI or third-party ad networks.
- **On-Device & Sovereign Processing**: AI operations utilize client-side WebGPU (Llama-3-8B), on-premise Ray/vLLM air-gapped clusters, or private enterprise Google Cloud Gemini VPC endpoints.
- **Explicit Prior Consent**: Users are presented with an explicit AI data processing disclosure modal on first launch and can toggle AI processing off anytime in **Settings ➔ Privacy & AI Consent**.

---

## 4. AI Content Moderation & User Reporting (Guideline 1.2)

All AI-assisted briefings, root cause analyses, and GitOps pull request suggestions include a prominent **"Report AI Output"** button.
- Users can flag output as inaccurate, offensive, unsafe, or violating policy.
- Reports are processed immediately by the incident triage system, and objectionable outputs are purged from client memory.

---

## 5. In-App Account Deletion & Data Purge (Guideline 5.1.1(v))

Users have full autonomy to delete their account and purge all data directly within the app:
1. Open **Settings** (gear icon in sidebar).
2. Scroll to the **"Account Privacy & Legal Rights"** section.
3. Tap **"Delete My Account & Purge Data"**.
4. A 2-step confirmation modal requires typing `DELETE` to prevent accidental loss.
5. Upon confirmation, the account, session tokens, audit histories, and relational profiles are permanently deleted via cascading database purge, and the user is redirected to the login screen.
6. A public web-based account deletion URL is also hosted at `https://lightspeed.sentaient.com/account-deletion`.

---

## 6. Export Compliance (Encryption Declaration)

LightSpeed Sentinel employs standard HTTPS (TLS 1.3), standard local SHA-256 hashing for Merkle verification, and Apple Secure Enclave FaceID / TouchID biometric APIs.
- Key `ITSAppUsesNonExemptEncryption` is explicitly set to `<false/>` in `Info.plist`.
- No non-exempt proprietary or custom encryption algorithms are used.

---

## 7. Core Value Metric

LightSpeed is purpose-built around mitigating the leading root cause of modern enterprise security failures:  
**"80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes."**  
This metric is prominently highlighted throughout the platform to educate engineering and security teams.
