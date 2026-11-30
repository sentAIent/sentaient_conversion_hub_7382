import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Stripe from 'stripe';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MATRIX_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(MATRIX_ROOT, '..');
const CATALOG_FILE = path.join(__dirname, 'stripe-catalog.json');
const LOCAL_ENV_FILE = path.join(WORKSPACE_ROOT, '.env.local');
const ROOT_ENV_FILE = path.join(WORKSPACE_ROOT, '.env');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const k = line.slice(0, eqIdx).trim();
    const v = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    out[k] = v;
  }
  return out;
}

export function resolveStripeKeys() {
  const rootEnv = parseEnvFile(ROOT_ENV_FILE);
  const localEnv = parseEnvFile(LOCAL_ENV_FILE);
  const secretKey =
    process.env.STRIPE_SECRET_KEY ||
    localEnv.STRIPE_SECRET_KEY ||
    rootEnv.STRIPE_SECRET_KEY ||
    '';
  const publishableKey =
    process.env.VITE_STRIPE_PUBLISHABLE_KEY ||
    localEnv.VITE_STRIPE_PUBLISHABLE_KEY ||
    rootEnv.VITE_STRIPE_PUBLISHABLE_KEY ||
    '';
  const webhookSecret =
    process.env.STRIPE_WEBHOOK_SECRET ||
    localEnv.STRIPE_WEBHOOK_SECRET ||
    rootEnv.STRIPE_WEBHOOK_SECRET ||
    '';

  const validSecret = /^sk_(test|live)_[A-Za-z0-9]+/.test(secretKey) ? secretKey : '';
  const validPub = /^pk_(test|live)_[A-Za-z0-9]+/.test(publishableKey) ? publishableKey : '';
  return { secretKey: validSecret, publishableKey: validPub, webhookSecret };
}

function getStripeClient(explicitSecretKey = '') {
  const { secretKey } = resolveStripeKeys();
  const key = explicitSecretKey || secretKey;
  if (!key || !/^sk_(test|live)_[A-Za-z0-9]+/.test(key)) return null;
  return new Stripe(key);
}

function maskKey(key) {
  if (!key || key.length < 12) return '';
  return `${key.slice(0, 8)}••••••••${key.slice(-4)}`;
}

