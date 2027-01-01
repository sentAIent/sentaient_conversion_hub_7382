import { getAuthHeaders } from '../utils/authToken';
import { isInternalSentaientBrand } from '../utils/autopilotAccess';

const PLANS_STORAGE_KEY = 'sentaient_autopilot_plans_v1';
const PREFS_STORAGE_KEY = 'sentaient_autopilot_notify_prefs_v1';
const RULES_STORAGE_KEY = 'sentaient_autopilot_rules_v1';
const BRAND_PROFILES_STORAGE_KEY = 'sentaient_autopilot_brand_profiles_v1';
const APPROVALS_STORAGE_KEY = 'sentaient_autopilot_approvals_v1';

const DEFAULT_PREFS = {
  email: '',
  phone: '',
  emailEnabled: true,
  smsEnabled: true,
  mobilePushEnabled: true,
  inAppEnabled: true,
  defaultHorizon: 'week',
  cadence: 'daily_morning',
};

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function toUtcDateKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildClientHorizonSchedule({
  selectedOptions = [],
  horizon = 'week',
  customDays = 14,
  slotsPerDay = null,
  startDate = new Date(),
} = {}) {
  const pool = selectedOptions.length > 0 ? selectedOptions : [];
  const daysCount =
    horizon === 'day'
      ? 1
      : horizon === 'week'
      ? 7
      : horizon === 'month'
      ? 30
      : Math.max(1, Math.min(60, Number(customDays) || 14));

  const perDay = slotsPerDay
    ? Math.max(1, Math.min(4, Number(slotsPerDay)))
    : horizon === 'day'
    ? 4
    : horizon === 'week'
    ? 2
    : 1;

  const times =
    perDay >= 4
      ? ['09:00', '12:30', '16:00', '19:30']
      : perDay === 3
      ? ['09:00', '14:00', '18:30']
      : perDay === 2
      ? ['09:30', '16:30']
      : ['10:00'];

  const slots = [];
  if (!pool.length) {
    return { horizon, daysCount, slotsPerDay: perDay, slots };
  }

  let cursor = 0;
  for (let d = 0; d < daysCount; d += 1) {
    const dt = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + d));
    const dateKey = toUtcDateKey(dt);
    for (let s = 0; s < perDay; s += 1) {
      const opt = pool[cursor % pool.length];
      slots.push({
        slotNumber: slots.length + 1,
        date: dateKey,
        timeUtc: times[s] || '10:00',
        optionId: opt.id,
        brandId: opt.brandId,
        brandName: opt.brandName,
        formatId: opt.formatId,
        formatLabel: opt.formatLabel,
        avatarId: opt.avatarId,
        avatarName: opt.avatarName,
        angleId: opt.angleId,
        suggestedHook: opt.suggestedHook,
        platforms: opt.platforms || [],
        potentialScore: opt.potentialScore,
        status: 'planned',
      });
      cursor += 1;
    }
  }

  return { horizon, daysCount, slotsPerDay: perDay, slots };
}

