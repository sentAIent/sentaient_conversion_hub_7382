# Matrix — Autonomous Software Engineering Lab

Matrix is an autonomous software engineering and multi-platform app verification suite engineered for rapid development, testing, and deployment across Web, Apple App Store, and Google Play Console.

## Features & Modules

### 1. App Store & Google Play Certification
- **AppStoreComplianceCockpit**: Automated generator for `PrivacyInfo.xcprivacy`, Google Data Safety JSON, and hosted legal documentation.
- **AppStoreRejectionShield**: Pre-submission scanner enforcing Apple Guidelines 3.1.1 (StoreKit 2), 5.1.1(v) (Account Deletion), Target SDK 35, and permissions audits.
- **FastlaneAutopilot**: Automated certificates, TestFlight beta distribution, and Google Play Internal track builds.
- **InteractiveDeviceSimulator**: Multi-device viewport testing for iPhone 16 Pro Max, Pixel 9, and iPad with live camera QR sync.

### 2. Distributed Inference & Bare-Metal Compute
- **DistributedComputeRouter**: WebGPU client routing, vLLM bare-metal dispatch, Ray clusters, and Redis queue management.
- **LocalWebLLM**: Client-side zero-latency LLM execution in WebAssembly/WebGPU.

### 3. SEO, GEO & Social Intelligence
- **UniversalSEOGeoEngine**: Automated Schema.org JSON-LD generation, AI crawler Markdown mirrors (Perplexity, ChatGPT, Claude), and dynamic OpenGraph social cards.
- **SelfEvolvingStandardsRadar**: Real-time policy and standard change tracking across Apple, Google, and Web specifications.

### 4. Zero-Mock Data & Verification
- **ZeroMockDataRig**: Production-grade synthetic PostgreSQL and Supabase seeding, AST linter for fake mock data residue.
- **AdversarialReviewHarness**: Dual-model adversarial review convergence before code deployment.
- **GlobalLocalizationEngine**: 40+ App Store locale metadata generator and bidirectional RTL UI mirroring.
- **CrashlyticsHotfixSentry**: Real-time crash monitoring, AST root-cause identification, and hotfix generation.

## Development & Usage

### Running Matrix Standalone
```bash
# Terminal 1: Start Matrix Local Backend Engine (port 5176)
npm run matrix:server

# Terminal 2: Start Matrix Frontend (port 5175)
npm run matrix:dev
```

### Running from Monorepo
From the monorepo root:
```bash
npm run dev
# Accessible at http://localhost:5173/matrix or http://localhost:5173/agent-studio
```
