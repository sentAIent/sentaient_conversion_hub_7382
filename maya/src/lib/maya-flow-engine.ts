/**
 * Maya Flow Engine (TypeScript 1:1 mirror of src/services/mayaFlowEngine.js)
 * Shares localStorage key + change event with Embedded Ask Maya.
 * Zero crypto/Web3/NFT terms. Zero secret exposure.
 */

export const MAYA_FLOW_STORAGE_KEY = 'sentaient_maya_flow_v1';
export const MAYA_FLOW_CHANGE_EVENT = 'sentaient-maya-flow-change';
export const MEMORY_SILOS = ['work', 'personal', 'mi_amor', 'private_local'] as const;

export type MemorySilo = (typeof MEMORY_SILOS)[number];

export interface FlowFeedItem {
  id: string;
  kind: 'digest' | 'anomaly' | 'trigger' | 'recipe' | 'inbound';
  title: string;
  summary: string;
  severity: 'info' | 'attention' | 'urgent';
  sourceAppId?: string | null;
  createdAt: string;
  dismissed?: boolean;
}

export interface FlowApprovalItem {
  id: string;
  appId: string;
  appName: string;
  operation: string;
  riskLevel: 'write' | 'financial_sensitive';
  title: string;
  draftText: string;
  params: Record<string, unknown>;
  source: string;
  status: 'pending' | 'approved' | 'rejected';
  executionSummary: string;
  createdAt: string;
  resolvedAt: string | null;
}

export interface FlowTrigger {
  id: string;
  name: string;
  appId: string;
  sourceType?: 'connected_app' | 'sentaient_app';
  metric: string;
  operator: '>' | '>=' | '<' | '<=';
  threshold: number;
  unit: string;
  severity: 'info' | 'attention' | 'urgent';
  enabled: boolean;
  queueApproval: boolean;
  approvalOperation: string;
  approvalTitle: string;
  approvalDraft: string;
  sampleValue: number;
  fireCount: number;
  lastFiredAt: string | null;
}

export interface FlowRecipeStep {
  id: string;
  type: 'read_app' | 'reason' | 'queue_action' | 'notify';
  appId?: string;
  operation?: string;
  label: string;
}

export interface FlowRecipe {
  id: string;
  icon: string;
  name: string;
  description: string;
  steps: FlowRecipeStep[];
  runCount: number;
  lastRunAt: string | null;
}

export interface FlowMissionMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface FlowMission {
  id: string;
  icon: string;
  title: string;
  category: string;
  targetDate: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  linkedAppIds: string[];
  milestones: FlowMissionMilestone[];
}

export interface FlowPerson {
  id: string;
  name: string;
  role: string;
  silo: MemorySilo;
  notes: string;
  followUpDays: number;
  lastTouchAt: string;
}

export interface FlowCommitment {
  id: string;
  text: string;
  personName: string;
  dueHint: string;
  silo: MemorySilo;
  status: 'open' | 'done' | 'snoozed';
  source: string;
  createdAt: string;
}

export interface FlowFact {
  id: string;
  label: string;
  value: string;
  silo: MemorySilo;
  updatedAt: string;
}

export interface FlowInboundItem {
  id: string;
  channel: string;
  sender: string;
  subject: string;
  body: string;
  category: 'travel' | 'receipt' | 'meeting' | 'contract' | 'action_item';
  extracted: { amount: string | null; dateHint: string | null; vendor: string | null };
  summary: string;
  createdAt: string;
}

export interface FlowPrivacySettings {
  masterKillSwitch: boolean;
  retentionHours: number;
  siloIsolation: boolean;
  localOnlyFinancials: boolean;
  lastPurgedAt: string | null;
}

export interface MayaFlowState {
  version: number;
  feedItems: FlowFeedItem[];
  approvals: FlowApprovalItem[];
  triggers: FlowTrigger[];
  recipes: FlowRecipe[];
  missions: FlowMission[];
  memoryGraph: {
    people: FlowPerson[];
    commitments: FlowCommitment[];
    facts: FlowFact[];
  };
  inboundItems: FlowInboundItem[];
  privacy: FlowPrivacySettings;
}

const MAX_FEED_ITEMS = 50;
const MAX_APPROVALS = 60;
const MAX_INBOUND = 40;