export async function loadPlannerState() {
  let snapshot = null;
  let rulesConfig = null;
  let evalReport = null;
  let apiState = null;

  try {
    const res = await fetch('/data/autopilot-planner-snapshot.json', { cache: 'no-store' });
    if (res.ok) snapshot = await res.json();
  } catch {
    // Snapshot may not exist yet
  }

  try {
    const res = await fetch('/data/autopilot-rules-config.json', { cache: 'no-store' });
    if (res.ok) rulesConfig = await res.json();
  } catch {
    // Optional rules config
  }

  try {
    const res = await fetch('/data/autopilot-eval-report.json', { cache: 'no-store' });
    if (res.ok) evalReport = await res.json();
  } catch {
    // Optional eval report
  }

  try {
    const authHeaders = await getAuthHeaders();
    const apiRes = await fetch('/api/autopilot-planner', { headers: authHeaders });
    if (apiRes.ok) apiState = await apiRes.json();
  } catch {
    // Offline/static mode
  }

  const localPlans = readJsonStorage(PLANS_STORAGE_KEY, []);
  const localPrefs = { ...DEFAULT_PREFS, ...readJsonStorage(PREFS_STORAGE_KEY, {}) };

  const mergedPlansMap = new Map();
  for (const p of [...(apiState?.plans || []), ...localPlans]) {
    if (p?.id && !mergedPlansMap.has(p.id)) {
      mergedPlansMap.set(p.id, p);
    }
  }

  const apiPrefs = apiState?.prefs
    ? {
        email: apiState.prefs.email || localPrefs.email,
        phone: apiState.prefs.phone || localPrefs.phone,
        emailEnabled: apiState.prefs.email_enabled ?? localPrefs.emailEnabled,
        smsEnabled: apiState.prefs.sms_enabled ?? localPrefs.smsEnabled,
        mobilePushEnabled: apiState.prefs.mobile_push_enabled ?? localPrefs.mobilePushEnabled,
        inAppEnabled: apiState.prefs.in_app_enabled ?? localPrefs.inAppEnabled,
        defaultHorizon: apiState.prefs.default_horizon || localPrefs.defaultHorizon,
        cadence: apiState.prefs.cadence || localPrefs.cadence,
      }
    : localPrefs;

  const localRules = readJsonStorage(RULES_STORAGE_KEY, null);
  const localBrandProfiles = readJsonStorage(BRAND_PROFILES_STORAGE_KEY, {});
  const localApprovals = readJsonStorage(APPROVALS_STORAGE_KEY, {});

  let clientWorkspace = null;
  if (apiState && !apiState.isAdmin) {
    const wsRes = await loadClientWorkspaceRemote();
    if (wsRes?.ok && wsRes.workspace) {
      clientWorkspace = wsRes.workspace;
    }
  }

  const apiRules = Array.isArray(apiState?.rules) && apiState.rules.length > 0 ? apiState.rules : null;
  const wsRules = Array.isArray(clientWorkspace?.rules) && clientWorkspace.rules.length > 0 ? clientWorkspace.rules : null;
  const effectiveRules = wsRules || localRules || apiRules || rulesConfig?.rules || [];

  const mergedBrandProfiles = { ...(rulesConfig?.brandProfiles || {}) };
  for (const bp of apiState?.brandProfiles || []) {
    if (bp?.id) {
      mergedBrandProfiles[bp.id] = {
        id: bp.id,
        name: bp.name,
        clientType: bp.client_type || 'internal',
        riskTier: bp.risk_tier || 'low',
        audienceSegment: bp.audience_segment || 'b2b_executive',
        webUrl: bp.web_url || 'https://sentaient.com',
        category: bp.category || '',
        theme: bp.theme || {},
        assets: bp.assets || {},
        verifiedOffers: bp.verified_offers || [],
        approvedFacts: bp.approved_facts || [],
        approvedCtas: bp.approved_ctas || [],
        forbiddenClaims: bp.forbidden_claims || [],
        voiceGuidelines: bp.voice_guidelines || '',
        hashtags: bp.hashtags || [],
        approvalPolicy: bp.approval_policy || {},
      };
    }
  }
  for (const [id, bp] of Object.entries(localBrandProfiles || {})) {
    mergedBrandProfiles[id] = bp;
  }
  for (const [id, bp] of Object.entries(clientWorkspace?.brands || {})) {
    if (!isInternalSentaientBrand(bp)) {
      mergedBrandProfiles[id] = { ...bp, id: bp.id || id, clientType: 'client' };
    }
  }

  const clientPlansMerged = Array.isArray(clientWorkspace?.plans) ? clientWorkspace.plans : [];
  for (const p of clientPlansMerged) {
    if (p?.id && !mergedPlansMap.has(p.id)) {
      mergedPlansMap.set(p.id, p);
    }
  }

  const approvalQueue = (apiState?.approvalQueue || []).map((item) => ({
    ...item,
    ...(localApprovals[item.id] || {}),
  }));

  const apiEvalReport =
    apiState?.evalReport && typeof apiState.evalReport === 'object' ? apiState.evalReport : null;
  const effectiveEvalReport =
    apiEvalReport &&
    (!evalReport ||
      !evalReport.generatedAt ||
      (apiEvalReport.generatedAt && apiEvalReport.generatedAt >= evalReport.generatedAt))
      ? apiEvalReport
      : evalReport;

  return {
    snapshot,
    evalReport: effectiveEvalReport,
    rulesConfig: {
      ...(rulesConfig || { variableDefinitions: [], suggestionTemplates: [] }),
      rules: effectiveRules,
      brandProfiles: mergedBrandProfiles,
    },
    approvalQueue,
    apiState,
    plans: Array.from(mergedPlansMap.values()).sort((a, b) =>
      String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''))
    ),
    prefs: apiPrefs,
    checkins: apiState?.checkins || (snapshot?.latestCheckin ? [snapshot.latestCheckin] : []),
    channelsReady: apiState?.channelsReady || { email: false, sms: false, mobilePush: false, inApp: true },
  };
}

