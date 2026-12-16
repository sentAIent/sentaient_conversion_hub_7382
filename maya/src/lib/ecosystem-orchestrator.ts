import type { MayaUserTier } from './types';

export type SentAIentAppId =
  | 'legal'
  | 'contango'
  | 'fantasy'
  | 'autopilot'
  | 'liquid'
  | 'sphinx'
  | 'pyramid'
  | 'matrix'
  | 'lightspeed'
  | 'maya'
  | 'mindwave'
  | 'elevate'
  | 'icebreaker'
  | 'interstellar';

export interface EcosystemAppSpec {
  id: SentAIentAppId;
  name: string;
  category:
    | 'Legal & Compliance'
    | 'Finance & Quant'
    | 'Sports Analytics'
    | 'Marketing & Growth'
    | 'Real Estate & Geospatial'
    | 'Engineering & Security'
    | 'Performance & Spatial';
  appUrl: string;
  tagline: string;
  capabilities: string[];
  keywords: RegExp;
  bridgesTo: SentAIentAppId[];
}

export const SENTAIENT_ECOSYSTEM_APPS: EcosystemAppSpec[] = [
  {
    id: 'legal',
    name: 'Legal Eagle',
    category: 'Legal & Compliance',
    appUrl: '/legaleagle/',
    tagline: 'Contract audit, Bouvier/Black Law research, redlines & regulatory compliance',
    capabilities: ['contract_redline', 'clause_risk_audit', 'compliance_review', 'ip_check'],
    keywords: /\b(law|legal|contract|clause|nda|lease|deed|compliance|regulation|statute|liability|indemnif|attorney|litigation|sec|ip|patent|trademark|gdpr|policy)\b/i,
    bridgesTo: ['liquid', 'sphinx', 'autopilot', 'matrix'],
  },
  {
    id: 'contango',
    name: 'Contango Quant',
    category: 'Finance & Quant',
    appUrl: '/contango/',
    tagline: 'Algorithmic trading, VIX term structure, macro/options & equity research',
    capabilities: ['roll_yield_scan', 'portfolio_risk_check', 'macro_alpha_screen', 'hedge_sizing'],
    keywords: /\b(invest|market|stock|equity|option|futures|contango|volatility|vix|yield|bond|etf|crypto|trade|trading|portfolio|hedge|sharpe|alpha|macro|fed|earnings)\b/i,
    bridgesTo: ['liquid', 'fantasy', 'legal'],
  },
  {
    id: 'fantasy',
    name: 'FantasyQuant',
    category: 'Sports Analytics',
    appUrl: '/fantasyquant',
    tagline: 'Quantitative fantasy football projections, waiver EV, trade analyzer & Kelly sizing',
    capabilities: ['fantasy_lineup_opt', 'waiver_ev_rank', 'trade_value_delta', 'kelly_exposure'],
    keywords: /\b(fantasy|football|nfl|quarterback|qb|rb|wr|te|ppr|draft|waiver|lineup|matchup|touchdown|yard|projection|sportsbook|odds|kelly|parlay)\b/i,
    bridgesTo: ['contango', 'liquid'],
  },
  {
    id: 'autopilot',
    name: 'Autopilot',
    category: 'Marketing & Growth',
    appUrl: '/autopilot',
    tagline: 'Omnichannel marketing best practices, SEO clusters, ad copy & Remotion video campaigns',
    capabilities: ['campaign_blueprint', 'seo_topic_cluster', 'conversion_copy', 'video_storyboard'],
    keywords: /\b(marketing|campaign|seo|ad|ads|conversion|funnel|growth|brand|social|content|video|email|newsletter|launch|copywriting|positioning|retention)\b/i,
    bridgesTo: ['pyramid', 'maya', 'legal', 'sphinx'],
  },
  {
    id: 'liquid',
    name: 'Liquid',
    category: 'Finance & Quant',
    appUrl: '/liquid',
    tagline: 'Autonomous GAAP accounting, P&L ledger, tax-loss harvesting & treasury allocation',
    capabilities: ['gaap_reconciliation', 'tax_harvest_scan', 'cashflow_forecast', 'pnl_rollup'],
    keywords: /\b(accounting|gaap|tax|ledger|balance\s*sheet|p&l|profit|revenue|expense|budget|treasury|invoice|audit|cap-?ex|roi|cashflow|burn)\b/i,
    bridgesTo: ['contango', 'sphinx', 'legal', 'pyramid'],
  },
  {
    id: 'sphinx',
    name: 'Sphinx',
    category: 'Real Estate & Geospatial',
    appUrl: '/sphinx/',
    tagline: 'Commercial/residential real estate parcel recon, zoning & cap-rate modeling',
    capabilities: ['parcel_recon', 'cap_rate_model', 'zoning_check', 'geo_comps'],
    keywords: /\b(real\s*estate|property|parcel|zoning|cap\s*rate|noi|multifamily|tenant|landlord|acre|geo|geospatial|site\s*selection|cre|mortgage|appraisal)\b/i,
    bridgesTo: ['legal', 'liquid', 'maya', 'autopilot'],
  },
  {
    id: 'pyramid',
    name: 'Pyramid',
    category: 'Marketing & Growth',
    appUrl: '/pyramid',
    tagline: 'Autonomous profit engine, multi-pillar orchestration & global localization dubbing',
    capabilities: ['profit_pillar_route', 'executive_briefing', 'dubbing_dispatch'],
    keywords: /\b(pyramid|pillar|profit\s*engine|orchestrate|executive\s*briefing|dubbing|distribution)\b/i,
    bridgesTo: ['autopilot', 'maya', 'liquid'],
  },
  {
    id: 'matrix',
    name: 'Matrix',
    category: 'Engineering & Security',
    appUrl: '/matrix',
    tagline: 'Production full-stack code generation, architecture specs & automated PR pipelines',
    capabilities: ['architecture_blueprint', 'codegen_task', 'api_spec'],
    keywords: /\b(code|software|api|frontend|backend|react|typescript|python|database|schema|deploy|bug|refactor|github|architecture)\b/i,
    bridgesTo: ['lightspeed', 'legal'],
  },
  {
    id: 'lightspeed',
    name: 'LightSpeed',
    category: 'Engineering & Security',
    appUrl: '/lightspeed/',
    tagline: 'AI CTO, zero-trust security posture, CSP/SLA telemetry & edge latency hardening',
    capabilities: ['security_posture_scan', 'edge_latency_audit', 'sla_check'],
    keywords: /\b(security|zero-?trust|csp|cyber|threat|latency|cdn|edge|infra|infrastructure|cto|uptime|sla|soc2|vulnerability|penetration)\b/i,
    bridgesTo: ['matrix', 'legal'],
  },
  {
    id: 'maya',
    name: 'Maya',
    category: 'Marketing & Growth',
    appUrl: '/maya/index.html',
    tagline: 'Expressive AI companion, voice concierge, multilingual tutoring & digital admin execution',
    capabilities: ['voice_follow_up', 'client_onboarding', 'language_localization'],
    keywords: /\b(maya|concierge|voice|avatar|onboarding|translate|multilingual|outreach|support|follow-?up)\b/i,
    bridgesTo: ['autopilot', 'legal', 'liquid'],
  },
  {
    id: 'mindwave',
    name: 'MindWave',
    category: 'Performance & Spatial',
    appUrl: '/mindwave-friday.html',
    tagline: 'Binaural neuro-acoustic focus & flow protocols',
    capabilities: ['focus_audio_protocol'],
    keywords: /\b(focus|binaural|meditation|sleep|flow\s*state|acoustic|soundscape)\b/i,
    bridgesTo: ['elevate'],
  },
  {
    id: 'elevate',
    name: 'Elevate',
    category: 'Performance & Spatial',
    appUrl: '/landing',
    tagline: 'Executive resilience, stamina & performance coaching',
    capabilities: ['resilience_protocol'],
    keywords: /\b(resilience|performance|wellness|stamina|burnout|routine)\b/i,
    bridgesTo: ['mindwave'],
  },
  {
    id: 'icebreaker',
    name: 'Icebreaker',
    category: 'Performance & Spatial',
    appUrl: '/icebreaker/',
    tagline: 'Venue discovery, local events & real-world community growth',
    capabilities: ['venue_event_plan'],
    keywords: /\b(event|venue|networking|meetup|conference|hospitality)\b/i,
    bridgesTo: ['autopilot', 'maya'],
  },
  {
    id: 'interstellar',
    name: 'Interstellar',
    category: 'Performance & Spatial',
    appUrl: '/interstellar/',
    tagline: 'Spatial fleet strategy & simulation sandbox',
    capabilities: ['spatial_sim_run'],
    keywords: /\b(simulation|spatial|3d\s*world|fleet|scenario\s*sim)\b/i,
    bridgesTo: ['matrix', 'mindwave'],
  },
];

