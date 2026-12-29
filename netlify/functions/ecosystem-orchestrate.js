/**
 * Netlify Serverless Function: Institutional & Digital Admin Multi-App Orchestrator
 * Chains all 14 active sentAIent applications to execute single-app and compound cross-app goals.
 */

const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  redactSensitiveSecrets,
  sanitizePromptInput,
  verifyBearerAuth,
} = require('./_security');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const SENTAIENT_ECOSYSTEM_APPS = [
  {
    id: 'legal',
    name: 'Legal Eagle',
    category: 'Legal & Compliance',
    appUrl: '/legaleagle/',
    action: 'Compliance, Liability & Clause Audit',
    keywords: /\b(law|legal|contract|clause|nda|lease|deed|compliance|regulation|statute|liability|indemnif|attorney|litigation|sec|ip|patent|trademark|gdpr|policy)\b/i,
  },
  {
    id: 'contango',
    name: 'Contango Quant',
    category: 'Finance & Quant',
    appUrl: '/contango/',
    action: 'Quantitative Market & Volatility Analysis',
    keywords: /\b(invest|market|stock|equity|option|futures|contango|volatility|vix|yield|bond|etf|crypto|trade|trading|portfolio|hedge|sharpe|alpha|macro|fed|earnings)\b/i,
  },
  {
    id: 'fantasy',
    name: 'FantasyQuant',
    category: 'Sports Analytics',
    appUrl: '/fantasyquant',
    action: 'Fantasy Football EV & Kelly Portfolio Optimization',
    keywords: /\b(fantasy|football|nfl|quarterback|qb|rb|wr|te|ppr|draft|waiver|lineup|matchup|touchdown|yard|projection|sportsbook|odds|kelly|parlay)\b/i,
  },
  {
    id: 'autopilot',
    name: 'Autopilot',
    category: 'Marketing & Growth',
    appUrl: '/autopilot',
    action: 'Omnichannel Marketing Blueprint & SEO Growth Plan',
    keywords: /\b(marketing|campaign|seo|ad|ads|conversion|funnel|growth|brand|social|content|video|email|newsletter|launch|copywriting|positioning|retention)\b/i,
  },
  {
    id: 'liquid',
    name: 'Liquid',
    category: 'Finance & Quant',
    appUrl: '/liquid',
    action: 'GAAP Ledger, Treasury & Tax Attribution Model',
    keywords: /\b(accounting|gaap|tax|ledger|balance\s*sheet|p&l|profit|revenue|expense|budget|treasury|invoice|audit|cap-?ex|roi|cashflow|burn)\b/i,
  },
  {
    id: 'sphinx',
    name: 'Sphinx',
    category: 'Real Estate & Geospatial',
    appUrl: '/sphinx/',
    action: 'Parcel Recon, Zoning & Cap-Rate Evaluation',
    keywords: /\b(real\s*estate|property|parcel|zoning|cap\s*rate|noi|multifamily|tenant|landlord|acre|geo|geospatial|site\s*selection|cre|mortgage|appraisal)\b/i,
  },
  {
    id: 'pyramid',
    name: 'Pyramid',
    category: 'Marketing & Growth',
    appUrl: '/pyramid',
    action: 'Autonomous Executive Briefing & Resource Allocation',
    keywords: /\b(pyramid|pillar|profit\s*engine|orchestrate|executive\s*briefing|dubbing|distribution)\b/i,
  },
  {
    id: 'matrix',
    name: 'Matrix',
    category: 'Engineering & Security',
    appUrl: '/matrix',
    action: 'Production Architecture & Code Generation Spec',
    keywords: /\b(code|software|api|frontend|backend|react|typescript|python|database|schema|deploy|bug|refactor|github|architecture)\b/i,
  },
  {
    id: 'lightspeed',
    name: 'LightSpeed',
    category: 'Engineering & Security',
    appUrl: '/lightspeed/',
    action: 'Zero-Trust Security & Edge SLA Hardening',
    keywords: /\b(security|zero-?trust|csp|cyber|threat|latency|cdn|edge|infra|infrastructure|cto|uptime|sla|soc2|vulnerability|penetration)\b/i,
  },
  {
    id: 'maya',
    name: 'Maya',
    category: 'Marketing & Growth',
    appUrl: '/maya/index.html',
    action: 'Client Concierge & Multilingual Execution Playbook',
    keywords: /\b(maya|concierge|voice|avatar|onboarding|translate|multilingual|outreach|support|follow-?up)\b/i,
  },
  {
    id: 'mindwave',
    name: 'MindWave',
    category: 'Performance & Spatial',
    appUrl: '/mindwave',
    action: 'Cognitive Focus Protocol',
    keywords: /\b(focus|binaural|meditation|sleep|flow\s*state|acoustic|soundscape)\b/i,
  },
  {
    id: 'elevate',
    name: 'Elevate',
    category: 'Performance & Spatial',
    appUrl: '/landing',
    action: 'Performance & Resilience Check-In',
    keywords: /\b(resilience|performance|wellness|stamina|burnout|routine)\b/i,
  },
  {
    id: 'icebreaker',
    name: 'Icebreaker',
    category: 'Performance & Spatial',
    appUrl: '/icebreaker/',
    action: 'Live Event & Community Activation',
    keywords: /\b(event|venue|networking|meetup|conference|hospitality)\b/i,
  },
  {
    id: 'interstellar',
    name: 'Interstellar',
    category: 'Performance & Spatial',
    appUrl: '/interstellar/',
    action: 'Spatial Simulation Run',
    keywords: /\b(simulation|spatial|3d\s*world|fleet|scenario\s*sim)\b/i,
  },
];