export async function saveAutopilotPlan({
  horizon,
  daysCount,
  title,
  selectedOptions,
  scheduleSlots,
  checkinId = null,
}) {
  const plan = {
    id: `plan_${Date.now().toString(36)}`,
    horizon,
    days_count: daysCount,
    title,
    status: 'approved',
    checkin_id: checkinId,
    selected_options: selectedOptions,
    schedule_slots: scheduleSlots,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const existing = readJsonStorage(PLANS_STORAGE_KEY, []);
  writeJsonStorage(PLANS_STORAGE_KEY, [plan, ...existing.filter((p) => p.id !== plan.id)].slice(0, 15));

  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'save_plan',
        id: plan.id,
        horizon,
        daysCount,
        title,
        selectedOptions,
        scheduleSlots,
        checkinId,
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 403 || data?.adminRequired) {
      return { ok: false, adminRequired: true, persistedRemote: false, error: data?.error || 'Admin access required.' };
    }
    return { ok: Boolean(res.ok && data?.ok !== false), persistedRemote: Boolean(res.ok && data?.persisted), plan: data?.plan || plan };
  } catch {
    return { ok: true, persistedRemote: false, plan };
  }
}

export async function saveAutopilotNotificationPrefs(prefs) {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'save_prefs',
        ...prefs,
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 403 || data?.adminRequired) {
      return { ok: false, adminRequired: true, data, error: data?.error || 'Admin access required.' };
    }
    if (res.ok && data?.ok) {
      writeJsonStorage(PREFS_STORAGE_KEY, prefs);
    }
    return { ok: Boolean(res.ok && data?.ok), data, error: data?.error || null };
  } catch (err) {
    return { ok: false, error: err?.message || 'Unable to reach notification API' };
  }
}

export async function triggerProactiveCheckin({
  horizon = 'week',
  channels = ['email', 'sms', 'mobile'],
  email,
  phone,
  fcmToken,
  topRecommendations = [],
  trailingSummary = '',
}) {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'send_checkin_prompt',
        horizon,
        channels,
        email,
        phone,
        fcmToken,
        topRecommendations,
        trailingSummary,
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 403 || data?.adminRequired) {
      return { ok: false, adminRequired: true, data, error: data?.error || 'Admin access required.' };
    }
    return { ok: Boolean(res.ok && data?.ok), data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to dispatch proactive check-in' };
  }
}

export async function dismissAutopilotCheckin(checkinId, status = 'dismissed') {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/autopilot-planner', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'dismiss_checkin', checkinId, status }),
  });
  return res.json().catch(() => null);
}