export const FLOW_TRIGGER_PRESETS: FlowTrigger[] = [
  { id: 'trig_portfolio_move', name: 'Portfolio Swing Alert (>4%)', appId: 'charles_schwab', metric: 'daily_move_pct', operator: '>', threshold: 4, unit: '%', severity: 'urgent', enabled: true, queueApproval: true, approvalOperation: 'get_holdings', approvalTitle: 'Review portfolio rebalancing memo', approvalDraft: 'Detected a >4% swing in your connected brokerage portfolio. Prepare a rebalancing and risk-check memo for review?', sampleValue: 4.8, fireCount: 0, lastFiredAt: null },
  { id: 'trig_large_spend', name: 'Large Card Charge (>$500)', appId: 'chase_bank', metric: 'transaction_amount', operator: '>', threshold: 500, unit: '$', severity: 'attention', enabled: true, queueApproval: true, approvalOperation: 'get_transactions', approvalTitle: 'Confirm & categorize large charge', approvalDraft: 'Flagged a new card transaction above $500. Confirm legitimate vendor and tag as Personal or Business expense?', sampleValue: 642.5, fireCount: 0, lastFiredAt: null },
  { id: 'trig_meeting_dossier', name: 'Pre-Meeting Attendee Dossier (15m)', appId: 'google_calendar', metric: 'minutes_before_meeting', operator: '<=', threshold: 15, unit: 'min', severity: 'info', enabled: true, queueApproval: false, approvalOperation: 'list_events', approvalTitle: 'Send pre-meeting notes', approvalDraft: 'External meeting starts in 15 minutes — attach your 3-bullet prep brief?', sampleValue: 12, fireCount: 0, lastFiredAt: null },
  { id: 'trig_oura_readiness', name: 'Low Readiness Shift (<65)', appId: 'oura_ring', metric: 'readiness_score', operator: '<', threshold: 65, unit: 'pts', severity: 'attention', enabled: true, queueApproval: true, approvalOperation: 'create_event', approvalTitle: 'Insert afternoon recovery block', approvalDraft: 'Readiness dipped below 65. Queue a 30-minute MindWave recovery & walk block on your calendar today?', sampleValue: 59, fireCount: 0, lastFiredAt: null },
  { id: 'trig_mercury_runway', name: 'Treasury Runway Watch (<12 mos)', appId: 'mercury_banking', metric: 'runway_months', operator: '<', threshold: 12, unit: 'mos', severity: 'urgent', enabled: true, queueApproval: true, approvalOperation: 'get_balances', approvalTitle: 'Draft board cashflow update', approvalDraft: 'Mercury runway crossed below 12 months. Stage an executive burn-reduction memo for review?', sampleValue: 10.6, fireCount: 0, lastFiredAt: null },
  { id: 'trig_contango_fill_sync', name: 'Contango Trade Fill → Liquid GAAP', appId: 'contango', sourceType: 'sentaient_app', metric: 'unreconciled_fills', operator: '>', threshold: 0, unit: 'fills', severity: 'attention', enabled: true, queueApproval: true, approvalOperation: 'sync_tax_lots', approvalTitle: 'Sync Contango fills to Liquid GAAP tax lots', approvalDraft: 'New Contango execution fills are ready for GAAP tax-lot reconciliation inside Liquid. Queue automated sync summary?', sampleValue: 3, fireCount: 0, lastFiredAt: null },
  { id: 'trig_sphinx_hazard_watch', name: 'Sphinx Parcel / Geospatial Hazard Watch', appId: 'sphinx', sourceType: 'sentaient_app', metric: 'hazard_severity_score', operator: '>=', threshold: 7, unit: 'lvl', severity: 'urgent', enabled: true, queueApproval: true, approvalOperation: 'run_compliance_check', approvalTitle: 'Launch Legal Eagle parcel compliance review', approvalDraft: 'Sphinx detected an elevated parcel/geospatial alert (≥7). Stage a Legal Eagle compliance & lease-risk memo?', sampleValue: 8, fireCount: 0, lastFiredAt: null },
  { id: 'trig_autopilot_ctr_watch', name: 'Autopilot Campaign CTR Dip (<1.8%)', appId: 'autopilot', sourceType: 'sentaient_app', metric: 'campaign_ctr_pct', operator: '<', threshold: 1.8, unit: '%', severity: 'attention', enabled: true, queueApproval: true, approvalOperation: 'cast_ab_remix', approvalTitle: 'Cast fresh A/B Maya World avatar remix', approvalDraft: 'Autopilot campaign CTR dipped below 1.8%. Spin up a fresh UGC/Founder A/B hook variant in Autopilot Avatar Studio?', sampleValue: 1.4, fireCount: 0, lastFiredAt: null },
  { id: 'trig_lightspeed_sec_alert', name: 'LightSpeed Edge Posture Shift', appId: 'lightspeed', sourceType: 'sentaient_app', metric: 'open_security_findings', operator: '>', threshold: 0, unit: 'items', severity: 'urgent', enabled: true, queueApproval: true, approvalOperation: 'open_patch_review', approvalTitle: 'Review LightSpeed finding in Matrix', approvalDraft: 'LightSpeed flagged a new edge/CSP posture item. Stage a Matrix remediation brief for approval?', sampleValue: 1, fireCount: 0, lastFiredAt: null },
  { id: 'trig_pyramid_margin_shift', name: 'Pyramid Margin Variance (>3%)', appId: 'pyramid', sourceType: 'sentaient_app', metric: 'margin_variance_pct', operator: '>', threshold: 3, unit: '%', severity: 'attention', enabled: true, queueApproval: false, approvalOperation: 'brief_executive', approvalTitle: 'Deliver Pyramid margin executive brief', approvalDraft: 'Pyramid detected >3% margin variance against forecast. Publish an executive summary to the Today Feed?', sampleValue: 4.1, fireCount: 0, lastFiredAt: null },
  { id: 'trig_icebreaker_venue_surge', name: 'Icebreaker Live Check-In Surge (>25)', appId: 'icebreaker', sourceType: 'sentaient_app', metric: 'live_checkins', operator: '>', threshold: 25, unit: 'ppl', severity: 'info', enabled: true, queueApproval: true, approvalOperation: 'draft_invite_clip', approvalTitle: 'Create Icebreaker avatar invite clip', approvalDraft: 'Live venue check-ins surged above 25. Generate an instant 9:16 Maya World creator invite clip for Icebreaker & Autopilot?', sampleValue: 34, fireCount: 0, lastFiredAt: null },
];