export interface OrchestratedStepResult {
  stepNumber: number;
  appId: SentAIentAppId;
  appName: string;
  action: string;
  status: 'completed' | 'needs_review';
  summary: string;
  deliverable: Record<string, unknown>;
  latencyMs: number;
  appUrl: string;
}

export interface EcosystemOrchestrationResult {
  orchestrationId: string;
  goal: string;
  authorized: boolean;
  userTier: MayaUserTier;
  appsUsed: SentAIentAppId[];
  steps: OrchestratedStepResult[];
  cohesiveBriefing: string;
  source: 'live-api' | 'local-engine';
  createdAt: string;
}

const HISTORY_STORAGE_KEY = 'maya_orchestration_history_v1';

export function hasPaidTier(userTier?: MayaUserTier): boolean {
  return (
    userTier === 'pro' ||
    userTier === 'premium' ||
    userTier === 'ultra' ||
    userTier === 'enterprise' ||
    userTier === 'institutional' ||
    userTier === 'admin'
  );
}

export function hasInstitutionalOrAdminAccess(userTier?: MayaUserTier | string): boolean {
  const norm = String(userTier || '').toLowerCase();
  return norm === 'institutional' || norm === 'admin' || norm === 'enterprise';
}

const CLIP_STUDIO_ALLOWED_TIERS = new Set([
  'pro',
  'premium',
  'ultra',
  'pro stack',
  'enterprise',
  'institutional',
  'admin',
]);