export async function loadClientWorkspaceRemote() {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    if (!headers.Authorization) return { ok: false, unauthenticated: true, workspace: null };
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'get_client_workspace' }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      return { ok: false, status: res.status, workspace: null, error: data?.error || null };
    }
    return { ok: true, persisted: Boolean(data.persisted), workspace: data.workspace || null };
  } catch {
    return { ok: false, workspace: null };
  }
}

export async function importBrandDnaFromUrl({ url, brandBrief = '' } = {}) {
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/autopilot-planner', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'import_brand_dna_from_url', url, brandBrief }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || `Failed to import Brand DNA (HTTP ${res.status})`);
  }
  return data;
}

export async function saveClientWorkspaceRemote(patch = {}) {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    if (!headers.Authorization) return { ok: false, unauthenticated: true, persisted: false };
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'save_client_workspace', ...patch }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 403 || data?.adminRequired) {
      return { ok: false, adminRequired: true, persisted: false, error: data?.error || 'Admin access required.' };
    }
    return { ok: Boolean(res.ok && data?.ok), persisted: Boolean(res.ok && data?.persisted), workspace: data?.workspace || null };
  } catch {
    return { ok: false, persisted: false };
  }
}

export async function saveRulesConfigClient(rules, { isAdmin = false } = {}) {
  writeJsonStorage(RULES_STORAGE_KEY, rules);
  if (!isAdmin) {
    const remote = await saveClientWorkspaceRemote({ rules });
    return { ok: true, persistedRemote: Boolean(remote.persisted), localOnly: !remote.persisted };
  }
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'save_rules', rules }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 403 || data?.adminRequired) {
      return { ok: false, adminRequired: true, persistedRemote: false, error: data?.error || 'Admin access required.' };
    }
    return { ok: true, persistedRemote: Boolean(res.ok && data?.persisted), data };
  } catch {
    return { ok: true, persistedRemote: false };
  }
}

export async function saveBrandProfileClient(profile, { isAdmin = false } = {}) {
  if (!isAdmin && isInternalSentaientBrand(profile)) {
    return {
      ok: false,
      adminRequired: true,
      persistedRemote: false,
      error: 'Admin access required to modify SentAIent internal brands.',
    };
  }
  const existing = readJsonStorage(BRAND_PROFILES_STORAGE_KEY, {});
  const safeProfile = isAdmin
    ? profile
    : {
        ...profile,
        clientType: 'client',
        socialAccounts: { ...(profile.socialAccounts || {}), alsoPostToDefault: false },
      };
  writeJsonStorage(BRAND_PROFILES_STORAGE_KEY, { ...existing, [safeProfile.id]: safeProfile });
  if (!isAdmin) {
    const remote = await saveClientWorkspaceRemote({ brands: { [safeProfile.id]: safeProfile } });
    return { ok: true, persistedRemote: Boolean(remote.persisted), localOnly: !remote.persisted, profile: safeProfile };
  }
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'save_brand_profile', profile: safeProfile }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 403 || data?.adminRequired) {
      return { ok: false, adminRequired: true, persistedRemote: false, error: data?.error || 'Admin access required.' };
    }
    return { ok: true, persistedRemote: Boolean(res.ok && data?.persisted), data };
  } catch {
    return { ok: true, persistedRemote: false };
  }
}

export async function decideApprovalClient({ id, decision, note = '', editedCopy = null }) {
  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'decide_approval', id, decision, note, editedCopy }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 403 || data?.adminRequired) {
      return { ok: false, adminRequired: true, data, error: data?.error || 'Admin access required.' };
    }
    if (res.ok && data?.ok) {
      const existing = readJsonStorage(APPROVALS_STORAGE_KEY, {});
      writeJsonStorage(APPROVALS_STORAGE_KEY, {
        ...existing,
        [id]: { status: decision, approver_note: note, ...(editedCopy ? { copy_payload: editedCopy } : {}) },
      });
    }
    return { ok: Boolean(res.ok && data?.ok), data };
  } catch {
    return { ok: false, persistedRemote: false };
  }
}