export const FLOW_RECIPE_PRESETS: FlowRecipe[] = [
  { id: 'rec_friday_finance_close', icon: '💳', name: 'Friday Finance Close Pipeline', description: 'Pull Chase & Amex charges → categorize anomalies → stage Notion report & Slack digest for approval.', steps: [{ id: 's1', type: 'read_app', appId: 'chase_bank', label: 'Read Chase weekly transactions' }, { id: 's2', type: 'read_app', appId: 'american_express', label: 'Read Amex card charges' }, { id: 's3', type: 'reason', label: 'Group spend & spot duplicate subscriptions' }, { id: 's4', type: 'queue_action', appId: 'slack', operation: 'post_message', label: 'Queue Slack finance summary for approval' }], runCount: 0, lastRunAt: null },
  { id: 'rec_morning_commute_brief', icon: '🎧', name: 'Morning Commute Audio Brief', description: 'Merge Schwab portfolio + Google Calendar + Gmail urgent threads → emit spoken Today Digest card.', steps: [{ id: 's1', type: 'read_app', appId: 'charles_schwab', label: 'Read Schwab portfolio snapshot' }, { id: 's2', type: 'read_app', appId: 'google_calendar', label: 'Read today’s schedule' }, { id: 's3', type: 'read_app', appId: 'gmail', label: 'Read urgent Gmail threads' }, { id: 's4', type: 'notify', label: 'Publish unified Morning Digest to Today Feed' }], runCount: 0, lastRunAt: null },
  { id: 'rec_low_readiness_reschedule', icon: '💓', name: 'Recovery-Aware Day Rebalance', description: 'Check Oura readiness + calendar density → propose recovery hold if readiness dips.', steps: [{ id: 's1', type: 'read_app', appId: 'oura_ring', label: 'Check Oura readiness & sleep' }, { id: 's2', type: 'read_app', appId: 'google_calendar', label: 'Inspect meeting density' }, { id: 's3', type: 'queue_action', appId: 'google_calendar', operation: 'create_event', label: 'Stage 30m recovery block for approval' }], runCount: 0, lastRunAt: null },
  { id: 'rec_vip_inbox_triage', icon: '✉️', name: 'VIP Inbox to Action Queue', description: 'Scan Gmail priorities → extract action items → stage Notion note & draft reply.', steps: [{ id: 's1', type: 'read_app', appId: 'gmail', label: 'Scan priority inbox threads' }, { id: 's2', type: 'reason', label: 'Extract commitments & follow-up dates' }, { id: 's3', type: 'queue_action', appId: 'gmail', operation: 'send_email', label: 'Queue draft executive reply for approval' }], runCount: 0, lastRunAt: null },
  { id: 'rec_sentaient_deal_room', icon: '🏛️', name: 'sentAIent Deal Room (Sphinx → Legal → Liquid → Maya)', description: 'Pull Sphinx parcel telemetry → audit lease/deed risks in Legal Eagle → project cap-ex in Liquid → brief via Maya.', steps: [{ id: 's1', type: 'read_app', appId: 'sphinx', label: 'Read Sphinx parcel & hazard recon' }, { id: 's2', type: 'read_app', appId: 'legal', label: 'Run Legal Eagle deed & lease clause check' }, { id: 's3', type: 'read_app', appId: 'liquid', label: 'Model Liquid GAAP & cap-ex impact' }, { id: 's4', type: 'notify', label: 'Publish unified Deal Room brief to Today Feed' }], runCount: 0, lastRunAt: null },
  { id: 'rec_sentaient_growth_cast', icon: '🎬', name: 'Growth Cast (Pyramid → Maya Worlds → Autopilot → Icebreaker)', description: 'Pick top Pyramid lever → cast a psychologically tuned Maya World presenter → queue A/B campaign in Autopilot & Icebreaker.', steps: [{ id: 's1', type: 'read_app', appId: 'pyramid', label: 'Identify top Pyramid growth opportunity' }, { id: 's2', type: 'reason', label: 'Cast matching Maya World avatar & human action cues' }, { id: 's3', type: 'queue_action', appId: 'autopilot', operation: 'enqueue_campaign', label: 'Stage 3x A/B campaign in Autopilot Studio' }, { id: 's4', type: 'notify', label: 'Notify ready to publish to Icebreaker & socials' }], runCount: 0, lastRunAt: null },
  { id: 'rec_sentaient_sec_ship', icon: '🛡️', name: 'Secure Ship Gate (Matrix → LightSpeed → Legal Eagle)', description: 'Inspect Matrix release diff → verify LightSpeed zero-trust posture → flag Legal Eagle SLA/IP compliance.', steps: [{ id: 's1', type: 'read_app', appId: 'matrix', label: 'Review Matrix release architecture & tests' }, { id: 's2', type: 'read_app', appId: 'lightspeed', label: 'Verify LightSpeed CSP & edge security gates' }, { id: 's3', type: 'queue_action', appId: 'legal', operation: 'audit_compliance', label: 'Queue Legal Eagle SLA & license sign-off' }], runCount: 0, lastRunAt: null },
];

export const FLOW_MISSION_STARTERS: FlowMission[] = [
  { id: 'mis_wealth_reserve', icon: '🏦', title: 'Build $25K High-Yield Cash Reserve', category: 'finance', targetDate: '2027-06-30', currentValue: 14500, targetValue: 25000, unit: '$', linkedAppIds: ['chase_bank', 'charles_schwab'], milestones: [{ id: 'm1', title: 'Automate bi-weekly savings transfer', done: true }, { id: 'm2', title: 'Audit recurring SaaS & card subscriptions', done: false }, { id: 'm3', title: 'Reach $20K checkpoint', done: false }, { id: 'm4', title: 'Lock in $25K full emergency target', done: false }] },
  { id: 'mis_q2_growth', icon: '🚀', title: 'Ship Q2 Growth & Autopilot Campaign', category: 'work', targetDate: '2027-04-15', currentValue: 2, targetValue: 5, unit: 'launches', linkedAppIds: ['notion', 'slack', 'hubspot'], milestones: [{ id: 'm1', title: 'Finalize messaging & audience segments', done: true }, { id: 'm2', title: 'Record 10 Maya video scripts in Studio', done: true }, { id: 'm3', title: 'Launch multi-channel Autopilot sequence', done: false }, { id: 'm4', title: 'Hit 1,000 qualified conversions', done: false }] },
  { id: 'mis_peak_readiness', icon: '🏃', title: 'Maintain 82+ Avg Oura Readiness', category: 'health', targetDate: '2027-03-31', currentValue: 78, targetValue: 82, unit: 'pts', linkedAppIds: ['oura_ring', 'apple_health'], milestones: [{ id: 'm1', title: 'Consistent 10:30 PM wind-down habit', done: true }, { id: 'm2', title: 'Zero late meetings twice a week', done: false }, { id: 'm3', title: '30-day streak above 80 readiness', done: false }] },
];

function genId(prefix = 'flow'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function stripSecrets(text: string): string {
  return String(text || '').replace(/\b(sk_|pk_|rk_|ya29\.|ghp_|github_pat_|xoxb-|pat-|secret_|ntn_|lin_api_|access-(?:production|sandbox|development)-)[^\s"']+/gi, '[REDACTED]');
}

function emitFlowChange(state: MayaFlowState): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(MAYA_FLOW_CHANGE_EVENT, { detail: state }));
  } catch {}
}

export function createDefaultFlowState(): MayaFlowState {
  return {
    version: 1,
    feedItems: [],
    approvals: [],
    triggers: FLOW_TRIGGER_PRESETS.map((t) => ({ ...t })),
    recipes: FLOW_RECIPE_PRESETS.map((r) => ({ ...r, steps: r.steps.map((s) => ({ ...s })) })),
    missions: FLOW_MISSION_STARTERS.map((m) => ({ ...m, milestones: m.milestones.map((ms) => ({ ...ms })) })),
    memoryGraph: {
      people: [{ id: 'ppl_alex', name: 'Alex Morgan', role: 'Key Partner', silo: 'work', notes: 'Prefers concise bullet summaries before Friday syncs.', followUpDays: 7, lastTouchAt: new Date(Date.now() - 3 * 86400_000).toISOString() }],
      commitments: [],
      facts: [],
    },
    inboundItems: [],
    privacy: { masterKillSwitch: false, retentionHours: 24, siloIsolation: true, localOnlyFinancials: true, lastPurgedAt: null },
  };
}

