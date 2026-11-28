# LightSpeed Sentinel ⚡
### Sovereign External Application Runtime Intelligence & Enterprise Cybersecurity Platform

[![Policy Radar Compliance](https://img.shields.io/badge/Policy%20Radar-100%25%20Compliant-brightgreen)](#policy-radar)
[![Zero-OpenAI Policy](https://img.shields.io/badge/Zero--OpenAI-Strictly%20Enforced-blue)](#sovereign-ai-architecture)
[![Apple App Store](https://img.shields.io/badge/Apple%20App%20Store-2026%20Ready-black)](#apple-app-store-2026-compliance)
[![Google Play](https://img.shields.io/badge/Google%20Play-Target%20SDK%2035%20%7C%2016KB%20Aligned-green)](#google-play-console-2026-compliance)

---

## 🎯 The Core Problem & Value Metric

> **Critical Fact:** **80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.**

Modern cloud architectures suffer from privilege creep, untracked out-of-band ClickOps console edits, and opaque third-party AI egress. **LightSpeed Sentinel** provides automated runtime intelligence, eBPF micro-segmentation, and GitOps least-privilege reconciliation to mathematically eliminate excessive blast radii.

---

## 🏛️ Sovereign AI Multi-Model Architecture

LightSpeed operates under a **Strict Zero-OpenAI Policy**. No data, embeddings, or prompts are ever routed through OpenAI infrastructure.

### Supported Sovereign Providers:
1. **Google Gemini 1.5 Pro / Flash**: Enterprise Sovereign VPC inference.
2. **Anthropic Claude 3.5 Sonnet**: Advanced security reasoning and threat triage.
3. **Private Sovereign vLLM / Ray Clusters**: Air-gapped DeepSeek-R1 / Mistral-Small on private cloud GPU nodes.
4. **Local WebGPU & Ollama**: Zero-network-transit client-side inference using `Llama-3-8B-Instruct`.

### Prompt Injection & Safety Guardrails:
All inference calls pass through pre-flight heuristic inspection (`src/lib/aiRouter.js`) catching jailbreaks, system prompt extraction, credential dumps, and destructive command sequences before model ingestion.

---

## 🍎 Apple App Store 2026 Compliance

Fully prepared for immediate App Store acceptance under Apple’s 2026 developer requirements:
- **Privacy Manifest (`ios/App/App/PrivacyInfo.xcprivacy`)**: Declared Apple Required Reason APIs (`CA92.1`, `35F9.1`, `C617.1`, `E174.1`) and `NSPrivacyTracking = false`.
- **Export Compliance Exemption**: `ITSAppUsesNonExemptEncryption = false` configured in `ios/App/App/Info.plist`.
- **StoreKit 2 Subscriptions (`src/lib/storeKit.js`)**: In-app purchase integration for monthly (`com.sentaient.lightspeed.pro.monthly`) and enterprise tiers.
- **Sign in with Apple Parity**: Guideline 4.8 compliant native Apple login button in `src/pages/Login.jsx`.
- **In-App Account Deletion**: Guideline 5.1.1(v) 2-step verification deletion modal in `src/pages/Settings.jsx`.
- **Review Notes**: Complete reviewer credentials and demo runbook documented in `APP_STORE_REVIEW_NOTES.md`.

---

## 🤖 Google Play Console 2026 Compliance

Engineered to pass all 2026 Google Play automated security scans:
- **16 KB Memory Page Size Alignment**: Validated with `useLegacyPackaging = false` in `android/app/build.gradle`.
- **Target SDK 35+**: Built against Android 15 / 16 APIs.
- **Google Play Integrity API (`src/lib/playIntegrity.js`)**: Anti-abuse hardware attestation.
- **Google Play Billing v6.2.1 (`src/lib/playBilling.js`)**: In-app enterprise subscription handling.
- **Mandatory Web Account Deletion**: Hosted at `public/account-deletion.html` (`https://lightspeed.sentaient.com/account-deletion.html`).
- **Data Safety Questionnaire**: Mapped in `PLAY_STORE_DATA_SAFETY.md`.

---

## 🛡️ Enterprise Security Modules

| Module | Route | Capabilities |
| :--- | :--- | :--- |
| **Blast Radius Simulator** | `#blast-radius` | Graph simulation of IAM privilege paths and lateral movement risks. |
| **CISO War Room & Kill-Chain** | `#ciso-war-room` | Real-time MITRE ATT&CK timeline visualizer with emergency containment. |
| **eBPF Micro-Segmentation** | `#ebpf-microsegmentation` | Granular Linux kernel syscall inspection blocking unauthorized reverse shells. |
| **Zero-Trust Browser Shield** | `#zerotrust-shield` | Chrome Enterprise extension preventing data loss into unauthorized shadow AI. |
| **Compliance Evidence Vault** | `#compliance-evidence-vault` | Continuous automated SOC2, HIPAA, and GDPR evidence harvesting. |
| **GitOps Auto-Remediation** | `#gitops-remediation` | Automated least-privilege pull requests with canary rollback safety. |
| **Interactive Trust Hub** | `#trust-hub` | Public breach mitigation simulator, uptime SLA monitors, and SOC2 badges. |

---

## 🚀 Quickstart & Standalone Runbooks

### Option A: Bare-Metal Standalone (Zero-Docker)
```bash
./scripts/run_bare_metal.sh
```

### Option B: Policy Radar Compliance Audit
```bash
/usr/bin/python3 scripts/policy_radar.py
```

### Option C: Enterprise Verification Test Suite
```bash
node tests/enterprise_features.test.mjs
```

### Option D: Production Build
```bash
npm run build
```

---

## 🔒 Legal & Compliance Links
- **Privacy Policy**: [https://lightspeed.sentaient.com/privacy.html](https://lightspeed.sentaient.com/privacy.html)
- **Terms of Service**: [https://lightspeed.sentaient.com/terms.html](https://lightspeed.sentaient.com/terms.html)
- **Account Deletion**: [https://lightspeed.sentaient.com/account-deletion.html](https://lightspeed.sentaient.com/account-deletion.html)
- **GEO AI Search Spec**: [https://lightspeed.sentaient.com/llms.txt](https://lightspeed.sentaient.com/llms.txt)

---
© 2026 sentAIent. All rights reserved.