function evalCondClient(cond, ctx) {
  const left = String(ctx[cond?.variable] ?? '').toLowerCase();
  const op = String(cond?.operator || 'eq').toLowerCase();
  const list = Array.isArray(cond?.value)
    ? cond.value.map((v) => String(v).toLowerCase())
    : String(cond?.value || '')
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
  const scalar = list[0] || '';
  if (op === 'eq') return left === scalar;
  if (op === 'neq') return left !== scalar;
  if (op === 'in') return list.includes(left);
  if (op === 'not_in') return !list.includes(left);
  if (op === 'contains') return left.includes(scalar);
  return false;
}

export function evaluateRulesClient({ rules = [], brandProfile = null, context = {}, draftText = '' }) {
  const activeOffer = (brandProfile?.verifiedOffers || []).find((o) => o?.active)?.type || 'none';
  const fullContext = {
    brand: brandProfile?.id || context.brand || 'sentaient',
    platform: context.platform || 'linkedin',
    format: context.format || 'vertical_avatar_reel',
    offer_available: context.offer_available || activeOffer,
    risk_tier: context.risk_tier || brandProfile?.riskTier || 'low',
    store_mode: context.store_mode || 'web_only_pending',
    language: context.language || 'en',
    time_window: context.time_window || 'weekday',
    audience_segment: context.audience_segment || brandProfile?.audienceSegment || 'b2b_executive',
    client_type: context.client_type || brandProfile?.clientType || 'internal',
    performance_signal: context.performance_signal || 'baseline',
    content_source: context.content_source || 'ai_generated',
  };

  const matchedRules = [];
  const promptDirectives = [];
  const violations = [];
  const autoFixes = [];
  const requiredDisclaimers = [];
  let sanitizedText = String(draftText || '');
  let requiresApproval = brandProfile?.approvalPolicy?.approvalMode === 'always';

  const escapeRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  for (const r of [...rules].filter((x) => x && x.enabled !== false).sort((a, b) => (b.priority || 0) - (a.priority || 0))) {
    const conds = Array.isArray(r.conditions) ? r.conditions : [];
    const ok = conds.every((c) => evalCondClient(c, fullContext));
    if (!ok) continue;

    matchedRules.push(r);
    if (r.actions?.promptInstruction) promptDirectives.push(`[${r.name}] ${r.actions.promptInstruction}`);
    if (r.actions?.escalateApproval) requiresApproval = true;
    if (r.actions?.requiredDisclaimer && !requiredDisclaimers.includes(r.actions.requiredDisclaimer)) {
      requiredDisclaimers.push(r.actions.requiredDisclaimer);
    }

    for (const [bad, rep] of Object.entries(r.actions?.autoReplace || {})) {
      const rx = new RegExp(`\\b${escapeRx(bad)}\\b`, 'gi');
      if (rx.test(sanitizedText)) {
        sanitizedText = sanitizedText.replace(rx, rep);
        autoFixes.push({ from: bad, to: rep, rule: r.name });
      }
    }

    const forbidden = [
      ...(r.actions?.forbiddenTerms || []),
      ...(brandProfile?.forbiddenClaims || []),
    ];
    for (const term of forbidden) {
      if (!term) continue;
      if (new RegExp(escapeRx(term), 'i').test(sanitizedText)) {
        violations.push({ term, rule: r.name, severity: r.severity || 'high' });
        requiresApproval = true;
      }
    }
  }

  for (const disc of requiredDisclaimers) {
    if (sanitizedText && !sanitizedText.toLowerCase().includes(disc.toLowerCase())) {
      sanitizedText = `${sanitizedText.trim()}\n\n${disc}`;
      autoFixes.push({ from: 'missing disclaimer', to: disc, rule: 'Required Disclaimer' });
    }
  }

  return { fullContext, matchedRules, promptDirectives, violations, autoFixes, sanitizedText, requiresApproval };
}