export function normalizeFlowState(raw: unknown): MayaFlowState {
  const def = createDefaultFlowState();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  const mg = (obj.memoryGraph && typeof obj.memoryGraph === 'object' ? obj.memoryGraph : {}) as Record<string, unknown>;
  const priv = (obj.privacy && typeof obj.privacy === 'object' ? obj.privacy : {}) as Record<string, unknown>;
  return {
    version: 1,
    feedItems: Array.isArray(obj.feedItems) ? (obj.feedItems as FlowFeedItem[]).slice(0, MAX_FEED_ITEMS) : [],
    approvals: Array.isArray(obj.approvals) ? (obj.approvals as FlowApprovalItem[]).slice(0, MAX_APPROVALS) : [],
    triggers: Array.isArray(obj.triggers) && obj.triggers.length > 0 ? (obj.triggers as FlowTrigger[]) : def.triggers,
    recipes: Array.isArray(obj.recipes) && obj.recipes.length > 0 ? (obj.recipes as FlowRecipe[]) : def.recipes,
    missions: Array.isArray(obj.missions) && obj.missions.length > 0 ? (obj.missions as FlowMission[]) : def.missions,
    memoryGraph: {
      people: Array.isArray(mg.people) ? (mg.people as FlowPerson[]) : def.memoryGraph.people,
      commitments: Array.isArray(mg.commitments) ? (mg.commitments as FlowCommitment[]) : [],
      facts: Array.isArray(mg.facts) ? (mg.facts as FlowFact[]) : [],
    },
    inboundItems: Array.isArray(obj.inboundItems) ? (obj.inboundItems as FlowInboundItem[]).slice(0, MAX_INBOUND) : [],
    privacy: {
      masterKillSwitch: Boolean(priv.masterKillSwitch),
      retentionHours: Number.isFinite(Number(priv.retentionHours)) ? Number(priv.retentionHours) : 24,
      siloIsolation: priv.siloIsolation !== false,
      localOnlyFinancials: priv.localOnlyFinancials !== false,
      lastPurgedAt: priv.lastPurgedAt ? String(priv.lastPurgedAt) : null,
    },
  };
}

export function loadFlowState(): MayaFlowState {
  if (typeof localStorage === 'undefined') return createDefaultFlowState();
  try {
    const raw = localStorage.getItem(MAYA_FLOW_STORAGE_KEY);
    return raw ? normalizeFlowState(JSON.parse(raw)) : createDefaultFlowState();
  } catch {
    return createDefaultFlowState();
  }
}

export function saveFlowState(state: MayaFlowState, opts: { emit?: boolean } = {}): MayaFlowState {
  const { emit = true } = opts;
  const normalized = normalizeFlowState(state);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MAYA_FLOW_STORAGE_KEY, JSON.stringify(normalized));
    } catch {}
  }
  if (emit) emitFlowChange(normalized);
  return normalized;
}

export function computeMissionPercent(mission?: FlowMission | null): number {
  if (!mission) return 0;
  const ms = Array.isArray(mission.milestones) ? mission.milestones : [];
  const milestonePct = ms.length > 0 ? (ms.filter((m) => m.done).length / ms.length) * 100 : null;
  const target = Number(mission.targetValue || 0);
  const current = Number(mission.currentValue || 0);
  const metricPct = target > 0 ? Math.min(100, Math.max(0, (current / target) * 100)) : null;
  if (milestonePct !== null && metricPct !== null) return Math.round(milestonePct * 0.5 + metricPct * 0.5);
  return Math.round(milestonePct ?? metricPct ?? 0);
}

export function buildTodayDigest(opts: {
  habitsState?: { habits?: Array<{ enabled?: boolean; title?: string }> } | null;
  connectionsState?: { connections?: Record<string, { mode?: string }> } | null;
  flowState?: MayaFlowState | null;
} = {}) {
  const ms = normalizeFlowState(opts.flowState || loadFlowState());
  const habits = Array.isArray(opts.habitsState?.habits) ? opts.habitsState!.habits! : [];
  const activeHabits = habits.filter((h) => h.enabled);
  const conns = opts.connectionsState?.connections ? Object.values(opts.connectionsState.connections) : [];
  const openCommitments = ms.memoryGraph.commitments.filter((c) => c.status === 'open');
  const pendingApprovals = ms.approvals.filter((a) => a.status === 'pending');

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const cards = [
    {
      id: 'digest_habits',
      kind: 'digest' as const,
      severity: 'info' as const,
      title: `${activeHabits.length} Active Habit${activeHabits.length === 1 ? '' : 's'}`,
      summary: activeHabits.length > 0
        ? `Next up: ${activeHabits[0].title || 'Scheduled Habit'}. Your autonomous Flow schedule is ${ms.privacy.masterKillSwitch ? 'PAUSED' : 'running normally'}.`
        : 'No active habits scheduled yet — browse the 16 Flow templates to start.',
    },
    {
      id: 'digest_apps',
      kind: 'digest' as const,
      severity: 'info' as const,
      title: `${conns.length} Connected App${conns.length === 1 ? '' : 's'}`,
      summary: conns.length > 0
        ? `${conns.filter((c) => c.mode === 'live').length} live API · ${conns.filter((c) => c.mode !== 'live').length} sandbox preview ready for briefings.`
        : 'Link brokerages, banks, calendars, or health apps to power real-time digests.',
    },
  ];

  const anomalies: Array<{ id: string; severity: 'attention' | 'urgent'; title: string; summary: string }> = [];
  if (pendingApprovals.length > 0) {
    anomalies.push({ id: 'anom_approvals', severity: 'attention', title: `${pendingApprovals.length} Action${pendingApprovals.length === 1 ? '' : 's'} Waiting for Approval`, summary: `Top item: ${pendingApprovals[0].title}. Review in the Approvals tab before execution.` });
  }
  if (openCommitments.length > 0) {
    anomalies.push({ id: 'anom_commitments', severity: 'attention', title: `${openCommitments.length} Open Commitment${openCommitments.length === 1 ? '' : 's'}`, summary: `Reminder: ${openCommitments[0].text}` });
  }
  if (ms.privacy.masterKillSwitch) {
    anomalies.push({ id: 'anom_paused', severity: 'urgent', title: 'Master Kill Switch Active', summary: 'All autonomous habits and background runs are currently paused.' });
  }

  const headline = `${greeting} — ${pendingApprovals.length} approval${pendingApprovals.length === 1 ? '' : 's'}, ${openCommitments.length} open loop${openCommitments.length === 1 ? '' : 's'}, ${activeHabits.length} active habit${activeHabits.length === 1 ? '' : 's'}.`;
  const digest = { greeting, headline, cards, anomalies, generatedAt: new Date().toISOString() };
  return { ...digest, audioScript: buildCommuteAudioScript(digest, ms) };
}

