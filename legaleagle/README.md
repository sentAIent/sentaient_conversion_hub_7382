# Legal Eagle AI ⚖️🦅

> Enterprise AI Legal Contract Analysis, Clause Risk Scoring, and Multi-Agent Redline Negotiation Platform.

Legal Eagle empowers in-house counsel, attorneys, law firms, and procurement teams to analyze complex commercial contracts in seconds. Equipped with specialized multi-agent analysis (Buyer Advocate, Vendor Counsel, Commercial Neutral), deep statutory citation validation, and offline-first encryption, Legal Eagle streamlines contract review workflows by up to 70%.

---

## 🌟 Key Features

- **Multi-Agent Review Panel**: Simulates three adversarial perspectives simultaneously:
  - *Buyer Shield*: Flags unilateral indemnities, IP expropriation, and restrictive terms.
  - *Vendor Advocate*: Protects recurring license fees, limitation of liability caps, and warranty exclusions.
  - *Commercial Neutral*: Recommends market-standard compromise language.
- **Ruthless Roast Mode**: High-stress adversarial stress-test designed to aggressively identify predatory boilerplate.
- **Hybrid RAG & Semantic Cache**: Dense vector cosine embeddings + Sparse BM25 + Reciprocal Rank Fusion (RRF) for millisecond clause retrieval.
- **Local-First & Zero Knowledge**: Encrypted IndexedDB client storage with zero-retention subprocessor options.
- **Enterprise Redlines & Export**: Real-time collaborative presence with export to DOCX, Google Docs, and structured JSON.
- **Mobile Distribution Ready**: Full native parity for iOS (StoreKit 2, Privacy Manifest, Apple Sign In) and Android (16 KB page size, Play Integrity).

---

## 🏗️ Architecture & Stack

| Layer | Technologies |
|---|---|
| **Frontend Web** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons |
| **State & Offline** | Local-first IndexedDB (`idb`), Service Worker PWA Shell |
| **Backend & Auth** | Supabase PostgreSQL, Row-Level Security (RLS) Tenant Isolation, OAuth (Apple, Google, Email) |
| **AI Inference** | Google Gemini 1.5 Pro / Flash, Streaming SSE, Inbound/Outbound Guardrails |
| **Native Mobile** | Capacitor iOS & Android, StoreKit 2, Play Integrity Token Service |
| **CI/CD & Security** | Strict CSP, HSTS, Playwright E2E, Vitest, Store Compliance Validators |

---

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation
```bash
# Navigate to repository
cd legaleagle

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env
```

### Running Locally
```bash
# Start Vite development server
npm run dev

# Open browser at http://localhost:5173/legaleagle/
```

### Running Tests & Verification
```bash
# Run unit & integration tests
npm test -- --run

# Run Store Compliance Validator (Apple App Store & Google Play)
node scripts/validate-store-compliance.js

# Build production bundle
npm run build
```

---

## 📱 Mobile Builds

- **iOS Build**:
  ```bash
  ./scripts/build-release-ios.sh
  ```
- **Android Build**:
  ```bash
  ./scripts/build-release-android.sh
  ```

---

## 🔒 Security & Compliance

- **GDPR Article 20**: Self-service user data export in `src/services/dataPortabilityService.ts`.
- **Account Deletion**: Apple Guideline 5.1.1(v) & Google Play Web Deletion available at `/delete-account` and `public/delete-account.html`.
- **Privacy Manifest**: `ios/App/App/PrivacyInfo.xcprivacy` with Required Reason API codes.
- **Security Headers**: HSTS, CSP, X-Frame-Options configured in `public/_headers` and `netlify.toml`.

---

## 📄 License & Terms
© 2026 SentAIent. All rights reserved.
See [Terms of Service](https://sentaient.com/legaleagle/terms.html) and [Privacy Policy](https://sentaient.com/legaleagle/privacy.html).