export function getDefaultCatalog() {
  return {
    // 1. Flagship Consulting & Retainers (/pricing)
    aiReadinessAudit: {
      key: 'aiReadinessAudit',
      group: 'consulting',
      name: 'AI Readiness Audit',
      description: '2-hour deep-dive session, process analysis, prioritized AI roadmap & ROI projections.',
      price: 997,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 0,
    },
    aiImplementationStarter: {
      key: 'aiImplementationStarter',
      group: 'consulting',
      name: 'AI Implementation — Growth',
      description: 'Full custom AI solution, CRM/email integrations, team training & 90-day support.',
      price: 4997,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 0,
    },
    aiImplementationPro: {
      key: 'aiImplementationPro',
      group: 'consulting',
      name: 'AI Implementation — Pro',
      description: 'Multi-agent enterprise deployment, custom workflows, RAG knowledge base & SLA.',
      price: 9997,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 0,
    },
    aiImplementationMonthly: {
      key: 'aiImplementationMonthly',
      group: 'consulting',
      name: 'AI Implementation Retainer',
      description: 'Ongoing monthly AI engineering, optimization & priority queue.',
      price: 1497,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 0,
    },
    enterpriseMonthly: {
      key: 'enterpriseMonthly',
      group: 'consulting',
      name: 'Enterprise AI Partnership',
      description: 'Dedicated AI engineer, unlimited AI solutions, custom APIs, 24/7 SLA & white-label.',
      price: 2997,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 0,
    },

    // 2A. Core Multi-App Bundles (2–3 Synergistic Apps — ~20–25% Bundle Savings)
    bundle_growth_duo: { key: 'bundle_growth_duo', group: 'bundles', name: 'Growth & Concierge Duo (2 Apps)', description: 'AutoPilot + Maya unified Passport (omnichannel campaigns + 24/7 3D voice concierge).', price: 72, currency: 'usd', mode: 'subscription', interval: 'month', credits: 500 },
    bundle_devops_duo: { key: 'bundle_devops_duo', group: 'bundles', name: 'AI Engineering & Cloud Duo (2 Apps)', description: 'Matrix + LightSpeed unified Passport (autonomous coding lab + zero-ops AI CTO & FinOps).', price: 135, currency: 'usd', mode: 'subscription', interval: 'month', credits: 500 },
    bundle_quant_duo: { key: 'bundle_quant_duo', group: 'bundles', name: 'Quant Execution & Tax Duo (2 Apps)', description: 'Contango + Liquid unified Passport (live quant OMS + automated GAAP & crypto cost-basis).', price: 119, currency: 'usd', mode: 'subscription', interval: 'month', credits: 500 },
    bundle_geospatial_duo: { key: 'bundle_geospatial_duo', group: 'bundles', name: 'Geospatial & Legal Recon Duo (2 Apps)', description: 'Sphinx + Legal Eagle unified Passport (3D parcel/OSINT intel + contract/deed redlining).', price: 139, currency: 'usd', mode: 'subscription', interval: 'month', credits: 500 },
    bundle_exec_duo: { key: 'bundle_exec_duo', group: 'bundles', name: 'Executive Strategy & Legal Duo (2 Apps)', description: 'Pyramid + Legal Eagle unified Passport (C-Suite P&L orchestration + AI contract defense).', price: 165, currency: 'usd', mode: 'subscription', interval: 'month', credits: 500 },
    bundle_flow_duo: { key: 'bundle_flow_duo', group: 'bundles', name: 'Peak Flow & Mountain Duo (2 Apps)', description: 'MindWave + Elevate unified Passport (neuro-acoustic focus DSP + 3D alpine telemetry & AI coach).', price: 14.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 250 },
    bundle_social_trio: { key: 'bundle_social_trio', group: 'bundles', name: 'Venue, Host & Promo Trio (3 Apps)', description: 'Icebreaker + Maya + AutoPilot unified Passport (venue RSVPs + AI concierge + local promos).', price: 79, currency: 'usd', mode: 'subscription', interval: 'month', credits: 500 },
    bundle_scifi_trio: { key: 'bundle_scifi_trio', group: 'bundles', name: 'Strategy, Sharp & Focus Trio (3 Apps)', description: 'Interstellar + FantasyQuant + MindWave unified Passport (4X strategy + Monte Carlo sims + DSP).', price: 54, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1500 },

    // 2B. Domain Suite Bundles (3–4 Connected Apps — ~25–28% Suite Savings)
    stack_real_estate: {
      key: 'stack_real_estate',
      group: 'stacks',
      name: 'Real Estate & Asset Suite (4 Apps)',
      description: 'Sphinx + Legal Eagle + Liquid + Maya unified Passport suite (4 apps — saves 25%).',
      price: 185,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_quant_finance: {
      key: 'stack_quant_finance',
      group: 'stacks',
      name: 'Alpha, Quant & Treasury Suite (3 Apps)',
      description: 'Contango + Liquid + FantasyQuant unified Passport suite (3 apps — saves 24%).',
      price: 149,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_autonomous_founder: {
      key: 'stack_autonomous_founder',
      group: 'stacks',
      name: 'Autonomous Revenue & Ops Suite (4 Apps)',
      description: 'AutoPilot + Maya + Pyramid + Legal Eagle unified Passport suite (4 apps — saves 26%).',
      price: 219,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_enterprise_infra: {
      key: 'stack_enterprise_infra',
      group: 'stacks',
      name: 'AI CTO & Zero-Trust DevSecOps Suite (4 Apps)',
      description: 'Matrix + LightSpeed + Sphinx + Legal Eagle unified Passport suite (4 apps — saves 25%).',
      price: 259,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_peak_human: {
      key: 'stack_peak_human',
      group: 'stacks',
      name: 'Peak Human, Social & Play Suite (4 Apps)',
      description: 'MindWave + Elevate + Icebreaker + Interstellar unified Passport suite (4 apps — saves 28%).',
      price: 32.99,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1500,
    },

    // 3. Aether Credit Packs & Companion Subscriptions (CreditStore)
    thruster: {
      key: 'thruster',
      group: 'credits',
      name: 'Thruster — 500 Aether Credits',
      description: '500 Aether Credits across Interstellar & sentAIent AI tools.',
      price: 2.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 500,
    },
    antigravity: {
      key: 'antigravity',
      group: 'credits',
      name: 'Antigravity — 1,200 Aether Credits',
      description: '1,200 Aether Credits (+20% Bonus).',
      price: 5.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 1200,
    },
    warp: {
      key: 'warp',
      group: 'credits',
      name: 'Warp — 2,800 Aether Credits',
      description: '2,800 Aether Credits (+24% Bonus).',
      price: 12.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 2800,
    },
    hyperdrive: {
      key: 'hyperdrive',
      group: 'credits',
      name: 'Hyperdrive — 6,500 Aether Credits',
      description: '6,500 Aether Credits (+30% Bonus — Most Popular).',
      price: 29.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 6500,
    },
    lightspeed: {
      key: 'lightspeed',
      group: 'credits',
      name: 'Lightspeed — 15,000 Aether Credits',
      description: '15,000 Aether Credits (+36% Bonus).',
      price: 59.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 15000,
    },
    eventHorizon: {
      key: 'eventHorizon',
      group: 'credits',
      name: 'Event Horizon — 35,000 Aether Credits',
      description: '35,000 Aether Credits (+46% Bonus).',
      price: 119.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 35000,
    },
    singularity: {
      key: 'singularity',
      group: 'credits',
      name: 'Singularity — 100,000 Aether Credits',
      description: '100,000 Aether Credits (+67% Bonus — Elite Tier).',
      price: 299.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 100000,
    },
    proPilotMonthly: {
      key: 'proPilotMonthly',
      group: 'credits',
      name: 'Nirvana Pro Pilot Subscription',
      description: '2,000 monthly Aether Credits + exclusive ships & skins.',
      price: 14.99,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 2000,
    },
    aiCompanionMonthly: {
      key: 'aiCompanionMonthly',
      group: 'credits',
      name: 'AI Desktop Companion Subscription',
      description: 'Proactive AI Companion with local Screenpipe & voice copilot.',
      price: 19.99,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 0,
    },

    // 4A. All 15 Standalone App — PRO Plans (1 Seat Self-Serve)
    app_sentaient_pro: { key: 'app_sentaient_pro', group: 'apps', name: 'sentaient.com Hub Pro (3D Concierge)', description: '1 brand 3D spatial showcase, LiveKit voice AI concierge & conversion funnel.', price: 199, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_matrix_pro: { key: 'app_matrix_pro', group: 'apps', name: 'Matrix Pro (Solo AI Engineer)', description: '1 seat, multi-agent DAGs, 81-check store compliance & Git forensics self-healer.', price: 79, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_autopilot_pro: { key: 'app_autopilot_pro', group: 'apps', name: 'AutoPilot Pro (Creator / 1 Brand)', description: '1 brand, AI ad variants, social calendar queue, email drips & SEO clusters.', price: 69, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_fantasy_quant_pro: { key: 'app_fantasy_quant_pro', group: 'apps', name: 'FantasyQuant Pro (Sharp Grinder)', description: 'Pre-game +EV/arb scanner, 10k Monte Carlo sims, 20-max DFS & Kelly sizing.', price: 49, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_pyramid_pro: { key: 'app_pyramid_pro', group: 'apps', name: 'Pyramid Pro (Founder Cockpit)', description: '1 workspace, C-Suite agent DAG, live unit-economics telemetry & board memo PDF.', price: 129, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_liquid_pro: { key: 'app_liquid_pro', group: 'apps', name: 'Liquid Pro (Solo Entity + Web3)', description: '1 entity GAAP ledger, Plaid sync, OCR receipts, 2 crypto wallets & Form 8949.', price: 49, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_contango_pro: { key: 'app_contango_pro', group: 'apps', name: 'Contango Pro (Solo Quant Trader)', description: '60fps WebGL charts, walk-forward backtester, NL-to-AST compiler & 1 live OMS.', price: 99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_icebreaker_pro: { key: 'app_icebreaker_pro', group: 'apps', name: 'Icebreaker Pro (VIP Social Pass)', description: 'Unlimited AI icebreakers, Ghost Mode+ & VIP local bar/cafe drink perks.', price: 12.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_maya_pro: { key: 'app_maya_pro', group: 'apps', name: 'Maya Pro (Personal Voice Companion)', description: 'Unlimited sub-500ms WebRTC voice, 3D VRM lip-sync & episodic memory vault.', price: 19.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_legaleagle_pro: { key: 'app_legaleagle_pro', group: 'apps', name: 'Legal Eagle Pro (Solo Counsel / Founder)', description: 'Unlimited PDF/DOCX redlines, CourtListener citation grounding & NDA/MSA playbooks.', price: 79, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_lightspeed_pro: { key: 'app_lightspeed_pro', group: 'apps', name: 'LightSpeed Pro (Startup DevOps)', description: 'NL-to-Terraform/Bare-Metal IaC, PR previews, OTel alerts & FinOps waste scan.', price: 89, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_sphinx_pro: { key: 'app_sphinx_pro', group: 'apps', name: 'Sphinx Pro (Analyst Recon)', description: '3D geospatial threat globe, CISA/MITRE feeds, CT subdomain recon & AI SitReps.', price: 99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_elevate_pro: { key: 'app_elevate_pro', group: 'apps', name: 'Elevate Pro (All-Mountain Rider)', description: 'All alpine peaks, board quiver physics, live powder/avy rose & offline maps.', price: 9.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_mindwave_pro: { key: 'app_mindwave_pro', group: 'apps', name: 'MindWave Pro (Clinical Entrainment)', description: 'Full Delta–40Hz Gamma WebAudio DSP, circadian AI prescriptions & offline PWA.', price: 9.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_interstellar_pro: { key: 'app_interstellar_pro', group: 'apps', name: 'Interstellar Pro (Commander Pass)', description: 'All procedural sectors, 1,500 monthly Aether Credits & cloud galaxy save slots.', price: 12.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1500 },

    // 4B. All 15 Standalone App — PREMIUM Plans (Power / Team — Up to 5 Seats)
    app_sentaient_premium: { key: 'app_sentaient_premium', group: 'apps_premium', name: 'sentaient.com Hub Premium (5 Seats)', description: 'Up to 5 seats, multi-domain 3D hubs, Bayesian A/B engine, Trust Hub & dunning.', price: 499, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_matrix_premium: { key: 'app_matrix_premium', group: 'apps_premium', name: 'Matrix Premium (Engineering Team — 5 Seats)', description: 'Up to 5 seats, unlimited repos, adversarial dual-LLM CI gates & Fastlane store bundler.', price: 199, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_autopilot_premium: { key: 'app_autopilot_premium', group: 'apps_premium', name: 'AutoPilot Premium (Growth Team — 5 Brands)', description: 'Up to 5 seats & 5 brands, Remotion/HeyGen AI video reels, multi-touch ROAS & ad scraper.', price: 179, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_fantasy_quant_premium: { key: 'app_fantasy_quant_premium', group: 'apps_premium', name: 'FantasyQuant Premium (Syndicate — Live Arb)', description: 'Sub-second in-play live arbitrage, 150-max DFS contest sims, SGP covariance & sharp steam.', price: 119, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_pyramid_premium: { key: 'app_pyramid_premium', group: 'apps_premium', name: 'Pyramid Premium (Leadership Team — 5 Seats)', description: 'Up to 5 exec seats, multi-doc cited Matrix RAG, Monte Carlo FP&A & Stripe/CRM webhooks.', price: 299, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_liquid_premium: { key: 'app_liquid_premium', group: 'apps_premium', name: 'Liquid Premium (Multi-Entity — 5 Seats)', description: 'Up to 5 seats, 3 entities, unlimited DeFi/USDC wallets, HIFO harvesting & AI CPA copilot.', price: 129, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_contango_premium: { key: 'app_contango_premium', group: 'apps_premium', name: 'Contango Premium (Multi-Strategy Desk)', description: 'Up to 3 seats, futures contango/roll-yield curves, FinBERT SEC alpha, VaR & 5 live OMS nodes.', price: 249, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_icebreaker_premium: { key: 'app_icebreaker_premium', group: 'apps_premium', name: 'Icebreaker Premium (Event Host & Squad+)', description: 'Unlimited Partiful-style flash events, custom Apple Wallet passes, priority boost & analytics.', price: 29.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_maya_premium: { key: 'app_maya_premium', group: 'apps_premium', name: 'Maya Premium (Multimodal Vision + Custom 3D)', description: 'Live camera/screen perception during calls, custom neural voice cloning & 3D room studio.', price: 49, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_legaleagle_premium: { key: 'app_legaleagle_premium', group: 'apps_premium', name: 'Legal Eagle Premium (Legal Team — 5 Seats)', description: 'Up to 5 seats, custom firm negotiation playbooks, Word Track-Changes export & renewal .ics.', price: 199, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_lightspeed_premium: { key: 'app_lightspeed_premium', group: 'apps_premium', name: 'LightSpeed Premium (Platform Team — 5 Seats)', description: 'Up to 5 seats, autonomous RCA 1-click canary rollback, idle GPU right-sizing & SBOM graph.', price: 229, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_sphinx_premium: { key: 'app_sphinx_premium', group: 'apps_premium', name: 'Sphinx Premium (Intel Cell — 5 Seats)', description: 'Up to 5 analysts, interactive Maltego-style link graph, live AIS/ADS-B/OFAC & forensic STIX.', price: 249, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_elevate_premium: { key: 'app_elevate_premium', group: 'apps_premium', name: 'Elevate Premium (Heli Drops + AI Board IQ)', description: 'Helicopter backcountry zones, 3D ghost racer & post-run Carv-style edge-symmetry AI coach.', price: 19.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_mindwave_premium: { key: 'app_mindwave_premium', group: 'apps_premium', name: 'MindWave Premium (Biofeedback + Spatial Studio)', description: 'Unlimited multi-layer stem mixer, spatial head-tracking gyro audio & HRV biofeedback sync.', price: 19.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_interstellar_premium: { key: 'app_interstellar_premium', group: 'apps_premium', name: 'Interstellar Premium (Fleet Admiral Pass)', description: '4,000 monthly Aether Credits, custom flagship GLSL shaders, priority galaxy seeds & co-op.', price: 24.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 4000 },

    // 4C. All 15 Standalone App — ENTERPRISE Plans (15+ Seats / Dedicated VPC / B2B SLA)
    app_sentaient_enterprise: { key: 'app_sentaient_enterprise', group: 'apps_enterprise', name: 'sentaient.com Hub Enterprise', description: 'Unlimited seats, custom 3D worlds, SAML SSO, dedicated AI architect & 99.99% SLA.', price: 1497, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_matrix_enterprise: { key: 'app_matrix_enterprise', group: 'apps_enterprise', name: 'Matrix Enterprise (20+ Seats & Dedicated VPC)', description: '20+ seats, private self-hosted/VPC runners, SAML/SCIM, custom compliance packs & SLA.', price: 699, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_autopilot_enterprise: { key: 'app_autopilot_enterprise', group: 'apps_enterprise', name: 'AutoPilot Enterprise (Agency / Multi-Brand)', description: '20+ seats, unlimited client brands, white-label client portal, custom API & dedicated SLA.', price: 499, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_fantasy_quant_enterprise: { key: 'app_fantasy_quant_enterprise', group: 'apps_enterprise', name: 'FantasyQuant Enterprise (Trading Syndicate)', description: '15+ seats, raw WebSocket odds/sim API, custom sharp book weights & dedicated compute.', price: 349, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_pyramid_enterprise: { key: 'app_pyramid_enterprise', group: 'apps_enterprise', name: 'Pyramid Enterprise (Multi-Subsidiary Holdings)', description: '20+ seats, NetSuite/SAP/Salesforce sync, tenant RLS isolation, cryptographic approvals & SLA.', price: 899, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_liquid_enterprise: { key: 'app_liquid_enterprise', group: 'apps_enterprise', name: 'Liquid Enterprise (CPA Firm / Crypto Fund)', description: '20+ seats, unlimited client entities, VDR investor audit portal, SOC2 & custom ERP sync.', price: 399, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_contango_enterprise: { key: 'app_contango_enterprise', group: 'apps_enterprise', name: 'Contango Enterprise (Prop Desk / Hedge Fund)', description: '15+ seats, dedicated Go+Python cluster, FIX/IBKR institutional routing & custom tick store.', price: 799, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_icebreaker_enterprise: { key: 'app_icebreaker_enterprise', group: 'apps_enterprise', name: 'Icebreaker Enterprise (Multi-Venue Hospitality)', description: 'Up to 10 venue locations, rotating QR perk POS sync, foot-traffic dwell ROI & Stripe Connect.', price: 149, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_maya_enterprise: { key: 'app_maya_enterprise', group: 'apps_enterprise', name: 'Maya Enterprise (White-Label Brand Avatar)', description: 'Embeddable 3D WebRTC sales/support avatar, 5,000 voice mins, CRM sync & zero-retention SLA.', price: 249, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_legaleagle_enterprise: { key: 'app_legaleagle_enterprise', group: 'apps_enterprise', name: 'Legal Eagle Enterprise (Law Firm / GC Vault)', description: '20+ seats, Zero-Retention Ephemeral Vault, SSO/SAML, custom CLM API & counsel escalation.', price: 599, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_lightspeed_enterprise: { key: 'app_lightspeed_enterprise', group: 'apps_enterprise', name: 'LightSpeed Enterprise (Multi-Cloud SRE)', description: '20+ seats, AWS/GCP/Bare-Metal org-wide FinOps, KMS/mTLS rotation, WAF & 99.99% SLA.', price: 699, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_sphinx_enterprise: { key: 'app_sphinx_enterprise', group: 'apps_enterprise', name: 'Sphinx Enterprise (SOC / Defense Command)', description: '20+ seats, compartmentalized clearance RLS, WebAuthn hardware locks, SOAR & on-prem option.', price: 799, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_elevate_enterprise: { key: 'app_elevate_enterprise', group: 'apps_enterprise', name: 'Elevate Enterprise (Ski/Board Academy & Resort)', description: 'Up to 25 riders/coaches, team telemetry dashboard, custom resort trail branding & slalom gates.', price: 129, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_mindwave_enterprise: { key: 'app_mindwave_enterprise', group: 'apps_enterprise', name: 'MindWave Enterprise (Corporate Team Wellness)', description: 'Up to 25 seats, anonymized team focus/burnout telemetry, SSO & Slack circadian focus blocks.', price: 149, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_interstellar_enterprise: { key: 'app_interstellar_enterprise', group: 'apps_enterprise', name: 'Interstellar Enterprise (Guild Dedicated Galaxy)', description: 'Up to 50 alliance members, private persistent galaxy server, custom faction rules & 20k credits.', price: 99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 20000 },
  };
}

export function loadCatalog() {
  const defaults = getDefaultCatalog();
  if (!fs.existsSync(CATALOG_FILE)) {
    fs.writeFileSync(CATALOG_FILE, JSON.stringify(defaults, null, 2));
    return defaults;
  }
  try {
    const saved = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
    const merged = { ...defaults };
    for (const [k, item] of Object.entries(saved || {})) {
      if (!defaults[k] || item?.updatedAt || item?.stripePriceId) {
        merged[k] = { ...(defaults[k] || {}), ...item };
      }
    }
    return merged;
  } catch {
    return defaults;
  }
}

export function saveCatalog(catalog) {
  fs.writeFileSync(CATALOG_FILE, JSON.stringify(catalog, null, 2));
  return catalog;
}

export function upsertCatalogItem(input) {
  if (!input || !input.key) throw new Error('Missing item key');
  const cleanKey = String(input.key).trim().replace(/[^A-Za-z0-9_-]/g, '_');
  const numericPrice = Number(input.price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    throw new Error('Price must be a positive dollar amount');
  }
  const mode = input.mode === 'subscription' ? 'subscription' : 'payment';
  const interval = mode === 'subscription' ? (input.interval === 'year' ? 'year' : 'month') : null;

  const currentCatalog = loadCatalog();
  const prev = currentCatalog[cleanKey] || {};
  const priceChanged =
    prev.price !== numericPrice ||
    prev.mode !== mode ||
    prev.interval !== interval ||
    prev.currency !== (input.currency || prev.currency || 'usd');

  const updatedItem = {
    ...prev,
    key: cleanKey,
    group: input.group || prev.group || 'custom',
    name: String(input.name || prev.name || cleanKey).trim(),
    description: String(input.description ?? prev.description ?? '').trim(),
    price: Math.round(numericPrice * 100) / 100,
    currency: (input.currency || prev.currency || 'usd').toLowerCase(),
    mode,
    interval,
    credits: Number(input.credits ?? prev.credits ?? 0) || 0,
    needsStripeSync: prev.stripePriceId ? priceChanged || Boolean(prev.needsStripeSync) : true,
    updatedAt: new Date().toISOString(),
  };

  const nextCatalog = { ...currentCatalog, [cleanKey]: updatedItem };
  saveCatalog(nextCatalog);
  return { item: updatedItem, catalog: nextCatalog };
}

export async function getStripeStatus() {
  const { secretKey, publishableKey, webhookSecret } = resolveStripeKeys();
  if (!secretKey) {
    return {
      configured: false,
      livemode: false,
      maskedSecretKey: '',
      publishableKey: publishableKey || '',
      hasWebhookSecret: Boolean(webhookSecret),
      accountId: null,
      businessName: null,
    };
  }

  try {
    const stripe = getStripeClient(secretKey);
    const acct = await stripe.accounts.retrieve();
    return {
      configured: true,
      livemode: secretKey.startsWith('sk_live_'),
      maskedSecretKey: maskKey(secretKey),
      publishableKey: publishableKey || '',
      hasWebhookSecret: Boolean(webhookSecret),
      accountId: acct.id,
      businessName: acct.business_profile?.name || acct.settings?.dashboard?.display_name || acct.email || acct.id,
    };
  } catch (err) {
    return {
      configured: false,
      livemode: secretKey.startsWith('sk_live_'),
      maskedSecretKey: maskKey(secretKey),
      publishableKey: publishableKey || '',
      hasWebhookSecret: Boolean(webhookSecret),
      error: err.message,
    };
  }
}

export async function saveStripeCredentials({ secretKey, publishableKey, webhookSecret }) {
  const trimmedSecret = (secretKey || '').trim();
  if (!/^sk_(test|live)_[A-Za-z0-9]+/.test(trimmedSecret)) {
    throw new Error('Invalid Stripe Secret Key. Must start with sk_test_ or sk_live_.');
  }

  // Validate against live Stripe API before persisting
  const testClient = new Stripe(trimmedSecret);
  const acct = await testClient.accounts.retrieve();

  const existingLocal = parseEnvFile(LOCAL_ENV_FILE);
  const nextLocal = {
    ...existingLocal,
    STRIPE_SECRET_KEY: trimmedSecret,
  };
  if (publishableKey && /^pk_(test|live)_[A-Za-z0-9]+/.test(publishableKey.trim())) {
    nextLocal.VITE_STRIPE_PUBLISHABLE_KEY = publishableKey.trim();
    process.env.VITE_STRIPE_PUBLISHABLE_KEY = publishableKey.trim();
  }
  if (webhookSecret && webhookSecret.trim().startsWith('whsec_')) {
    nextLocal.STRIPE_WEBHOOK_SECRET = webhookSecret.trim();
    process.env.STRIPE_WEBHOOK_SECRET = webhookSecret.trim();
  }
  process.env.STRIPE_SECRET_KEY = trimmedSecret;

  const serialized = Object.entries(nextLocal)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n';
  fs.writeFileSync(LOCAL_ENV_FILE, serialized, { mode: 0o600 });

  return {
    configured: true,
    livemode: trimmedSecret.startsWith('sk_live_'),
    accountId: acct.id,
    businessName: acct.business_profile?.name || acct.settings?.dashboard?.display_name || acct.email || acct.id,
    maskedSecretKey: maskKey(trimmedSecret),
  };
}

export async function syncItemWithStripe(key, originUrl = 'https://sentaient.com') {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error('Stripe Secret Key is not configured. Enter your sk_test_ or sk_live_ key above first.');
  }

  const catalog = loadCatalog();
  const item = catalog[key];
  if (!item) throw new Error(`Catalog SKU "${key}" not found.`);

  let productId = item.stripeProductId;
  if (productId) {
    try {
      await stripe.products.update(productId, {
        name: item.name,
        description: item.description || undefined,
        metadata: { sentaientKey: item.key, group: item.group || 'general' },
      });
    } catch {
      productId = null;
    }
  }

  if (!productId) {
    const product = await stripe.products.create({
      name: item.name,
      description: item.description || undefined,
      metadata: { sentaientKey: item.key, group: item.group || 'general' },
    });
    productId = product.id;
  }

  const unitAmount = Math.round(Number(item.price) * 100);
  const pricePayload = {
    product: productId,
    unit_amount: unitAmount,
    currency: item.currency || 'usd',
    metadata: { sentaientKey: item.key, credits: String(item.credits || 0) },
  };
  if (item.mode === 'subscription') {
    pricePayload.recurring = { interval: item.interval === 'year' ? 'year' : 'month' };
  }

  const createdPrice = await stripe.prices.create(pricePayload);

  // Deactivate superseded price so old prices cannot be accidentally billed
  if (item.stripePriceId && item.stripePriceId !== createdPrice.id) {
    try {
      await stripe.prices.update(item.stripePriceId, { active: false });
    } catch {}
  }

  // Provision a direct shareable buy.stripe.com Payment Link
  const cleanOrigin = originUrl.replace(/\/$/, '');
  const paymentLink = await stripe.paymentLinks.create({
    line_items: [{ price: createdPrice.id, quantity: 1 }],
    allow_promotion_codes: true,
    after_completion: {
      type: 'redirect',
      redirect: {
        url: `${cleanOrigin}/checkout-success?session_id={CHECKOUT_SESSION_ID}&product=${encodeURIComponent(item.key)}`,
      },
    },
    metadata: {
      sentaientKey: item.key,
      credits: String(item.credits || 0),
      type: item.key === 'proPilotMonthly' ? 'pro_pilot' : item.key,
    },
  });

  const syncedItem = {
    ...item,
    stripeProductId: productId,
    stripePriceId: createdPrice.id,
    paymentLinkId: paymentLink.id,
    paymentLinkUrl: paymentLink.url,
    needsStripeSync: false,
    lastSyncedAt: new Date().toISOString(),
  };

  const nextCatalog = { ...catalog, [key]: syncedItem };
  saveCatalog(nextCatalog);
  return { item: syncedItem, catalog: nextCatalog };
}

export async function syncAllWithStripe(originUrl = 'https://sentaient.com', groupFilter = null) {
  const catalog = loadCatalog();
  const keys = Object.keys(catalog).filter((k) => !groupFilter || catalog[k].group === groupFilter);
  const results = [];
  for (const k of keys) {
    const { item } = await syncItemWithStripe(k, originUrl);
    results.push(item);
  }
  return { syncedCount: results.length, catalog: loadCatalog() };
}

export function buildCheckoutSessionPayload(params, catalogInput = null, originUrl = 'https://sentaient.com') {
  const catalog = catalogInput || loadCatalog();
  const cleanOrigin = (originUrl || 'https://sentaient.com').replace(/\/$/, '');
  const quantity = Math.max(1, Number(params.quantity) || 1);

  const item = params.productKey ? catalog[params.productKey] : null;
  const customAmount = params.amountDollars !== undefined && params.amountDollars !== null ? Number(params.amountDollars) : null;

  if (!item && (!customAmount || customAmount <= 0)) {
    throw new Error(`Unknown productKey "${params.productKey || ''}" and no valid amountDollars provided.`);
  }

  const effectiveMode =
    params.mode === 'subscription' || (!params.mode && item?.mode === 'subscription')
      ? 'subscription'
      : 'payment';
  const effectiveInterval =
    params.interval === 'year' || item?.interval === 'year' ? 'year' : 'month';
  const effectivePrice = customAmount && customAmount > 0 ? customAmount : Number(item.price);
  const effectiveCurrency = (params.currency || item?.currency || 'usd').toLowerCase();
  const effectiveName = params.name || item?.name || 'sentAIent Order';
  const effectiveDesc = params.description || item?.description || undefined;

  const canUseSyncedPriceId =
    Boolean(item?.stripePriceId) &&
    !item.needsStripeSync &&
    (!customAmount || Math.abs(customAmount - Number(item.price)) < 0.005) &&
    effectiveMode === item.mode;

  const lineItem = canUseSyncedPriceId
    ? { price: item.stripePriceId, quantity }
    : {
        price_data: {
          currency: effectiveCurrency,
          unit_amount: Math.round(effectivePrice * 100),
          product_data: {
            name: effectiveName,
            ...(effectiveDesc ? { description: effectiveDesc } : {}),
          },
          ...(effectiveMode === 'subscription' ? { recurring: { interval: effectiveInterval } } : {}),
        },
        quantity,
      };

  const successPath = params.successPath || '/checkout-success';
  const cancelPath = params.cancelPath || '/pricing';
  const joinChar = successPath.includes('?') ? '&' : '?';

  const metadata = {
    productKey: params.productKey || 'custom_order',
    ...(item?.credits ? { credits: String(item.credits) } : {}),
    ...(params.productKey === 'proPilotMonthly' ? { type: 'pro_pilot', proPilot: 'true' } : {}),
    ...(params.productKey === 'aiCompanionMonthly' ? { type: 'ai_companion', isAiCompanionActive: 'true' } : {}),
    ...(params.metadata || {}),
  };

  const sessionPayload = {
    mode: effectiveMode,
    line_items: [lineItem],
    allow_promotion_codes: true,
    billing_address_collection: effectiveMode === 'subscription' ? 'required' : 'auto',
    success_url: `${cleanOrigin}${successPath}${joinChar}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${cleanOrigin}${cancelPath}`,
    metadata,
  };

  if (params.clientReferenceId) {
    sessionPayload.client_reference_id = String(params.clientReferenceId);
  }
  if (params.customerEmail && params.customerEmail.includes('@')) {
    sessionPayload.customer_email = String(params.customerEmail).trim();
  }

  return sessionPayload;
}

export async function createCheckoutSession(params, originUrl = 'https://sentaient.com') {
  const catalog = loadCatalog();
  const item = params.productKey ? catalog[params.productKey] : null;
  const stripe = getStripeClient();

  if (!stripe) {
    // If a pre-synced Stripe Payment Link exists on the item, we can still redirect directly to it
    if (item?.paymentLinkUrl) {
      return {
        ok: true,
        url: item.paymentLinkUrl,
        sessionId: item.paymentLinkId || 'plink',
        via: 'payment_link',
      };
    }
    throw new Error(
      'Stripe API key not configured yet. Open Matrix -> Stripe Price & Link Studio and enter your Stripe Secret Key (sk_test_... or sk_live_...) to activate live checkout.'
    );
  }

  const payload = buildCheckoutSessionPayload(params, catalog, originUrl);
  const session = await stripe.checkout.sessions.create(payload);
  return {
    ok: true,
    url: session.url,
    sessionId: session.id,
    via: 'checkout_session',
  };
}

export async function verifyCheckoutSession(sessionId) {
  if (!sessionId || !sessionId.startsWith('cs_')) {
    throw new Error('Invalid Stripe session_id');
  }
  const stripe = getStripeClient();
  if (!stripe) {
    return { verified: false, reason: 'Stripe key not configured on server' };
  }
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['line_items'],
  });
  const firstItem = session.line_items?.data?.[0];
  return {
    verified: true,
    id: session.id,
    status: session.status,
    paymentStatus: session.payment_status,
    amountTotalDollars: typeof session.amount_total === 'number' ? session.amount_total / 100 : null,
    currency: (session.currency || 'usd').toUpperCase(),
    customerEmail: session.customer_details?.email || session.customer_email || null,
    productName: firstItem?.description || session.metadata?.productKey || 'sentAIent Order',
    metadata: session.metadata || {},
  };
}