export function buildCommuteAudioScript(
  digest: { greeting?: string; headline?: string; cards?: Array<{ title: string; summary: string }>; anomalies?: Array<{ title: string; summary: string }> },
  flowState?: MayaFlowState | null
): string {
  const parts = [`${digest?.greeting || 'Hello'}. Here is your Maya Flow briefing.`, digest?.headline || ''];
  for (const card of digest?.cards || []) parts.push(`${card.title}. ${card.summary}`);
  for (const anom of digest?.anomalies || []) parts.push(`Heads up: ${anom.title}. ${anom.summary}`);
  const topMission = flowState?.missions?.[0];
  if (topMission) parts.push(`Mission check: ${topMission.title} is at ${computeMissionPercent(topMission)} percent.`);
  parts.push('Say anything to jump straight into an item or approve pending actions.');
  return parts.filter(Boolean).join(' ').replace(/[*#_`~>]/g, '').replace(/\s+/g, ' ').trim();
}

export function pushFeedItem(stateInput: MayaFlowState, item: Partial<FlowFeedItem>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const entry: FlowFeedItem = {
    id: item.id || genId('feed'),
    kind: item.kind || 'digest',
    title: String(item.title || 'Flow Update').slice(0, 120),
    summary: stripSecrets(String(item.summary || '').slice(0, 420)),
    severity: item.severity || 'info',
    sourceAppId: item.sourceAppId || null,
    createdAt: item.createdAt || new Date().toISOString(),
    dismissed: false,
  };
  return saveFlowState({ ...state, feedItems: [entry, ...state.feedItems].slice(0, MAX_FEED_ITEMS) });
}

export function dismissFeedItem(stateInput: MayaFlowState, itemId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, feedItems: state.feedItems.map((f) => (f.id === itemId ? { ...f, dismissed: true } : f)) });
}

export function enqueueApproval(stateInput: MayaFlowState, item: Partial<FlowApprovalItem>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const entry: FlowApprovalItem = {
    id: item.id || genId('apr'),
    appId: String(item.appId || 'gmail'),
    appName: String(item.appName || item.appId || 'App'),
    operation: String(item.operation || 'execute'),
    riskLevel: item.riskLevel === 'financial_sensitive' ? 'financial_sensitive' : 'write',
    title: String(item.title || 'Pending Action').slice(0, 120),
    draftText: stripSecrets(String(item.draftText || '').slice(0, 1200)),
    params: item.params && typeof item.params === 'object' ? item.params : {},
    source: item.source || 'chat',
    status: 'pending',
    executionSummary: '',
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };
  return saveFlowState({ ...state, approvals: [entry, ...state.approvals].slice(0, MAX_APPROVALS) });
}

export function updateApprovalDraft(stateInput: MayaFlowState, approvalId: string, draftText: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({
    ...state,
    approvals: state.approvals.map((a) => (a.id === approvalId ? { ...a, draftText: stripSecrets(String(draftText || '').slice(0, 1200)) } : a)),
  });
}

export function resolveApproval(stateInput: MayaFlowState, approvalId: string, decision: 'approved' | 'rejected', executionSummary = ''): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const status = decision === 'rejected' ? 'rejected' : 'approved';
  return saveFlowState({
    ...state,
    approvals: state.approvals.map((a) =>
      a.id === approvalId
        ? { ...a, status, executionSummary: stripSecrets(String(executionSummary || (status === 'approved' ? 'Approved & executed.' : 'Rejected by user.')).slice(0, 400)), resolvedAt: new Date().toISOString() }
        : a
    ),
  });
}

export function getPendingApprovalsCount(stateInput: MayaFlowState): number {
  return normalizeFlowState(stateInput).approvals.filter((a) => a.status === 'pending').length;
}

export function upsertTrigger(stateInput: MayaFlowState, trigger: Partial<FlowTrigger>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const id = trigger.id || genId('trig');
  const existing = state.triggers.find((t) => t.id === id);
  const merged: FlowTrigger = {
    id,
    name: String(trigger.name || 'Custom Threshold Trigger').slice(0, 80),
    appId: String(trigger.appId || 'charles_schwab'),
    metric: String(trigger.metric || 'value'),
    operator: trigger.operator && ['>', '>=', '<', '<='].includes(trigger.operator) ? trigger.operator : '>',
    threshold: Number(trigger.threshold ?? 0),
    unit: String(trigger.unit || ''),
    severity: trigger.severity || 'attention',
    enabled: trigger.enabled !== false,
    queueApproval: Boolean(trigger.queueApproval),
    approvalOperation: trigger.approvalOperation || 'get_balances',
    approvalTitle: trigger.approvalTitle || `Action for ${trigger.name || 'Trigger'}`,
    approvalDraft: trigger.approvalDraft || 'Trigger threshold crossed. Review and approve next step.',
    sampleValue: Number(trigger.sampleValue ?? Number(trigger.threshold ?? 0) + 1),
    fireCount: existing?.fireCount || 0,
    lastFiredAt: existing?.lastFiredAt || null,
  };
  return saveFlowState({ ...state, triggers: existing ? state.triggers.map((t) => (t.id === id ? merged : t)) : [merged, ...state.triggers] });
}

export function toggleTrigger(stateInput: MayaFlowState, triggerId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, triggers: state.triggers.map((t) => (t.id === triggerId ? { ...t, enabled: !t.enabled } : t)) });
}

export function deleteTrigger(stateInput: MayaFlowState, triggerId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, triggers: state.triggers.filter((t) => t.id !== triggerId) });
}