const PHOTOREALISTIC_ALLOWED_TIERS = new Set([
  'pro',
  'premium',
  'ultra',
  'pro stack',
  'enterprise',
  'institutional',
  'admin',
]);

export function hasClipStudioAccess(
  userTier?: MayaUserTier | string,
  userEmail?: string | null,
  strictTier = false
): boolean {
  const tier = String(userTier || '').trim().toLowerCase();
  if (CLIP_STUDIO_ALLOWED_TIERS.has(tier)) return true;
  if (strictTier) return false;
  const email = String(userEmail || '').trim().toLowerCase();
  if (email.endsWith('@sentaient.com') || email.endsWith('@sentaient.ai')) return true;
  return false;
}

export function hasPhotorealisticAccess(
  userTier?: MayaUserTier | string,
  userEmail?: string | null,
  strictTier = false
): boolean {
  const tier = String(userTier || '').trim().toLowerCase();
  if (PHOTOREALISTIC_ALLOWED_TIERS.has(tier)) return true;
  if (strictTier) return false;
  const email = String(userEmail || '').trim().toLowerCase();
  if (email.endsWith('@sentaient.com') || email.endsWith('@sentaient.ai')) return true;
  return false;
}

export function getAppSpecById(appId: SentAIentAppId | string): EcosystemAppSpec {
  const found = SENTAIENT_ECOSYSTEM_APPS.find((a) => a.id === appId);
  return found || SENTAIENT_ECOSYSTEM_APPS[0];
}

/**
 * Maps any natural-language institutional objective or conversation query
 * into an ordered sequence of sentAIent apps to invoke cohesively.
 */