const PROFILE_KITS_STORAGE_KEY = 'sentaient_autopilot_profile_kits_v1';

export async function loadBrandProfileKitsClient() {
  const localKits = readJsonStorage(PROFILE_KITS_STORAGE_KEY, {});
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'get_brand_profile_kits' }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.ok) {
        return {
          ok: true,
          kits: { ...localKits, ...(data.kits || {}) },
          apiReadiness: data.apiReadiness || {},
        };
      }
    }
  } catch {
    // Fallback to local
  }
  return { ok: true, kits: localKits, apiReadiness: {} };
}

export async function saveBrandProfileKitClient(brandId, kit) {
  const existing = readJsonStorage(PROFILE_KITS_STORAGE_KEY, {});
  writeJsonStorage(PROFILE_KITS_STORAGE_KEY, { ...existing, [brandId]: kit });
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'save_brand_profile_kit', brandId, kit }),
    });
    const data = await res.json().catch(() => null);
    return { ok: Boolean(res.ok && data?.ok), persisted: Boolean(data?.persisted), kit: data?.kit || kit, data };
  } catch {
    return { ok: true, persisted: false, kit };
  }
}

export async function syncSocialProfileClient({ brandId, platforms, kit }) {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'sync_social_profile', brandId, platforms, kit }),
    });
    const data = await res.json().catch(() => null);
    return { ok: Boolean(res.ok && data?.ok), results: data?.results || [], error: data?.error || null };
  } catch (err) {
    return { ok: false, results: [], error: err.message };
  }
}

export async function loadContentLibraryClient(filters = {}) {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'list_content_library', ...filters }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      return { ok: true, items: data.items || [], totalFiltered: data.totalFiltered || 0, summary: data.summary || {} };
    }
    return { ok: false, items: [], totalFiltered: 0, summary: {}, error: data?.error || `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, items: [], totalFiltered: 0, summary: {}, error: err.message };
  }
}

export async function updateContentItemMetaClient({ id, status, category, tags }) {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'update_content_item_meta', id, status, category, tags }),
    });
    const data = await res.json().catch(() => null);
    return { ok: Boolean(res.ok && data?.ok), data };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function syncLiveAnalyticsClient() {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'run_analytics_sync' }),
    });
    const data = await res.json().catch(() => null);
    return { ok: Boolean(res.ok && data?.ok), data };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function loadReportingConfigClient() {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'get_reporting_config' }),
    });
    const data = await res.json().catch(() => null);
    return {
      ok: Boolean(res.ok && data?.ok),
      reportingConfig: data?.reportingConfig || null,
      channelsReady: data?.channelsReady || {},
      scope: data?.scope || 'local',
    };
  } catch {
    return { ok: false, reportingConfig: null, channelsReady: {}, scope: 'local' };
  }
}

export async function saveReportingConfigClient(reportingConfig) {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'save_reporting_config', reportingConfig }),
    });
    const data = await res.json().catch(() => null);
    return {
      ok: Boolean(res.ok && data?.ok),
      persisted: Boolean(data?.persisted),
      reportingConfig: data?.reportingConfig || reportingConfig,
      error: data?.error || null,
    };
  } catch (err) {
    return { ok: false, persisted: false, error: err?.message || 'Unable to save report settings' };
  }
}

export async function sendDailyReportNowClient(reportingConfig) {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ action: 'send_daily_report_now', reportingConfig }),
    });
    const data = await res.json().catch(() => null);
    return {
      ok: Boolean(res.ok && data?.ok),
      delivery: data?.delivery || {},
      error: data?.error || null,
    };
  } catch (err) {
    return { ok: false, delivery: {}, error: err?.message || 'Unable to send daily report' };
  }
}