export function evaluateTriggerNow(stateInput: MayaFlowState, triggerId: string, simulatedSample?: number): { fired: boolean; value?: number; state: MayaFlowState } {
  const state = normalizeFlowState(stateInput);
  const trigger = state.triggers.find((t) => t.id === triggerId);
  if (!trigger) return { fired: false, state };
  const value = simulatedSample !== undefined ? Number(simulatedSample) : Number(trigger.sampleValue ?? trigger.threshold);
  const th = Number(trigger.threshold);
  const fired = trigger.operator === '>' ? value > th : trigger.operator === '>=' ? value >= th : trigger.operator === '<' ? value < th : value <= th;
  if (!fired) return { fired: false, value, state };

  const nowIso = new Date().toISOString();
  let nextState: MayaFlowState = {
    ...state,
    triggers: state.triggers.map((t) => (t.id === triggerId ? { ...t, fireCount: (t.fireCount || 0) + 1, lastFiredAt: nowIso } : t)),
  };
  nextState = pushFeedItem(nextState, {
    kind: 'trigger',
    severity: trigger.severity,
    sourceAppId: trigger.appId,
    title: `Trigger Fired: ${trigger.name}`,
    summary: `Observed ${value}${trigger.unit} (${trigger.operator} ${trigger.threshold}${trigger.unit}) on ${trigger.appId.replace(/_/g, ' ')}.`,
  });
  if (trigger.queueApproval) {
    nextState = enqueueApproval(nextState, {
      appId: trigger.appId,
      appName: trigger.appId.replace(/_/g, ' '),
      operation: trigger.approvalOperation || 'review',
      riskLevel: /schwab|alpaca|chase|amex|mercury|plaid/i.test(trigger.appId) ? 'financial_sensitive' : 'write',
      title: trigger.approvalTitle || `Review ${trigger.name}`,
      draftText: trigger.approvalDraft || `Triggered at ${value}${trigger.unit}.`,
      source: 'trigger',
    });
  }
  return { fired: true, value, state: nextState };
}

export function upsertRecipe(stateInput: MayaFlowState, recipe: Partial<FlowRecipe>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const id = recipe.id || genId('rec');
  const existing = state.recipes.find((r) => r.id === id);
  const merged: FlowRecipe = {
    id,
    icon: recipe.icon || '⚡',
    name: String(recipe.name || 'Custom Recipe').slice(0, 80),
    description: String(recipe.description || '').slice(0, 240),
    steps: Array.isArray(recipe.steps) ? recipe.steps : [],
    runCount: existing?.runCount || 0,
    lastRunAt: existing?.lastRunAt || null,
  };
  return saveFlowState({ ...state, recipes: existing ? state.recipes.map((r) => (r.id === id ? merged : r)) : [merged, ...state.recipes] });
}

export function deleteRecipe(stateInput: MayaFlowState, recipeId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, recipes: state.recipes.filter((r) => r.id !== recipeId) });
}

export async function runRecipeExecution(
  stateInput: MayaFlowState,
  recipeId: string,
  opts: { connectionsState?: unknown; executeAppFn?: ((args: { appId: string; state?: unknown }) => Promise<{ summary?: string }>) | null } = {}
): Promise<{ ok: boolean; state: MayaFlowState; stepResults: Array<{ stepId: string; label: string; summary: string }> }> {
  let state = normalizeFlowState(stateInput);
  const recipe = state.recipes.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, state, stepResults: [] };

  const stepResults: Array<{ stepId: string; label: string; summary: string }> = [];
  for (const step of recipe.steps || []) {
    if (step.type === 'read_app' && step.appId) {
      let summary = `Read ${step.appId.replace(/_/g, ' ')} snapshot.`;
      if (typeof opts.executeAppFn === 'function') {
        try {
          const out = await opts.executeAppFn({ appId: step.appId, state: opts.connectionsState });
          if (out?.summary) summary = out.summary;
        } catch {}
      }
      stepResults.push({ stepId: step.id, label: step.label, summary });
    } else if (step.type === 'reason') {
      stepResults.push({ stepId: step.id, label: step.label, summary: `Synthesized ${stepResults.length} source input(s) into actionable priorities.` });
    } else if (step.type === 'queue_action') {
      state = enqueueApproval(state, {
        appId: step.appId || 'slack',
        appName: String(step.appId || 'action').replace(/_/g, ' '),
        operation: step.operation || 'post_message',
        riskLevel: /schwab|alpaca|chase|amex|mercury/i.test(String(step.appId || '')) ? 'financial_sensitive' : 'write',
        title: `${recipe.name}: ${step.label}`,
        draftText: stepResults.map((s) => `• ${s.summary}`).join('\n') || recipe.description,
        source: 'recipe',
      });
      stepResults.push({ stepId: step.id, label: step.label, summary: 'Staged action inside Approvals Queue.' });
    } else {
      stepResults.push({ stepId: step.id, label: step.label, summary: 'Published briefing card to Today Feed.' });
    }
  }

  const nowIso = new Date().toISOString();
  state = saveFlowState({ ...state, recipes: state.recipes.map((r) => (r.id === recipeId ? { ...r, runCount: (r.runCount || 0) + 1, lastRunAt: nowIso } : r)) });
  state = pushFeedItem(state, { kind: 'recipe', severity: 'info', title: `Recipe Completed: ${recipe.name}`, summary: stepResults.map((s) => s.summary).join(' · ').slice(0, 380) });
  return { ok: true, state, stepResults };
}

export function upsertMission(stateInput: MayaFlowState, mission: Partial<FlowMission>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const id = mission.id || genId('mis');
  const existing = state.missions.find((m) => m.id === id);
  const merged: FlowMission = {
    id,
    icon: mission.icon || '🎯',
    title: String(mission.title || 'New Mission').slice(0, 90),
    category: mission.category || 'personal',
    targetDate: mission.targetDate || '2027-06-30',
    currentValue: Number(mission.currentValue ?? 0),
    targetValue: Number(mission.targetValue ?? 100),
    unit: String(mission.unit || '%'),
    linkedAppIds: Array.isArray(mission.linkedAppIds) ? mission.linkedAppIds : [],
    milestones: Array.isArray(mission.milestones) && mission.milestones.length > 0 ? mission.milestones : [{ id: genId('ms'), title: 'Define first weekly habit checkpoint', done: false }],
  };
  return saveFlowState({ ...state, missions: existing ? state.missions.map((m) => (m.id === id ? merged : m)) : [merged, ...state.missions] });
}

export function toggleMissionMilestone(stateInput: MayaFlowState, missionId: string, milestoneId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({
    ...state,
    missions: state.missions.map((m) =>
      m.id === missionId ? { ...m, milestones: (m.milestones || []).map((ms) => (ms.id === milestoneId ? { ...ms, done: !ms.done } : ms)) } : m
    ),
  });
}

export function updateMissionProgress(stateInput: MayaFlowState, missionId: string, currentValue: number): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, missions: state.missions.map((m) => (m.id === missionId ? { ...m, currentValue: Math.max(0, Number(currentValue || 0)) } : m)) });
}

export function deleteMission(stateInput: MayaFlowState, missionId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, missions: state.missions.filter((m) => m.id !== missionId) });
}