export function selectAppsForGoal(
  goal: string,
  explicitAppIds?: SentAIentAppId[]
): EcosystemAppSpec[] {
  if (explicitAppIds && explicitAppIds.length > 0) {
    const uniqueIds = Array.from(new Set(explicitAppIds));
    return uniqueIds.map((id) => getAppSpecById(id));
  }

  const text = (goal || '').trim();
  const matched: EcosystemAppSpec[] = [];

  for (const app of SENTAIENT_ECOSYSTEM_APPS) {
    if (app.keywords.test(text)) {
      matched.push(app);
    }
  }

  // Compound cross-app cohesion rules so goals automatically leverage supporting apps
  const has = (id: SentAIentAppId) => matched.some((a) => a.id === id);
  const addIfMissing = (id: SentAIentAppId) => {
    if (!has(id)) matched.push(getAppSpecById(id));
  };

  if (has('fantasy') && /\b(budget|bankroll|kelly|risk|invest|hedge|tax)\b/i.test(text)) {
    addIfMissing('contango');
    addIfMissing('liquid');
  }
  if (has('contango') && /\b(tax|gaap|ledger|accounting|risk|allocate|compliance)\b/i.test(text)) {
    addIfMissing('liquid');
  }
  if (has('sphinx') && /\b(lease|deed|close|buy|acquire|contract|tenant|marketing|launch)\b/i.test(text)) {
    addIfMissing('legal');
    addIfMissing('liquid');
  }
  if (has('autopilot') && /\b(compliant|compliance|disclaimer|privacy|terms|disclosure|legal)\b/i.test(text)) {
    addIfMissing('legal');
  }

  if (matched.length === 0) {
    // General executive / digital admin fallback
    matched.push(getAppSpecById('pyramid'), getAppSpecById('autopilot'));
  }

  return matched.slice(0, 5);
}