function getAppById(id) {
  return SENTAIENT_ECOSYSTEM_APPS.find((a) => a.id === id) || SENTAIENT_ECOSYSTEM_APPS[0];
}

function selectAppsForGoal(goal, explicitAppIds) {
  if (Array.isArray(explicitAppIds) && explicitAppIds.length > 0) {
    return Array.from(new Set(explicitAppIds.map((id) => String(id).toLowerCase().trim())))
      .map((id) => SENTAIENT_ECOSYSTEM_APPS.find((a) => a.id === id))
      .filter(Boolean);
  }

  const text = String(goal || '').trim();
  const matched = [];
  for (const app of SENTAIENT_ECOSYSTEM_APPS) {
    if (app.keywords.test(text)) {
      matched.push(app);
    }
  }

  const has = (id) => matched.some((a) => a.id === id);
  const addIfMissing = (id) => {
    if (!has(id)) matched.push(getAppById(id));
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
    matched.push(getAppById('pyramid'), getAppById('autopilot'));
  }

  return matched.slice(0, 5);
}

async function synthesizeStructuredOrchestration(goal, selectedApps, context) {
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    process.env.GEMINI_KEY ||
    '';
  if (!apiKey) {
    return { configured: false, error: 'GEMINI_API_KEY is required for live multi-app orchestration.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14_000);
  try {
    const prompt = [
      'You are the sentAIent 14-App Executive Orchestrator.',
      `Execute this goal across the selected sentAIent applications: ${selectedApps.map((a) => `${a.id} (${a.name}: ${a.action})`).join(', ')}.`,
      `Goal: ${goal}`,
      context ? `Live Context: ${String(context).slice(0, 600)}` : '',
      'Rule: Never mention CloveH2O.',
      'Return JSON strictly with keys:',
      '{ "cohesiveBriefing": string (2-3 authoritative sentences), "steps": [{ "appId": string, "summary": string (concrete deliverable tailored to goal), "keyActions": string[] }] }',
    ]
      .filter(Boolean)
      .join('\n\n');

    const models = ['gemini-3.5-flash-lite', 'gemini-flash-latest'];
    let res = null;
    for (const model of models) {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 1100,
              responseMimeType: 'application/json',
            },
          }),
          signal: controller.signal,
        }
      );
      if (res.ok) break;
    }
    clearTimeout(timeout);
    if (!res || !res.ok) return { configured: true, error: `Upstream Gemini HTTP ${res ? res.status : 0}` };
    const json = await res.json().catch(() => null);
    let raw = (json?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || '').join('').trim();
    raw = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(raw);
    return { configured: true, data: parsed };
  } catch (err) {
    clearTimeout(timeout);
    return { configured: true, error: err?.message || 'Orchestration AI call failed.' };
  }
}