export function upsertPerson(stateInput: MayaFlowState, person: Partial<FlowPerson>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const id = person.id || genId('ppl');
  const existing = state.memoryGraph.people.find((p) => p.id === id);
  const merged: FlowPerson = {
    id,
    name: String(person.name || 'Contact').trim().slice(0, 80),
    role: String(person.role || '').trim().slice(0, 80),
    silo: person.silo && MEMORY_SILOS.includes(person.silo) ? person.silo : 'work',
    notes: stripSecrets(String(person.notes || '').slice(0, 300)),
    followUpDays: Math.max(1, Number(person.followUpDays || 14)),
    lastTouchAt: person.lastTouchAt || new Date().toISOString(),
  };
  return saveFlowState({ ...state, memoryGraph: { ...state.memoryGraph, people: existing ? state.memoryGraph.people.map((p) => (p.id === id ? merged : p)) : [merged, ...state.memoryGraph.people] } });
}

export function deletePerson(stateInput: MayaFlowState, personId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, memoryGraph: { ...state.memoryGraph, people: state.memoryGraph.people.filter((p) => p.id !== personId) } });
}

export function addCommitment(stateInput: MayaFlowState, commitment: Partial<FlowCommitment>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const entry: FlowCommitment = {
    id: commitment.id || genId('cmt'),
    text: stripSecrets(String(commitment.text || '').trim().slice(0, 260)),
    personName: String(commitment.personName || '').trim().slice(0, 60),
    dueHint: String(commitment.dueHint || '').trim().slice(0, 40),
    silo: commitment.silo && MEMORY_SILOS.includes(commitment.silo) ? commitment.silo : 'work',
    status: 'open',
    source: commitment.source || 'manual',
    createdAt: new Date().toISOString(),
  };
  if (!entry.text) return state;
  return saveFlowState({ ...state, memoryGraph: { ...state.memoryGraph, commitments: [entry, ...state.memoryGraph.commitments].slice(0, 60) } });
}

export function setCommitmentStatus(stateInput: MayaFlowState, commitmentId: string, status: 'open' | 'done' | 'snoozed'): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, memoryGraph: { ...state.memoryGraph, commitments: state.memoryGraph.commitments.map((c) => (c.id === commitmentId ? { ...c, status } : c)) } });
}

export function deleteCommitment(stateInput: MayaFlowState, commitmentId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, memoryGraph: { ...state.memoryGraph, commitments: state.memoryGraph.commitments.filter((c) => c.id !== commitmentId) } });
}

export function upsertMemoryFact(stateInput: MayaFlowState, fact: Partial<FlowFact>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  const id = fact.id || genId('fact');
  const existing = state.memoryGraph.facts.find((f) => f.id === id);
  const merged: FlowFact = {
    id,
    label: String(fact.label || 'Note').trim().slice(0, 60),
    value: stripSecrets(String(fact.value || '').trim().slice(0, 300)),
    silo: fact.silo && MEMORY_SILOS.includes(fact.silo) ? fact.silo : 'personal',
    updatedAt: new Date().toISOString(),
  };
  return saveFlowState({ ...state, memoryGraph: { ...state.memoryGraph, facts: existing ? state.memoryGraph.facts.map((f) => (f.id === id ? merged : f)) : [merged, ...state.memoryGraph.facts] } });
}

export function deleteMemoryFact(stateInput: MayaFlowState, factId: string): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, memoryGraph: { ...state.memoryGraph, facts: state.memoryGraph.facts.filter((f) => f.id !== factId) } });
}