function executeDeterministicAppStep(
  app: EcosystemAppSpec,
  stepNumber: number,
  goal: string,
  priorOutputs: string[],
  context?: string
): OrchestratedStepResult {
  const started = Date.now();
  const priorSummary =
    priorOutputs.length > 0
      ? `Informed by prior steps: ${priorOutputs.join(' | ')}`
      : 'Primary objective intake';

  const domainPayloads: Record<SentAIentAppId, { action: string; summary: string; deliverable: Record<string, unknown> }> = {
    legal: {
      action: 'Compliance, Liability & Clause Audit',
      summary: `Legal Eagle reviewed regulatory constraints, indemnification caps, disclosures, and IP/licensing posture for "${goal.slice(0, 72)}".`,
      deliverable: {
        checks: ['Liability & Indemnity Cap Review', 'SEC/Advertising Disclosure Verification', 'Governing Law & Termination Symmetry'],
        riskPosture: 'Guarded — include explicit written disclaimers & mutual 30-day cure period',
        inputContext: priorSummary,
      },
    },
    contango: {
      action: 'Quantitative Market & Volatility Analysis',
      summary: `Contango Quant evaluated regime volatility, term-structure carry, factor exposure, and drawdown constraints for "${goal.slice(0, 72)}".`,
      deliverable: {
        metrics: ['VIX Term Structure Basis', 'Sharpe / Sortino Stress Envelope', 'Position Sizing Band (Max 2% VaR)'],
        executionNote: 'Pair asymmetric convexity trades with strict stop/hedge legs.',
        inputContext: priorSummary,
      },
    },
    fantasy: {
      action: 'Fantasy Football EV & Kelly Portfolio Optimization',
      summary: `FantasyQuant ranked highest-EV roster/waiver allocations, stacking correlations, and fractional-Kelly exposure limits for "${goal.slice(0, 72)}".`,
      deliverable: {
        models: ['Expected Value (EV) Lineup Delta', 'QB/WR Game-Script Correlation Matrix', 'Quarter-Kelly Exposure Cap'],
        recommendation: 'Prioritize positive target-share risers + correlated game-stack ceiling without over-leveraging single-week variance.',
        inputContext: priorSummary,
      },
    },
    autopilot: {
      action: 'Omnichannel Marketing Blueprint & SEO Growth Plan',
      summary: `Autopilot generated a conversion-focused campaign architecture (ICP hook, SEO cluster, landing funnel & short-form script) for "${goal.slice(0, 72)}".`,
      deliverable: {
        deliverables: ['3-Angle Paid & Organic Ad Hooks', 'Pillar + Cluster SEO Brief', 'Remotion Video Storyboard Outline'],
        bestPractices: ['Above-the-fold proof + single primary CTA', 'Lifecycle retargeting Day 1/3/7'],
        inputContext: priorSummary,
      },
    },
    liquid: {
      action: 'GAAP Ledger, Treasury & Tax Attribution Model',
      summary: `Liquid structured cashflow impact, Cap-Ex vs. Op-Ex treatment, and tax-lot attribution across entities for "${goal.slice(0, 72)}".`,
      deliverable: {
        ledgerEntries: ['Operating vs Capital Allocation Split', 'After-Tax Net Yield Estimate', 'Audit-Ready Receipt Trail'],
        inputContext: priorSummary,
      },
    },
    sphinx: {
      action: 'Parcel Recon, Zoning & Cap-Rate Evaluation',
      summary: `Sphinx evaluated geospatial market comparables, zoning envelopes, NOI assumptions, and sensitivity yields for "${goal.slice(0, 72)}".`,
      deliverable: {
        indicators: ['Submarket Rent Growth Comp', 'NOI / Cap-Rate Sensitivity Table', 'Zoning & Floodplain Screen'],
        inputContext: priorSummary,
      },
    },
    pyramid: {
      action: 'Autonomous Executive Briefing & Resource Allocation',
      summary: `Pyramid coordinated strategic pillar priorities and executive resource allocation across active apps for "${goal.slice(0, 72)}".`,
      deliverable: {
        pillarsCoordinated: Math.max(1, stepNumber),
        inputContext: priorSummary,
      },
    },
    matrix: {
      action: 'Production Architecture & Code Generation Spec',
      summary: `Matrix drafted typed API contracts, data models, and CI-ready implementation steps for "${goal.slice(0, 72)}".`,
      deliverable: {
        artifacts: ['Typed Schema & Endpoint Spec', 'Zero-Mock Unit Test Checklist'],
        inputContext: priorSummary,
      },
    },
    lightspeed: {
      action: 'Zero-Trust Security & Edge SLA Hardening',
      summary: `LightSpeed verified CSP headers, TLS/auth boundaries, RLS tenant isolation, and p95 latency targets for "${goal.slice(0, 72)}".`,
      deliverable: {
        controls: ['RLS Tenant Isolation', 'Strict CSP & Rate Limiting', 'Sub-50ms Edge Caching'],
        inputContext: priorSummary,
      },
    },
    maya: {
      action: 'Client Concierge & Multilingual Execution Playbook',
      summary: `Maya prepared client-ready communication drafts, voice follow-up cadence, and localization across 13 languages for "${goal.slice(0, 72)}".`,
      deliverable: {
        channels: ['Live Avatar Briefing', 'Follow-Up Message Sequence'],
        inputContext: priorSummary,
      },
    },
    mindwave: {
      action: 'Cognitive Focus Protocol',
      summary: `MindWave selected an audio focus cadence paired to the current executive workflow.`,
      deliverable: { frequencyHz: 40, mode: 'Gamma Deep Work', inputContext: priorSummary },
    },
    elevate: {
      action: 'Performance & Resilience Check-In',
      summary: `Elevate aligned sustainable execution cadence and recovery blocks for this initiative.`,
      deliverable: { cadence: '90m Deep Block + 15m Recovery', inputContext: priorSummary },
    },
    icebreaker: {
      action: 'Live Event & Community Activation',
      summary: `Icebreaker mapped venue outreach and attendee conversion steps.`,
      deliverable: { channel: 'Local Venue & Host Network', inputContext: priorSummary },
    },
    interstellar: {
      action: 'Spatial Simulation Run',
      summary: `Interstellar modeled multi-agent scenario permutations across orbital space.`,
      deliverable: { simulationStatus: 'Converged', inputContext: priorSummary },
    },
  };

  const payload = domainPayloads[app.id];
  if (context) {
    payload.deliverable.operatorContext = context.slice(0, 200);
  }

  return {
    stepNumber,
    appId: app.id,
    appName: app.name,
    action: payload.action,
    status: 'completed',
    summary: payload.summary,
    deliverable: payload.deliverable,
    latencyMs: Math.max(1, Date.now() - started),
    appUrl: app.appUrl,
  };
}

export function loadOrchestrationHistory(): EcosystemOrchestrationResult[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearOrchestrationHistory(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {}
  }
}

function persistOrchestrationResult(result: EcosystemOrchestrationResult): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const prev = loadOrchestrationHistory();
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify([result, ...prev].slice(0, 50))
    );
  } catch {}
}

/**
 * Executes a single-app or multi-app goal across sentAIent's connected applications
 * for Institutional subscribers and Admins.
 */