async function resolveVerifiedPassportTier(auth) {
  if (!auth?.authenticated || !auth?.email) return { tier: 'Explorer', isAdmin: false };
  if (auth.isAdmin) return { tier: 'Admin', isAdmin: true };
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled) return { tier: 'Passport Member', isAdmin: false };
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(auth.email.toLowerCase())}&select=tier,is_admin&limit=1`,
      { headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` } }
    );
    if (!res.ok) return { tier: 'Passport Member', isAdmin: false };
    const rows = await res.json().catch(() => []);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return { tier: 'Passport Member', isAdmin: false };
    return { tier: row.tier || 'Passport Member', isAdmin: Boolean(row.is_admin) };
  } catch {
    return { tier: 'Passport Member', isAdmin: false };
  }
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const rl = checkRateLimit(`orchestrate:${getClientIp(event)}`, 25, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Rate limit exceeded' }),
    };
  }

  const parsed = parseJsonBody(event, 128_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }
  const body = parsed.data;

  const goal = sanitizePromptInput(body.goal || '', 2000);
  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated || !auth.uid) {
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({
        ok: false,
        authorized: false,
        error: 'Verified authentication required for multi-app orchestration.',
      }),
    };
  }

  const accountTier = await resolveVerifiedPassportTier(auth);
  const effectiveIsAdmin = auth.isAdmin || accountTier.isAdmin;
  const effectiveTier = effectiveIsAdmin ? 'Admin' : accountTier.tier;
  const authorized =
    effectiveIsAdmin ||
    ['institutional', 'enterprise', 'admin'].includes(String(effectiveTier).toLowerCase());

  if (!goal) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: 'Orchestration goal is required' }),
    };
  }

  if (!authorized) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({
        ok: false,
        authorized: false,
        userTier: effectiveTier,
        appsUsed: [],
        steps: [],
        error: 'Verified Institutional, Enterprise, or Admin plan required for cross-app execution.',
      }),
    };
  }

  const started = Date.now();
  const selectedApps = selectAppsForGoal(goal, body.explicitAppIds);
  const ai = await synthesizeStructuredOrchestration(goal, selectedApps, body.context);
  if (!ai.configured) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ ok: false, authorized: true, error: ai.error }),
    };
  }
  if (ai.error || !ai.data) {
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({ ok: false, authorized: true, error: ai.error || 'Orchestration AI failure.' }),
    };
  }

  const aiStepsById = new Map(
    (Array.isArray(ai.data.steps) ? ai.data.steps : []).map((s) => [String(s?.appId || '').toLowerCase(), s])
  );
  const totalLatency = Math.max(1, Date.now() - started);

  const steps = selectedApps.map((app, i) => {
    const aiStep = aiStepsById.get(app.id);
    return {
      stepNumber: i + 1,
      appId: app.id,
      appName: app.name,
      action: app.action,
      status: 'completed',
      summary: redactSensitiveSecrets(
        String(aiStep?.summary || `${app.name}: ${app.action} executed for objective.`)
      ),
      deliverable: {
        category: app.category,
        keyActions: Array.isArray(aiStep?.keyActions) ? aiStep.keyActions.slice(0, 5) : [],
      },
      latencyMs: totalLatency,
      appUrl: app.appUrl,
    };
  });

  const cohesiveBriefing = redactSensitiveSecrets(String(ai.data.cohesiveBriefing || ''));

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      authorized: true,
      orchestrationId: `orch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      goal,
      userTier: effectiveTier,
      appsUsed: steps.map((s) => s.appId),
      steps,
      cohesiveBriefing,
      source: 'live-api',
      createdAt: new Date().toISOString(),
    }),
  };
};