export function extractCommitmentsFromText(text: string): Array<Partial<FlowCommitment>> {
  const input = String(text || '').trim();
  if (input.length < 10) return [];
  const patterns = [
    /\bi\s+(?:promised|committed|told|owe)\s+([A-Z][a-z]+)?\s*(?:i'd|to|that\s+i\s+would)?\s*([^.,;\n]{6,100})/i,
    /\b(?:need to|have to|must|remind me to)\s+(send|call|email|follow up with|deliver|finish|pay|book)\s+([^.,;\n]{4,90})/i,
  ];
  const results: Array<Partial<FlowCommitment>> = [];
  for (const re of patterns) {
    const m = re.exec(input);
    if (m) {
      const dueMatch = /\b(today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|by\s+[A-Z][a-z]+\s+\d{1,2})\b/i.exec(input);
      results.push({
        text: m[0].trim().slice(0, 160),
        personName: m[1] && /^[A-Z]/.test(m[1]) ? m[1] : '',
        dueHint: dueMatch ? dueMatch[1] : '',
        silo: /\bmi\s+amor\b|\bdate\b|\banniversary\b/i.test(input) ? 'mi_amor' : /\bdeck\b|\bclient\b|\binvestor\b|\bboard\b/i.test(input) ? 'work' : 'personal',
        source: 'chat',
      });
    }
  }
  return results;
}

export function buildSafeFlowContextForMaya(stateInput: MayaFlowState, activeSilo: MemorySilo | 'all' = 'all') {
  const state = normalizeFlowState(stateInput);
  const isolate = state.privacy.siloIsolation !== false;
  const allowed = (silo: MemorySilo) => {
    if (silo === 'private_local') return false;
    if (!isolate || activeSilo === 'all') return true;
    return silo === activeSilo;
  };
  const openLoops = state.memoryGraph.commitments.filter((c) => c.status === 'open' && allowed(c.silo));
  const pendingCount = state.approvals.filter((a) => a.status === 'pending').length;
  const facts = state.memoryGraph.facts.filter((f) => allowed(f.silo)).slice(0, 6);
  const summary = [
    `Flow Status: ${state.privacy.masterKillSwitch ? 'PAUSED (Kill Switch ON)' : 'Active'}.`,
    `Pending approvals: ${pendingCount}.`,
    openLoops.length > 0 ? `Open loops (${openLoops.length}): ${openLoops.slice(0, 3).map((c) => c.text).join(' | ')}.` : '',
    facts.length > 0 ? `Key facts: ${facts.map((f) => `${f.label}: ${f.value}`).join(' | ')}.` : '',
  ].filter(Boolean).join(' ');
  return { paused: state.privacy.masterKillSwitch, pendingApprovals: pendingCount, openCommitments: openLoops.length, factsCount: facts.length, summary };
}

export function classifyInboundMessage(rawMsg: { channel?: string; sender?: string; subject?: string; body?: string } = {}) {
  const { channel = 'email', sender = '', subject = '', body = '' } = rawMsg;
  const combined = `${subject}\n${body}`.trim();
  const lower = combined.toLowerCase();
  const amountMatch = /\$\s?([0-9][0-9,]*(?:\.[0-9]{2})?)/.exec(combined);
  const dateMatch = /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:,\s*\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/i.exec(combined);
  const vendorMatch = /\bfrom\s+([A-Z][A-Za-z0-9\s&.-]{2,30})/.exec(combined);

  let category: FlowInboundItem['category'] = 'action_item';
  let suggestedApproval: Partial<FlowApprovalItem> | null = null;
  let suggestedCommitment: Partial<FlowCommitment> | null = null;

  if (/\bflight\b|\bhotel\b|\bairline\b|\bboarding\b|\bconfirmation\b|\bairbnb\b|\breservation\b/.test(lower)) {
    category = 'travel';
    suggestedApproval = { appId: 'google_calendar', appName: 'Google Calendar', operation: 'create_event', riskLevel: 'write', title: `Add travel itinerary${dateMatch ? ` (${dateMatch[1]})` : ''}`, draftText: `Create calendar block from forwarded ${channel}: "${combined.slice(0, 180)}"`, source: 'inbound' };
  } else if (/\breceipt\b|\binvoice\b|\bcharged\b|\bpayment\b|\border\s+total\b|\btax\b/.test(lower) || amountMatch) {
    category = 'receipt';
    suggestedApproval = { appId: 'chase_bank', appName: 'Liquid / Banking', operation: 'reconcile_ledger', riskLevel: 'financial_sensitive', title: `Log ${amountMatch ? `$${amountMatch[1]}` : 'receipt'} expense${vendorMatch ? ` · ${vendorMatch[1].trim()}` : ''}`, draftText: `Categorize forwarded receipt (${amountMatch ? `$${amountMatch[1]}` : 'amount pending'}) from ${sender || vendorMatch?.[1]?.trim() || 'vendor'}.`, source: 'inbound' };
  } else if (/\bnda\b|\bmsa\b|\bcontract\b|\bagreement\b|\bsignature\b|\bdocusign\b/.test(lower)) {
    category = 'contract';
    suggestedApproval = { appId: 'notion', appName: 'Legal & Notion', operation: 'create_item', riskLevel: 'write', title: `File contract summary: ${subject || 'Agreement'}`, draftText: 'Save forwarded agreement key dates & obligations for Legal Eagle review.', source: 'inbound' };
  } else if (/\bmeeting\b|\bcall\b|\bzoom\b|\binvite\b|\bcalendar\b|\bschedule\b/.test(lower)) {
    category = 'meeting';
    suggestedApproval = { appId: 'google_calendar', appName: 'Google Calendar', operation: 'create_event', riskLevel: 'write', title: `Schedule meeting${dateMatch ? ` (${dateMatch[1]})` : ''}`, draftText: `Create calendar invite from forwarded ${channel}: "${combined.slice(0, 160)}"`, source: 'inbound' };
  } else {
    suggestedCommitment = { text: (subject || body).slice(0, 140), personName: sender || '', dueHint: dateMatch ? dateMatch[1] : '', silo: 'work', source: 'inbound' };
  }

  return {
    category,
    extracted: { amount: amountMatch ? `$${amountMatch[1]}` : null, dateHint: dateMatch ? dateMatch[1] : null, vendor: vendorMatch ? vendorMatch[1].trim() : sender || null },
    summary: `Classified as ${category.replace('_', ' ')}${amountMatch ? ` · $${amountMatch[1]}` : ''}${dateMatch ? ` · ${dateMatch[1]}` : ''}.`,
    suggestedApproval,
    suggestedCommitment,
  };
}

export function ingestInboundMessage(stateInput: MayaFlowState, rawMsg: { channel?: string; sender?: string; subject?: string; body?: string } = {}) {
  let state = normalizeFlowState(stateInput);
  const classified = classifyInboundMessage(rawMsg);
  const item: FlowInboundItem = {
    id: genId('inb'),
    channel: rawMsg.channel || 'email',
    sender: String(rawMsg.sender || 'Forwarded').slice(0, 80),
    subject: stripSecrets(String(rawMsg.subject || '').slice(0, 120)),
    body: stripSecrets(String(rawMsg.body || '').slice(0, 800)),
    category: classified.category,
    extracted: classified.extracted,
    summary: classified.summary,
    createdAt: new Date().toISOString(),
  };
  state = saveFlowState({ ...state, inboundItems: [item, ...state.inboundItems].slice(0, MAX_INBOUND) });
  state = pushFeedItem(state, { kind: 'inbound', severity: classified.category === 'contract' ? 'attention' : 'info', title: `Inbound ${classified.category.replace('_', ' ')}: ${item.subject || item.sender}`, summary: `${classified.summary} — "${item.body.slice(0, 140)}"` });
  if (classified.suggestedApproval) state = enqueueApproval(state, classified.suggestedApproval);
  if (classified.suggestedCommitment) state = addCommitment(state, classified.suggestedCommitment);
  return { item, classified, state };
}

export function updatePrivacySettings(stateInput: MayaFlowState, patch: Partial<FlowPrivacySettings>): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, privacy: { ...state.privacy, ...patch } });
}

export function toggleMasterKillSwitch(stateInput: MayaFlowState): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return updatePrivacySettings(state, { masterKillSwitch: !state.privacy.masterKillSwitch });
}

export function purgeExternalCache(stateInput: MayaFlowState): MayaFlowState {
  const state = normalizeFlowState(stateInput);
  return saveFlowState({ ...state, feedItems: [], inboundItems: [], privacy: { ...state.privacy, lastPurgedAt: new Date().toISOString() } });
}

export function exportSanitizedFlowJson(stateInput: MayaFlowState): string {
  const state = normalizeFlowState(stateInput);
  return stripSecrets(JSON.stringify({
    schema: 'sentaient_maya_flow_v1',
    privateLocalExcluded: true,
    exportedAt: new Date().toISOString(),
    missions: state.missions,
    triggers: state.triggers,
    recipes: state.recipes,
    memoryGraph: {
      people: state.memoryGraph.people.filter((p) => p.silo !== 'private_local'),
      commitments: state.memoryGraph.commitments.filter((c) => c.silo !== 'private_local'),
      facts: state.memoryGraph.facts.filter((f) => f.silo !== 'private_local'),
    },
    privacy: state.privacy,
  }, null, 2));
}
