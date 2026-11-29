# Matrix — Autonomous Software Engineering Lab
## Operational & Architecture Guidelines for Autonomous Agents

### Purpose
Matrix is a state-of-the-art autonomous software engineering laboratory engineered for businesses and consumers. It provides end-to-end multi-platform app analysis, App Store & Google Play compliance verification, zero-mock production data generation, distributed bare-metal inference routing, and self-evolving policy tracking.

### Core Architectural Directives
1. **Zero Mocks Mandate**: Never introduce mock data stubs or fabricated API models into production branches. Real Postgres, Supabase, Nhost, and Redis pipelines only.
2. **No Docker Requirement**: All microservices prioritize bare-metal (systemd/binary), WebGPU/WebLLM in-browser inference, Ray clusters, and edge functions. Avoid container virtualization overhead unless specifically requested.
3. **App Store & Google Play Certification**:
   - iOS: Adhere to Guideline 3.1.1 (StoreKit 2 in-app purchases), 5.1.1(v) (Account Deletion), and Privacy Manifest (`PrivacyInfo.xcprivacy`).
   - Android: Target SDK 35, Google Data Safety JSON mapping, and clean permissions.
4. **Universal SEO & Social Virality**: Schema.org JSON-LD knowledge graph generation, AI crawler markdown mirrors, dynamic OG social cards, and deep universal links (`apple-app-site-association` & `assetlinks.json`).
5. **Multi-Model Adversarial Convergence**: Dual-model review loop (Implementer vs. Adversarial Critic) enforcing 80%+ test coverage and zero vulnerabilities before deployment.

### Running Matrix
- **Stand-alone dev server**: `npm run dev` (from `matrix/` directory on port 5175).
- **Workspace integration**: Navigating to `/matrix` or `/agent-studio` in the root workspace dev server (`localhost:5173`).
