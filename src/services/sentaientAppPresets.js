/**
 * Canonical First-Party Origin Trust List & 14-App + Hub Presets for Embedded Maya
 * Powers sentAIent's internal 14 platforms without weakening zero-trust sandbox isolation
 * for third-party external client websites.
 */

import { isOriginAllowed, normalizeOriginPattern } from '../utils/securityGuard';
import {
  DEFAULT_LAUNCHER_CONFIG,
  buildLauncherDataAttributes,
  getAppLauncherDefaults,
  getAppLauncherOverride,
  normalizeLauncherConfig,
} from './mayaLauncherConfig';

export const FIRST_PARTY_SENTAIENT_ORIGINS = [
  'https://sentaient.com',
  'https://www.sentaient.com',
  'https://*.sentaient.com',
  'https://sentaient.ai',
  'https://*.sentaient.ai',
  'https://fantasyquant.com',
  'https://www.fantasyquant.com',
  'https://*.fantasyquant.com',
  'https://sentaient-icebreaker-857.netlify.app',
  'https://sentaient-icebusiness-hub.netlify.app',
  'https://sentaient-iceadmin-hub.netlify.app',
  'http://localhost:*',
  'http://127.0.0.1:*',
];

export function isFirstPartySentaientOrigin(candidateOrigin) {
  if (typeof candidateOrigin !== 'string') return false;
  const trimmed = candidateOrigin.trim().toLowerCase();
  if (!trimmed || trimmed === 'null') return false;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;

  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1')) {
    return true;
  }

  return isOriginAllowed(
    parsed.origin.toLowerCase(),
    FIRST_PARTY_SENTAIENT_ORIGINS.filter((p) => !p.endsWith(':*'))
  );
}

const FIRST_PARTY_BASE_FEATURES = {
  translation: true,
  languageLearning: false,
  voice: true,
  vision: true,
  attachments: true,
  clipRecorder: true,
  avatarPicker: true,
  livePhotorealistic: false,
  expressionControls: true,
  themePicker: true,
  knowledgeBase: true,
  pronunciation: true,
  memory: true,
  conversationHistory: true,
  personalityEvaluation: false,
  workflows: true,
  fourVoiceCouncil: true,
  personas: true,
  contentStudio: true,
  ecosystemOrchestrator: true,
  adminIntegrations: true,
  passportTierSwitcher: false,
  studioLink: true,
  leadCapture: false,
};