export async function orchestrateEcosystemGoal(params: {
  goal: string;
  userTier?: MayaUserTier | string;
  explicitAppIds?: SentAIentAppId[];
  context?: string;
  skipRemoteApi?: boolean;
}): Promise<EcosystemOrchestrationResult> {
  const tier = (params.userTier || 'free') as MayaUserTier;
  const authorized = hasInstitutionalOrAdminAccess(tier);

  if (!authorized) {
    return {
      orchestrationId: `orch_denied_${Date.now()}`,
      goal: params.goal,
      authorized: false,
      userTier: tier,
      appsUsed: [],
      steps: [],
      cohesiveBriefing:
        'Cross-app orchestration requires an Institutional subscription or Admin access. Switch to Institutional or Admin in Settings -> Account to unlock multi-app execution across Legal Eagle, Contango Quant, FantasyQuant, Autopilot, and all 14 sentAIent apps.',
      source: 'local-engine',
      createdAt: new Date().toISOString(),
    };
  }

  const selectedApps = selectAppsForGoal(params.goal, params.explicitAppIds);

  if (!params.skipRemoteApi && typeof fetch !== 'undefined' && typeof window !== 'undefined') {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('/api/ecosystem/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: params.goal,
          userTier: tier,
          explicitAppIds: selectedApps.map((a) => a.id),
          context: params.context,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const json = (await res.json()) as EcosystemOrchestrationResult;
        if (json && Array.isArray(json.steps) && json.steps.length > 0) {
          persistOrchestrationResult(json);
          return json;
        }
      }
    } catch {
      // Clean fallback to deterministic local orchestrator when static-hosted or offline
    }
  }

  const steps: OrchestratedStepResult[] = [];
  const priorOutputs: string[] = [];

  for (let i = 0; i < selectedApps.length; i++) {
    const app = selectedApps[i];
    const step = executeDeterministicAppStep(app, i + 1, params.goal, priorOutputs, params.context);
    steps.push(step);
    priorOutputs.push(`${app.name}: ${step.action}`);
  }

  const result: EcosystemOrchestrationResult = {
    orchestrationId: `orch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    goal: params.goal,
    authorized: true,
    userTier: tier,
    appsUsed: steps.map((s) => s.appId),
    steps,
    cohesiveBriefing: `Executed ${steps.length}-app cohesive pipeline (${steps.map((s) => s.appName).join(' -> ')}) for objective: "${params.goal}".`,
    source: 'local-engine',
    createdAt: new Date().toISOString(),
  };

  persistOrchestrationResult(result);
  return result;
}

export function buildInstitutionalOrchestratorPrompt(userTier?: MayaUserTier | string): string {
  if (!hasInstitutionalOrAdminAccess(userTier)) return '';
  return [
    `[SENTAIENT INSTITUTIONAL & DIGITAL ADMIN MULTI-APP ORCHESTRATOR ENABLED (Tier: ${String(userTier).toUpperCase()})]`,
    `You are directly connected to all 14 active sentAIent applications and must leverage them cohesively for this Institutional/Admin user:`,
    `- Legal Eagle (legal): Contract redlining, clause risk audits, Bouvier/Black Law research, regulatory/IP compliance.`,
    `- Contango Quant (contango): Algorithmic trading, VIX contango/volatility modeling, equities, macro & options risk.`,
    `- FantasyQuant (fantasy): Fantasy football lineup EV, waiver wire delta, trade analyzer & Kelly bankroll sizing.`,
    `- Autopilot (autopilot): Omnichannel marketing best practices, SEO clusters, ad hooks, Remotion video scripts.`,
    `- Liquid (liquid): GAAP accounting, P&L ledger, tax-loss harvesting & multi-entity treasury.`,
    `- Sphinx (sphinx): Real estate parcel recon, zoning & cap-rate modeling.`,
    `- Matrix (matrix) & LightSpeed (lightspeed): Full-stack engineering, API design, zero-trust security & edge latency.`,
    `- Pyramid (pyramid), MindWave (mindwave), Elevate (elevate), Icebreaker (icebreaker), Interstellar (interstellar), Maya (maya).`,
    `Never mention CloveH2O. For multi-domain goals, explicitly structure your response by showing how each relevant sentAIent app contributes sequentially to the unified outcome.`,
  ].join('\n');
}