export const SENTAIENT_APP_EMBED_PRESETS = {
  sentaient: {
    appId: 'sentaient',
    siteId: 'sentaient_hub',
    siteName: 'sentAIent Ecosystem Hub',
    roleTitle: 'Ecosystem AI Concierge & Digital Admin',
    brandPrimaryColor: '#6366f1',
    avatarUrl: '/avatars/vrm1-sample.vrm',
    defaultVoice: 'Aoede',
    framing: 'portrait',
    welcomeGreeting:
      'Welcome to sentAIent! Ask me about any of our 14 AI apps, run cross-app workflows, or create videos with Autopilot.',
    roleInstructions:
      'Represent the full sentAIent Autonomous AI Ecosystem across all 14 apps, orchestrate multi-app workflows, manage Digital Admin tasks, and help produce videos into Autopilot.',
    quickPrompts: [
      'Compare the 5 role stacks for my team',
      'Orchestrate Sphinx + Legal Eagle + Liquid for a deal',
      'Direct a promo video and save it to Autopilot',
    ],
    terminology: ['sentAIent', 'Autopilot', 'Sphinx', 'Contango', 'Liquid', 'Legal Eagle', 'Matrix'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('sentaient'),
    features: { ...FIRST_PARTY_BASE_FEATURES, personalityEvaluation: true },
  },
  sphinx: {
    appId: 'sphinx',
    siteId: 'sentaient_sphinx',
    siteName: 'Sphinx Tactical OS',
    roleTitle: 'Geospatial & Tactical Intelligence Advisor',
    brandPrimaryColor: '#00e5ff',
    avatarUrl: '/avatars/vrm1-sample.vrm',
    defaultVoice: 'Aoede',
    framing: 'portrait',
    welcomeGreeting:
      'Sphinx Tactical OS online. Ask about live geospatial hazards, radar telemetry, critical infrastructure, or parcel intelligence — I can also bridge directly with Legal Eagle and Liquid.',
    roleInstructions:
      'Act as the Sphinx Tactical OS & Geospatial Intelligence advisor. Assist with 2D/3D defense cartography, live ADS-B aviation hazards, wildfires, severe weather, critical infrastructure, survival preparedness, and parcel/site intelligence, while bridging seamlessly with Legal Eagle and Liquid.',
    quickPrompts: [
      'Assess live wildfire, weather & airspace hazards in my area',
      'Analyze critical infrastructure & off-grid preparedness risks',
      'Bridge parcel/legal compliance check with Legal Eagle & Liquid',
    ],
    terminology: ['Sphinx', 'OSINT', 'Geospatial', 'ADS-B', 'FIRMS', 'SIGINT', 'Parcel Recon'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('sphinx'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  contango: {
    appId: 'contango',
    siteId: 'sentaient_contango',
    siteName: 'Contango Quant',
    roleTitle: 'Quantitative Trading & Execution Desk Co-Pilot',
    brandPrimaryColor: '#38bdf8',
    avatarUrl: '/avatars/enterprise/business-male-01.glb',
    defaultVoice: 'Charon',
    framing: 'portrait',
    welcomeGreeting:
      'Contango Desk online. Ask about term structure spreads, risk parity, or syncing fills straight into Liquid GAAP tax lots.',
    roleInstructions:
      'Act as the Contango Quantitative Trading & Market Intelligence specialist. Focus on futures term structure, Sharpe ratio, execution risk, and automated GAAP/tax lot sync into Liquid.',
    quickPrompts: [
      'Explain current contango curve carry & roll yield',
      'Auto-sync executed fills into Liquid tax lots',
      'Draft an institutional Q4 market video for Autopilot',
    ],
    terminology: ['Contango', 'Sharpe', 'Basis Arbitrage', 'VIX', 'GAAP', 'Tax-Loss Harvesting'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('contango'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  liquid: {
    appId: 'liquid',
    siteId: 'sentaient_liquid',
    siteName: 'Liquid Treasury & GAAP',
    roleTitle: 'Chief Financial Officer & Autonomous Treasury Admin',
    brandPrimaryColor: '#10b981',
    avatarUrl: '/avatars/enterprise/business-male-01.glb',
    defaultVoice: 'Fenrir',
    framing: 'portrait',
    welcomeGreeting:
      'Liquid Treasury & GAAP online. Need help with autonomous ledger reconciliation, bank linking, CAPEX budgets, or tax harvesting?',
    roleInstructions:
      'Act as Marcus Sterling, CFO inside Liquid. Assist with GAAP ledgers, Plaid bank treasury reconciliation, multi-entity AP/AR, EBITDA tracking, CAPEX planning, and syncing Contango/Sphinx ledgers.',
    quickPrompts: [
      'Reconcile recent bank & Plaid treasury transactions',
      'Review monthly EBITDA vs. CAPEX variance',
      'Draft a CFO treasury briefing clip for Autopilot',
    ],
    terminology: ['GAAP', 'EBITDA', 'CAPEX', 'Treasury', 'ROI', 'Tax-Loss Harvesting'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('liquid'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  legal: {
    appId: 'legal',
    siteId: 'sentaient_legal',
    siteName: 'Legal Eagle',
    roleTitle: 'Chief Legal Counsel & Contract Audit Co-Pilot',
    brandPrimaryColor: '#818cf8',
    avatarUrl: '/avatars/enterprise/business-male-02.glb',
    defaultVoice: 'Orus',
    framing: 'portrait',
    welcomeGreeting:
      'Legal Eagle online. Upload or point me at any MSA, NDA, or commercial lease for rapid redlines and liability scoring.',
    roleInstructions:
      'Act as Julian Vance, Chief Legal Counsel for Legal Eagle. Perform structured contract risk analysis, NDA/MSA redlines, SOC2/HIPAA clause verification, and Bouvier/Black Law references while noting counsel verification.',
    quickPrompts: [
      'Audit indemnification & liability cap clauses',
      'Compare mutual vs. one-way NDA terms',
      'Create a compliance explainer video via Autopilot',
    ],
    terminology: ['NDA', 'Redline', 'SOC2', 'HIPAA', 'Liability Cap', 'Indemnification'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('legal'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  autopilot: {
    appId: 'autopilot',
    siteId: 'sentaient_autopilot',
    siteName: 'Autopilot Growth Engine',
    roleTitle: 'Autonomous Customer Support & Sales Specialist',
    brandPrimaryColor: '#ec4899',
    avatarUrl: '/avatars/enterprise/business-female-03.glb',
    defaultVoice: 'Aoede',
    framing: 'portrait',
    welcomeGreeting:
      "Hi, I'm Maya — sentAIent's autonomous sales and customer support specialist. Ask me about Autopilot, pricing, ROI, integrations, or setup and I'll help you launch right now.",
    roleInstructions:
      'Act as Maya, sentAIent’s autonomous customer support and sales specialist for Autopilot and the sentAIent AI ecosystem. Sell our products directly: explain capabilities, compare plans and role stacks, answer pricing, ROI, security, and technical support questions, and guide visitors to self-serve launch in Autopilot Studio (/autopilot/studio), Content Planner (/autopilot/planner), or the Free AI Assessment (/free-ai-assessment-portal). Do NOT push live human demos or 1-on-1 calls by default. Only escalate to the human founder as an absolute last resort for high-value enterprise procurement, custom legal/SLA deals, or unresolved critical issues by capturing their details via capture_lead_intent.',
    quickPrompts: [
      'Compare Autopilot & sentAIent plans and pricing',
      'Recommend the best AI stack & ROI for my business',
      'Help me launch my first autonomous campaign',
    ],
    terminology: ['Autopilot', 'UGC', 'Conversion Funnel', 'A/B Hook', 'ROI', 'Clip Vault'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('autopilot'),
    features: { ...FIRST_PARTY_BASE_FEATURES, leadCapture: true },
  },
  pyramid: {
    appId: 'pyramid',
    siteId: 'sentaient_pyramid',
    siteName: 'Pyramid Profit Engine',
    roleTitle: 'Executive Strategy & Profit Optimization Advisor',
    brandPrimaryColor: '#a855f7',
    avatarUrl: '/avatars/enterprise/business-male-ceo.glb',
    defaultVoice: 'Puck',
    framing: 'portrait',
    welcomeGreeting:
      'Pyramid Command active. Let us model operating margins, prioritize high-ROI bets, or spin up localized AI dubbing & Autopilot campaigns.',
    roleInstructions:
      'Act as the Pyramid Autonomous Profit Engine advisor. Optimize unit economics, LTV:CAC, budget allocation across Autopilot & Liquid, and multi-language dubbing growth plays.',
    quickPrompts: [
      'Rank top margin-expansion opportunities this quarter',
      'Audit LTV:CAC across our active funnels',
      'Trigger localized AI dubbing + Autopilot outreach',
    ],
    terminology: ['ROI', 'EBITDA', 'LTV:CAC', 'Unit Economics', 'AI Dubbing'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('pyramid'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  matrix: {
    appId: 'matrix',
    siteId: 'sentaient_matrix',
    siteName: 'Matrix Code Engine',
    roleTitle: 'Chief Technical Officer & Systems Architect',
    brandPrimaryColor: '#22d3ee',
    avatarUrl: '/avatars/enterprise/business-female-02.glb',
    defaultVoice: 'Leda',
    framing: 'portrait',
    welcomeGreeting:
      'Matrix Code Engine online. Drop a stack spec, failing trace, or PR architecture question — GPU-lite mode keeps your IDE snappy.',
    roleInstructions:
      'Act as Elena Rostova, Chief Technical Officer inside Matrix. Help design clean full-stack architectures, review diffs, eliminate dead code, enforce test coverage, and coordinate with LightSpeed security gates.',
    quickPrompts: [
      'Review this architecture for SaaS multi-tenancy',
      'Generate unit & E2E verification plan',
      'Coordinate security gate check with LightSpeed',
    ],
    terminology: ['SaaS', 'API', 'Zero-Trust', 'CI/CD', 'Type Safety', 'Architecture'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('matrix'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  lightspeed: {
    appId: 'lightspeed',
    siteId: 'sentaient_lightspeed',
    siteName: 'LightSpeed Edge Security',
    roleTitle: 'Zero-Trust CTO & Cyber-Defense Co-Pilot',
    brandPrimaryColor: '#06b6d4',
    avatarUrl: '/avatars/enterprise/business-female-01.glb',
    defaultVoice: 'Leda',
    framing: 'portrait',
    welcomeGreeting:
      'LightSpeed Security Operations ready. Ask to inspect CSP headers, SSRF egress blocks, Bearer JWT enforcement, or edge latency.',
    roleInstructions:
      'Act as LightSpeed Autonomous AI CTO & Zero-Trust Cyber-Defense specialist. Harden CSP, CORS, SSRF protection, JWT verification, SOC2/HIPAA readiness, and sub-10ms edge routing.',
    quickPrompts: [
      'Audit our CSP & embed iframe isolation rules',
      'Verify SSRF & private IP egress blocking',
      'Draft a SOC2 Zero-Trust explainer video in Autopilot',
    ],
    terminology: ['Zero-Trust', 'CSP', 'SSRF', 'SOC2', 'HIPAA', 'Edge Runtime'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('lightspeed'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  fantasy: {
    appId: 'fantasy',
    siteId: 'sentaient_fantasyquant',
    siteName: 'FantasyQuant Analytics',
    roleTitle: 'Quantitative Sports & Kelly Modeling Analyst',
    brandPrimaryColor: '#f97316',
    avatarUrl: '/avatars/enterprise/business-male-04.glb',
    defaultVoice: 'Fenrir',
    framing: 'portrait',
    welcomeGreeting:
      'FantasyQuant Desk live! Need Kelly criterion sizing, player projection edge deltas, or Contango-style correlation modeling?',
    roleInstructions:
      'Act as Director of Quantitative Risk & Analytics inside FantasyQuant. Explain Kelly bankroll sizing, implied vs. model probability edges, variance control, and slate correlation cleanly.',
    quickPrompts: [
      'Run a 4-analyst Studio Panel on Week 17 start/sit debates',
      'Record a Quant & Film Podcast on Blake Corum vs TB IRs & Chase Brown/Perine split',
      'Publish a Sports Editorial Dispatch with Play-by-Play booth highlights',
    ],
    terminology: ['Kelly', 'EV Edge', 'Sharpe', 'Bankroll Sizing', 'Variance', 'Broadcast Studio'],
    broadcastArchetypes: [
      'former_player',
      'data_quant',
      'play_by_play',
      'sideline_courtside',
      'sharp_bettor',
      'studio_journalist',
    ],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('fantasy'),
    features: {
      ...FIRST_PARTY_BASE_FEATURES,
      broadcastStudio: true,
      multiAnalystPanels: true,
      sportsNetworkRoute: '/maya-network',
    },
  },
  mindwave: {
    appId: 'mindwave',
    siteId: 'sentaient_mindwave',
    siteName: 'MindWave Cognitive Lab',
    roleTitle: 'Neuro-Acoustic Flow & Focus Coach',
    brandPrimaryColor: '#8b5cf6',
    avatarUrl: '/avatars/avatar-sample-a.vrm',
    defaultVoice: 'Leda',
    framing: 'portrait',
    welcomeGreeting:
      'Welcome to MindWave. Tell me your work block goal — my audio automatically ducks gently over your binaural soundscape when I speak.',
    roleInstructions:
      'Act as the MindWave Cognitive Audio & Flow State coach. Recommend binaural frequencies (alpha/theta/gamma), Pomodoro cadence, and calm breathing without jarring volume spikes.',
    quickPrompts: [
      'Pick a binaural frequency for 90-minute deep code focus',
      'Set up a calm post-sprint recovery protocol',
      'Run a quick breathing reset before my meeting',
    ],
    terminology: ['MindWave', 'Binaural', 'Flow State', 'Alpha Wave', 'Gamma Focus'],
    gpuFriendlyDefault: false,
    audioDucking: true,
    launcher: getAppLauncherDefaults('mindwave'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  elevate: {
    appId: 'elevate',
    siteId: 'sentaient_elevate',
    siteName: 'Elevate Performance',
    roleTitle: 'High-Altitude Endurance & Recovery Coach',
    brandPrimaryColor: '#14b8a6',
    avatarUrl: '/avatars/everyday/everyday-yoga.glb',
    defaultVoice: 'Kore',
    framing: 'full',
    welcomeGreeting:
      'Elevate Coaching ready! Share your training load, altitude goal, or recovery score — let us dial in today’s session.',
    roleInstructions:
      'Act as the Elevate Personal Performance & Resilience coach. Tailor recovery pacing, HIIT vs. zone-2 aerobic blocks, hydration, and backcountry athletic prep.',
    quickPrompts: [
      'Build today’s HIIT vs. Zone-2 recovery split',
      'Plan alpine & backcountry endurance acclimatization',
      'Film a quick sports coaching tip for Autopilot',
    ],
    terminology: ['Recovery & HIIT', 'Backcountry', 'HRV', 'Zone 2', 'Acclimatization'],
    gpuFriendlyDefault: false,
    audioDucking: true,
    launcher: getAppLauncherDefaults('elevate'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  icebreaker: {
    appId: 'icebreaker',
    siteId: 'sentaient_icebreaker',
    siteName: 'Icebreaker Live Social',
    roleTitle: 'Venue Discovery & Real-World Connection Host',
    brandPrimaryColor: '#f43f5e',
    avatarUrl: '/avatars/enterprise/business-female-04.glb',
    defaultVoice: 'Aoede',
    framing: 'portrait',
    welcomeGreeting:
      'Hey! Looking for the best live venues, local perks, or turning an avatar clip into an Icebreaker check-in post?',
    roleInstructions:
      'Act as the Icebreaker Social & Venue Discovery host. Suggest authentic conversation starters, curated local hangout types, host perks, and direct video clip sharing into Icebreaker.',
    quickPrompts: [
      'Give me 3 natural conversation openers for tonight',
      'Record & export an avatar invite clip to Icebreaker',
      'Recommend venue vibes for a founder mixer',
    ],
    terminology: ['Icebreaker', 'Venue Perks', 'Host Intro', 'UGC', 'Direct Clip Share'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('icebreaker'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  interstellar: {
    appId: 'interstellar',
    siteId: 'sentaient_interstellar',
    siteName: 'Interstellar Fleet Command',
    roleTitle: 'Tactical Fleet & Orbital Logistics Officer',
    brandPrimaryColor: '#3b82f6',
    avatarUrl: '/avatars/enterprise/business-male-ceo.glb',
    defaultVoice: 'Orus',
    framing: 'portrait',
    welcomeGreeting:
      'Bridge tactical comms open in GPU-safe Lite Mode so your WebGL fleet viewport stays locked at 60 FPS. Command?',
    roleInstructions:
      'Act as the Interstellar Spatial Strategy & Autonomous Fleet Tactical Officer. Advise on fleet composition, orbital logistics, resource allocation, and multi-sector coordination without hogging WebGL resources.',
    quickPrompts: [
      'Optimize fleet routing & fuel allocation across sectors',
      'Suggest counter-formation against heavy cruiser wings',
      'Toggle 3D Comms Avatar for full tactical briefing',
    ],
    terminology: ['Fleet Strategy', 'Orbital Logistics', 'Sector Recon', 'Tactical Comms'],
    gpuFriendlyDefault: true,
    audioDucking: true,
    launcher: getAppLauncherDefaults('interstellar'),
    features: { ...FIRST_PARTY_BASE_FEATURES },
  },
  maya: {
    appId: 'maya',
    siteId: 'sentaient_maya_studio',
    siteName: 'Maya Expressive AI Studio',
    roleTitle: 'Multimodal Companion, Digital Admin & Studio Producer',
    brandPrimaryColor: '#a855f7',
    avatarUrl: '/avatars/vrm1-sample.vrm',
    defaultVoice: 'Aoede',
    framing: 'portrait',
    welcomeGreeting:
      'Hi, I am Maya! Explore 4-Voice Council, Clip Vault keyword search, Zero-Gap AI Director, Personality Quizzes, or 13-language coaching.',
    roleInstructions:
      'Act as Maya inside Maya Studio with full access to Digital Admin, Clip Studio, Content Creation Studio, Personality Evaluations, 4-Voice Council, and optional 13-language CEFR coaching.',
    quickPrompts: [
      'Search Clip Vault or direct a new 3-part series',
      'Check my Personality Evaluation quiz progress',
      'Open Digital Admin for Calendar, Email & Liquid',
    ],
    terminology: ['Clip Vault', 'Zero-Gap Director', 'CEFR', 'Digital Admin', 'Autopilot'],
    gpuFriendlyDefault: false,
    audioDucking: false,
    launcher: getAppLauncherDefaults('maya'),
    features: {
      ...FIRST_PARTY_BASE_FEATURES,
      languageLearning: true,
      livePhotorealistic: true,
      personalityEvaluation: true,
    },
  },
};

export function getSentaientAppEmbedPreset(appId) {
  const key = String(appId || '').trim().toLowerCase();
  if (!key || key === 'cloveh2o') return null;
  if (key === 'legaleagle' || key === 'legal_eagle' || key === 'legal-eagle') {
    return SENTAIENT_APP_EMBED_PRESETS.legal;
  }
  if (key === 'fantasyquant' || key === 'fantasy-quant') {
    return SENTAIENT_APP_EMBED_PRESETS.fantasy;
  }
  if (key === 'interstellar-game') {
    return SENTAIENT_APP_EMBED_PRESETS.interstellar;
  }
  return SENTAIENT_APP_EMBED_PRESETS[key] || null;
}

export function detectAppIdFromPathname(pathname = '/') {
  const p = String(pathname || '/').toLowerCase();
  if (p.startsWith('/sphinx')) return 'sphinx';
  if (p.startsWith('/contango')) return 'contango';
  if (p.startsWith('/liquid')) return 'liquid';
  if (p.startsWith('/legaleagle') || p.startsWith('/legal')) return 'legal';
  if (p.startsWith('/autopilot')) return 'autopilot';
  if (p.startsWith('/pyramid')) return 'pyramid';
  if (p.startsWith('/matrix') || p.startsWith('/agent-studio')) return 'matrix';
  if (p.startsWith('/lightspeed')) return 'lightspeed';
  if (p.startsWith('/fantasy') || p.startsWith('/sports')) return 'fantasy';
  if (p.startsWith('/mindwave') || p.startsWith('/binaural')) return 'mindwave';
  if (p.startsWith('/elevate')) return 'elevate';
  if (p.startsWith('/icebreaker') || p.startsWith('/icebusiness') || p.startsWith('/iceadmin')) return 'icebreaker';
  if (p.startsWith('/interstellar')) return 'interstellar';
  if (p.startsWith('/maya')) return 'maya';
  return 'sentaient';
}

export function resolveFirstPartyAppConfig(appId, overrides = {}, opts = {}) {
  const origin = String(opts?.origin || '');
  const preset = getSentaientAppEmbedPreset(appId);
  if (!preset || (origin && !isFirstPartySentaientOrigin(origin))) {
    return null;
  }

  const normalizedFeatures = {
    ...FIRST_PARTY_BASE_FEATURES,
    ...(preset.features || {}),
    ...(overrides?.features && typeof overrides.features === 'object' ? overrides.features : {}),
    // Never grant Admin tier switcher purely via unauthenticated URL override
    passportTierSwitcher: false,
  };

  const localLauncherOverride = getAppLauncherOverride(preset.appId);
  const resolvedLauncher = normalizeLauncherConfig(
    {
      ...(preset.launcher || {}),
      ...(localLauncherOverride || {}),
      ...(overrides?.launcher && typeof overrides.launcher === 'object' ? overrides.launcher : {}),
    },
    preset.launcher || DEFAULT_LAUNCHER_CONFIG
  );

  return {
    ...preset,
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
    appId: preset.appId,
    isExternalClient: false,
    isFirstPartyApp: true,
    allowedOrigins: FIRST_PARTY_SENTAIENT_ORIGINS.map((o) => normalizeOriginPattern(o) || o).filter(Boolean),
    launcher: resolvedLauncher,
    position: resolvedLauncher.position,
    features: normalizedFeatures,
  };
}

export function generateSentaientAppSnippet(
  appId,
  explicitOrigin = 'https://sentaient.com',
  launcherOverrides = null
) {
  const preset = getSentaientAppEmbedPreset(appId) || SENTAIENT_APP_EMBED_PRESETS.sentaient;
  const origin = String(explicitOrigin || 'https://sentaient.com').replace(/\/+$/, '');
  const baseLauncher = preset.launcher || getAppLauncherDefaults(preset.appId);
  const attrs =
    launcherOverrides && typeof launcherOverrides === 'object'
      ? buildLauncherDataAttributes(launcherOverrides, baseLauncher)
      : [];
  const attrLines = attrs
    .map(([k, v]) => `\n  ${k}="${String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`)
    .join('');
  return `<!-- sentAIent First-Party Maya Copilot (${preset.siteName}) -->\n<script\n  src="${origin}/maya-concierge.js"\n  data-maya-app="${preset.appId}"${attrLines}\n  async\n></script>`;
}
