import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT, REPO_ROOT, loadPublisherEnv } from './env.mjs';
import { loadPublishLedgerSynced, loadRemoteJsonState, saveRemoteJsonState } from './library-publisher.mjs';
import { loadScheduleConfigSynced, getLocalTimeParts } from './schedule-config.mjs';
import { isValidSecret, refreshXOAuth2Token, refreshTikTokOAuth2Token } from './direct-publishers.mjs';

const execFileAsync = promisify(execFile);

export const DEFAULT_HEALTH_STATE_PATH = path.join(PUBLISHER_ROOT, 'data', 'health-incidents.json');
export const REMOTE_HEALTH_OBJECT = 'health-incidents.json';
const DEFAULT_SUPABASE_PROJECT_URL = 'https://iutmwkcfbxtdxbsfnnio.supabase.co';
const REQUIRED_BUCKETS = ['autopilot-secrets', 'autopilot-media'];
const META_GRAPH_VERSION = 'v22.0';

function redactSecrets(raw) {
  return String(raw || '')
    .replace(/\bEA[A-Za-z0-9]{16,}\b/g, '[META_TOKEN_REDACTED]')
    .replace(/\bAQ[A-Za-z0-9_-]{16,}\b/g, '[TOKEN_REDACTED]')
    .replace(/\bsb_secret_[A-Za-z0-9_-]+\b/g, '[SB_SECRET_REDACTED]')
    .replace(/\bBearer\s+[A-Za-z0-9._-]{16,}\b/gi, 'Bearer [REDACTED]')
    .replace(/bot\d{6,}:[A-Za-z0-9_-]{20,}/g, 'bot[REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\b/g, '[JWT_REDACTED]');
}

function formatDuration(ms) {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalMin = Math.round(safeMs / 60000);
  if (totalMin < 60) return `${totalMin}m`;
  const hrs = Math.floor(totalMin / 60);
  const rem = totalMin % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function createEmptyHealthState() {
  return {
    version: '1.0.0',
    lastHealthCheckAt: null,
    lastHealthyPublishAt: null,
    totalSelfHealsAttempted: 0,
    totalSelfHealsSucceeded: 0,
    incidents: {},
    recentHistory: [],
  };
}

function resolveSupabaseConfig(env = process.env) {
  const supabaseUrl = (
    env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    env.SUPABASE_URL ||
    env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_PROJECT_URL
  )
    .trim()
    .replace(/\/+$/, '');
  const supabaseKey = (
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_KEY ||
    env.SUPABASE_KEY ||
    env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
    ''
  ).trim();
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('dummy.supabase.co')) return null;
  return { supabaseUrl, supabaseKey };
}

function mergeHealthStates(local = {}, remote = {}) {
  const base = createEmptyHealthState();
  const merged = {
    ...base,
    ...remote,
    ...local,
    incidents: { ...(remote?.incidents || {}), ...(local?.incidents || {}) },
    recentHistory: [],
  };

  // For each incident key, prefer the fresher state (later resolvedAt / updatedAt / lastAlertSentAt)
  const keys = new Set([...Object.keys(remote?.incidents || {}), ...Object.keys(local?.incidents || {})]);
  for (const k of keys) {
    const r = remote?.incidents?.[k];
    const l = local?.incidents?.[k];
    if (r && !l) {
      merged.incidents[k] = r;
    } else if (l && !r) {
      merged.incidents[k] = l;
    } else if (r && l) {
      const rTs = new Date(r.updatedAt || r.resolvedAt || r.lastAlertSentAt || r.openedAt || 0).getTime();
      const lTs = new Date(l.updatedAt || l.resolvedAt || l.lastAlertSentAt || l.openedAt || 0).getTime();
      merged.incidents[k] = lTs >= rTs ? l : r;
    }
  }

  merged.totalSelfHealsAttempted = Math.max(
    Number(local?.totalSelfHealsAttempted) || 0,
    Number(remote?.totalSelfHealsAttempted) || 0
  );
  merged.totalSelfHealsSucceeded = Math.max(
    Number(local?.totalSelfHealsSucceeded) || 0,
    Number(remote?.totalSelfHealsSucceeded) || 0
  );

  const histByKey = new Map();
  for (const h of [...(remote?.recentHistory || []), ...(local?.recentHistory || [])]) {
    if (!h?.id) continue;
    const key = `${h.id}::${h.event}::${h.at}`;
    if (!histByKey.has(key)) histByKey.set(key, h);
  }
  merged.recentHistory = Array.from(histByKey.values())
    .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
    .slice(0, 30);

  return merged;
}

export async function loadHealthStateSynced({
  statePath = DEFAULT_HEALTH_STATE_PATH,
  env = process.env,
} = {}) {
  let local = null;
  if (statePath && fs.existsSync(statePath)) {
    try {
      local = JSON.parse(fs.readFileSync(statePath, 'utf-8'));
    } catch {
      local = null;
    }
  }
  const remote = await loadRemoteJsonState(REMOTE_HEALTH_OBJECT, env).catch(() => null);
  if (!local && !remote) return createEmptyHealthState();
  return mergeHealthStates(local || {}, remote || {});
}

export async function saveHealthStateSynced(
  state,
  { statePath = DEFAULT_HEALTH_STATE_PATH, env = process.env } = {}
) {
  const payload = {
    ...createEmptyHealthState(),
    ...state,
    recentHistory: Array.isArray(state?.recentHistory) ? state.recentHistory.slice(0, 30) : [],
  };
  if (statePath) {
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');
  }
  const persisted = await saveRemoteJsonState(REMOTE_HEALTH_OBJECT, payload, env);
  return { persisted, state: payload };
}

/**
 * Escalating reminder cadence so alerts remain persistent until resolved
 * without flooding notification channels:
 * - critical: 30m for first 4 reminders, then 120m
 * - warning:  60m for first 4 reminders, then 120m
 */
export function computeReminderIntervalMinutes(incident) {
  const severity = String(incident?.severity || 'critical').toLowerCase();
  const count = Number(incident?.reminderCount) || 1;
  if (count >= 4) return 120;
  return severity === 'warning' ? 60 : 30;
}

export function shouldSendReminder(incident, now = new Date()) {
  if (!incident || incident.status !== 'open') return false;
  if (!incident.lastAlertSentAt) return true;
  const elapsedMin = (now.getTime() - new Date(incident.lastAlertSentAt).getTime()) / 60000;
  return elapsedMin >= computeReminderIntervalMinutes(incident);
}

/**
 * Dispatches opened / ongoing reminder / resolved alerts across all configured channels.
 * Never mocks delivery when a channel is unconfigured.
 */
export async function dispatchIncidentAlert({
  eventType, // 'opened' | 'reminder' | 'resolved'
  incident,
  autoHealed = false,
  resolutionNote = '',
  durationMs = 0,
  env = process.env,
  fetchImpl = fetch,
  settingsUrl = 'https://sentaient.com/autopilot/planner?tab=results',
} = {}) {
  const cleanSummary = redactSecrets(incident?.summary || 'Unknown Autopilot issue').slice(0, 500);
  const cleanRemediation = redactSecrets(incident?.remediation || '').slice(0, 320);
  const cleanHealNote = redactSecrets(incident?.lastHealAttempt || resolutionNote || '').slice(0, 320);
  const durLabel = formatDuration(durationMs || (Date.now() - new Date(incident?.openedAt || Date.now()).getTime()));

  let heading;
  if (eventType === 'resolved') {
    heading = autoHealed
      ? `✅ AUTOPILOT SELF-HEALED & RESOLVED: ${incident?.title || incident?.id}`
      : `✅ AUTOPILOT INCIDENT RESOLVED: ${incident?.title || incident?.id}`;
  } else if (eventType === 'reminder') {
    const n = (Number(incident?.reminderCount) || 1) + 1;
    heading = `🔁 ONGOING INCIDENT REMINDER (#${n}, open ${durLabel}): ${incident?.title || incident?.id}`;
  } else {
    heading = `🚨 AUTOPILOT INCIDENT OPENED: ${incident?.title || incident?.id}`;
  }

  const lines = [heading, ''];
  if (eventType === 'resolved') {
    lines.push(`Downtime: ${durLabel}`);
    lines.push(`Resolution: ${cleanHealNote || 'Checks passed and system is healthy again.'}`);
  } else {
    lines.push(`Severity: ${String(incident?.severity || 'critical').toUpperCase()}`);
    lines.push(`Issue: ${cleanSummary}`);
    if (cleanHealNote) lines.push(`Self-Heal: ${cleanHealNote}`);
    if (cleanRemediation) lines.push(`Action Needed: ${cleanRemediation}`);
    lines.push(`Status: Alerting continuously until resolved.`);
  }
  lines.push(`Dashboard: ${settingsUrl}`);
  const textMessage = lines.join('\n');

  const notifiedChannels = [];

  // 1. Telegram
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const res = await fetchImpl(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: textMessage,
            disable_web_page_preview: true,
          }),
        }
      );
      if (res.ok) notifiedChannels.push('telegram');
    } catch {
      // Non-fatal
    }
  }

  // 2. Email (Resend or SendGrid)
  const emailRecipients = String(env.AUTOPILOT_NOTIFY_EMAIL || env.AUTOPILOT_EMAIL_RECIPIENTS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const accentColor = eventType === 'resolved' ? '#34d399' : eventType === 'reminder' ? '#fbbf24' : '#f87171';
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:14px;border:1px solid ${accentColor}44;">
    <h2 style="color:${accentColor};margin-top:0;">${heading.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</h2>
    <p style="line-height:1.55;">${textMessage.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</p>
    <p style="margin-top:20px;"><a href="${settingsUrl}" style="display:inline-block;padding:10px 18px;background:#22d3ee;color:#0f172a;font-weight:700;border-radius:8px;text-decoration:none;">Open Results &amp; Health Lab →</a></p>
  </div>`;

  if (emailRecipients.length > 0 && env.RESEND_API_KEY) {
    try {
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'SentAIent Autopilot <autopilot@sentaient.com>',
          to: emailRecipients,
          subject: heading,
          html,
        }),
      });
      if (res.ok) notifiedChannels.push('email_resend');
    } catch {
      // Non-fatal
    }
  } else if (emailRecipients.length > 0 && env.SENDGRID_API_KEY) {
    try {
      const res = await fetchImpl('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: emailRecipients.map((email) => ({ email })) }],
          from: { email: 'autopilot@sentaient.com', name: 'SentAIent Autopilot' },
          subject: heading,
          content: [{ type: 'text/html', value: html }],
        }),
      });
      if (res.ok) notifiedChannels.push('email_sendgrid');
    } catch {
      // Non-fatal
    }
  }

  // 3. SMS (Twilio)
  if (
    env.TWILIO_ACCOUNT_SID &&
    env.TWILIO_AUTH_TOKEN &&
    env.TWILIO_FROM_NUMBER &&
    env.AUTOPILOT_NOTIFY_PHONE
  ) {
    try {
      const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
      const form = new URLSearchParams({
        From: env.TWILIO_FROM_NUMBER,
        To: env.AUTOPILOT_NOTIFY_PHONE,
        Body: textMessage.slice(0, 320),
      });
      const res = await fetchImpl(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );
      if (res.ok) notifiedChannels.push('sms_twilio');
    } catch {
      // Non-fatal
    }
  }

  // 4. Slack / Discord webhooks
  if (env.SLACK_WEBHOOK_URL) {
    try {
      const res = await fetchImpl(env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textMessage }),
      });
      if (res.ok) notifiedChannels.push('slack');
    } catch {
      // Non-fatal
    }
  }

  if (env.DISCORD_WEBHOOK_URL) {
    try {
      const res = await fetchImpl(env.DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: textMessage.slice(0, 1900) }),
      });
      if (res.ok) notifiedChannels.push('discord');
    } catch {
      // Non-fatal
    }
  }

  return { notifiedChannels, heading, message: textMessage };
}

/**
 * Checks whether live publishing has stalled during active daytime hours.
 * Respects Pacific daytime window, paused/disabled flags, and 24h safe ceilings so
 * overnight quiet hours never trigger false alarms.
 */
export function evaluatePublishStall({
  ledgerEntries = [],
  scheduleConfig = {},
  now = new Date(),
} = {}) {
  if (scheduleConfig?.enabled === false) {
    return { stalled: false, reason: 'Schedule disabled in settings.' };
  }
  if (scheduleConfig?.pausedUntil) {
    const pauseUntil = new Date(scheduleConfig.pausedUntil);
    if (!Number.isNaN(pauseUntil.getTime()) && pauseUntil.getTime() > now.getTime()) {
      return { stalled: false, reason: `Schedule paused until ${pauseUntil.toISOString()}.` };
    }
  }

  const tz = scheduleConfig?.timezone || 'America/Los_Angeles';
  const local = getLocalTimeParts(now, tz);
  const dw = scheduleConfig?.daytimeWindow || {};
  const dwEnabled = dw.enabled !== false;
  const startMin = (Number(dw.startHour ?? 5) * 60) + Number(dw.startMinute ?? 0);
  const endMin = (Number(dw.endHour ?? 23) * 60) + Number(dw.endMinute ?? 0);
  const intervalMin = Math.max(15, Number(dw.intervalMinutes) || 30);

  const activeDays = Array.isArray(scheduleConfig?.activeDays) ? scheduleConfig.activeDays : null;
  if (activeDays && activeDays.length > 0 && !activeDays.includes(local.weekday)) {
    return { stalled: false, reason: `Inactive weekday (${local.weekday}).` };
  }

  // Only flag stalls when well inside daytime window (allow 1h grace past window start)
  const thresholdMin = Math.max(150, intervalMin * 5);
  if (!dwEnabled || local.minuteOfDay < startMin + 60 || local.minuteOfDay > endMin) {
    return { stalled: false, reason: `Outside daytime stall watch window (${local.hhmm} ${tz}).` };
  }

  const liveEntries = (ledgerEntries || []).filter(
    (e) => !e.dryRun && (e.status === 'published' || e.status === 'partial') && e.publishedAt
  );
  const cutoff24h = now.getTime() - 24 * 3600 * 1000;
  const liveIn24h = liveEntries.filter((e) => new Date(e.publishedAt).getTime() >= cutoff24h).length;
  const maxPer24h = Number(scheduleConfig?.maxPostsPer24h) || 24;
  if (liveIn24h >= maxPer24h) {
    return { stalled: false, reason: `24h safe ceiling reached (${liveIn24h}/${maxPer24h}).`, liveIn24h };
  }

  const latest = [...liveEntries].sort((a, b) =>
    String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''))
  )[0];
  if (!latest) {
    return {
      stalled: true,
      minutesSinceLastPublish: null,
      thresholdMin,
      lastPublishedAt: null,
      liveIn24h,
      reason: 'No live published posts recorded in ledger during active daytime window.',
    };
  }

  const minutesSinceLast = Math.round((now.getTime() - new Date(latest.publishedAt).getTime()) / 60000);
  if (minutesSinceLast > thresholdMin) {
    return {
      stalled: true,
      minutesSinceLastPublish: minutesSinceLast,
      thresholdMin,
      lastPublishedAt: latest.publishedAt,
      liveIn24h,
      reason: `No live post in ${minutesSinceLast}m (>${thresholdMin}m threshold, last: ${latest.publishedAt}).`,
    };
  }

  return {
    stalled: false,
    minutesSinceLastPublish: minutesSinceLast,
    thresholdMin,
    lastPublishedAt: latest.publishedAt,
    liveIn24h,
    reason: `Healthy cadence (last live post ${minutesSinceLast}m ago).`,
  };
}

/**
 * Probes Supabase (auto-creating missing buckets), Meta Graph v22.0, LinkedIn Org/Personal,
 * and Telegram Bot API. Never leaks secrets in returned diagnostics.
 */
function getLinkedinApiVersion(env = process.env) {
  const override = String(env.LINKEDIN_API_VERSION || '').trim();
  if (/^\d{6}$/.test(override)) return override;
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 2);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}${month}`;
}

export async function runLiveHealthProbes({
  env = process.env,
  fetchImpl = fetch,
  supabaseFactory = createClient,
  allowSelfHealBuckets = true,
} = {}) {
  const probes = {};
  const detectedIncidents = [];
  const selfHeals = [];

  // 1. Supabase Storage + DB probe (with automatic bucket self-heal)
  const sbCfg = resolveSupabaseConfig(env);
  if (!sbCfg) {
    probes.supabase = { ok: false, status: 'missing_key' };
    detectedIncidents.push({
      id: 'supabase_sync_broken',
      severity: 'critical',
      title: 'Supabase Credentials Missing',
      summary: 'SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY is missing in runtime environment.',
      remediation: 'Add SUPABASE_SECRET_KEY in GitHub repo Settings → Secrets → Actions and Netlify Functions env.',
    });
  } else {
    try {
      const sb = supabaseFactory(sbCfg.supabaseUrl, sbCfg.supabaseKey);
      const { error: dbErr } = await sb.from('autopilot_content').select('id').limit(1);
      if (dbErr) {
        probes.supabase = { ok: false, status: 'db_error', detail: redactSecrets(dbErr.message) };
        detectedIncidents.push({
          id: 'supabase_sync_broken',
          severity: 'critical',
          title: 'Supabase Sync Broken',
          summary: `Database query to autopilot_content failed: ${redactSecrets(dbErr.message)}`,
          remediation: 'Verify SUPABASE_SECRET_KEY belongs to project iutmwkcfbxtdxbsfnnio.supabase.co.',
        });
      } else {
        const { data: buckets, error: bErr } = await sb.storage.listBuckets();
        let bucketNote = null;
        if (!bErr && Array.isArray(buckets) && allowSelfHealBuckets) {
          const existing = new Set(buckets.map((b) => b.name || b.id));
          for (const bucketName of REQUIRED_BUCKETS) {
            if (!existing.has(bucketName)) {
              const isPublic = bucketName === 'autopilot-media';
              const { error: cErr } = await sb.storage.createBucket(bucketName, { public: isPublic });
              if (!cErr) {
                bucketNote = `Auto-created missing Supabase bucket "${bucketName}"`;
                selfHeals.push(bucketNote);
              }
            }
          }
        }
        probes.supabase = { ok: true, status: 'ok', url: sbCfg.supabaseUrl, ...(bucketNote ? { selfHealed: bucketNote } : {}) };
      }
    } catch (err) {
      probes.supabase = { ok: false, status: 'exception', detail: redactSecrets(err?.message || err) };
      detectedIncidents.push({
        id: 'supabase_sync_broken',
        severity: 'critical',
        title: 'Supabase Connection Error',
        summary: `Failed connecting to Supabase: ${redactSecrets(err?.message || err)}`,
        remediation: 'Check Supabase project status and SUPABASE_SECRET_KEY secret.',
      });
    }
  }

  // 2. Meta Graph API v22.0 probe
  const metaToken = (
    env.META_PAGE_ACCESS_TOKEN ||
    env.FACEBOOK_PAGE_ACCESS_TOKEN ||
    env.META_ACCESS_TOKEN ||
    ''
  ).trim();
  if (isValidSecret(metaToken)) {
    try {
      const res = await fetchImpl(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/me?fields=id,name&access_token=${encodeURIComponent(metaToken)}`
      );
      const data = await res.json().catch(() => null);
      if (res.ok && data?.id) {
        probes.meta = { ok: true, status: 'ok', name: data.name || data.id };
      } else {
        const errMsg = redactSecrets(data?.error?.message || `HTTP ${res.status}`);
        probes.meta = { ok: false, status: 'error', httpStatus: res.status, detail: errMsg };
        detectedIncidents.push({
          id: 'meta_token_invalid',
          severity: 'critical',
          title: 'Meta (IG/FB) Access Token Invalid',
          summary: `Meta Graph API returned HTTP ${res.status}: ${errMsg}`,
          remediation: 'Regenerate System User token in Meta Business Manager and update META_PAGE_ACCESS_TOKEN in GitHub Secrets.',
        });
      }
    } catch (err) {
      probes.meta = { ok: false, status: 'exception', detail: redactSecrets(err?.message || err) };
      detectedIncidents.push({
        id: 'meta_token_invalid',
        severity: 'warning',
        title: 'Meta Graph API Unreachable',
        summary: `Network error reaching Meta Graph API: ${redactSecrets(err?.message || err)}`,
        remediation: 'Will retry automatically on next watchdog cycle.',
      });
    }
  } else {
    probes.meta = { ok: false, status: 'not_configured' };
  }

  // 3. LinkedIn Org Token probe
  const liOrgToken = (env.LINKEDIN_ORG_ACCESS_TOKEN || '').trim();
  if (isValidSecret(liOrgToken)) {
    try {
      const res = await fetchImpl(
        'https://api.linkedin.com/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR',
        {
          headers: {
            Authorization: `Bearer ${liOrgToken}`,
            'LinkedIn-Version': getLinkedinApiVersion(env),
            'X-Restli-Protocol-Version': '2.0.0',
          },
        }
      );
      if (res.ok) {
        probes.linkedin_org = { ok: true, status: 'ok' };
      } else {
        probes.linkedin_org = { ok: false, status: 'error', httpStatus: res.status };
        detectedIncidents.push({
          id: 'linkedin_org_token_invalid',
          severity: 'critical',
          title: 'LinkedIn Org Token Invalid',
          summary: `LinkedIn organizationAcls returned HTTP ${res.status}.`,
          remediation: 'Refresh LINKEDIN_ORG_ACCESS_TOKEN (Community Management API app) in GitHub Secrets.',
        });
      }
    } catch (err) {
      probes.linkedin_org = { ok: false, status: 'exception', detail: redactSecrets(err?.message || err) };
    }
  } else {
    probes.linkedin_org = { ok: null, status: 'not_configured' };
  }

  // 4. LinkedIn Personal Token probe
  const liPersonalToken = (env.LINKEDIN_PERSONAL_ACCESS_TOKEN || env.LINKEDIN_ACCESS_TOKEN || '').trim();
  if (isValidSecret(liPersonalToken)) {
    try {
      const res = await fetchImpl('https://api.linkedin.com/v2/userinfo', {
        headers: { Authorization: `Bearer ${liPersonalToken}` },
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        probes.linkedin_personal = { ok: true, status: 'ok', name: data?.name || 'connected' };
      } else {
        probes.linkedin_personal = { ok: false, status: 'error', httpStatus: res.status };
        detectedIncidents.push({
          id: 'linkedin_personal_token_invalid',
          severity: 'warning',
          title: 'LinkedIn Personal Token Invalid',
          summary: `LinkedIn /v2/userinfo returned HTTP ${res.status}.`,
          remediation: 'Refresh LINKEDIN_ACCESS_TOKEN (Share on LinkedIn app) in GitHub Secrets.',
        });
      }
    } catch (err) {
      probes.linkedin_personal = { ok: false, status: 'exception', detail: redactSecrets(err?.message || err) };
    }
  } else {
    probes.linkedin_personal = { ok: null, status: 'not_configured' };
  }

  // 5. Telegram Bot probe
  if (isValidSecret(env.TELEGRAM_BOT_TOKEN) && env.TELEGRAM_CHAT_ID) {
    try {
      const res = await fetchImpl(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getMe`);
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        probes.telegram = { ok: true, status: 'ok', username: data?.result?.username || 'bot' };
      } else {
        probes.telegram = { ok: false, status: 'error', httpStatus: res.status };
        detectedIncidents.push({
          id: 'telegram_bot_invalid',
          severity: 'warning',
          title: 'Telegram Bot Token Invalid',
          summary: `Telegram /getMe returned HTTP ${res.status}.`,
          remediation: 'Verify TELEGRAM_BOT_TOKEN in GitHub Secrets.',
        });
      }
    } catch (err) {
      probes.telegram = { ok: false, status: 'exception', detail: redactSecrets(err?.message || err) };
    }
  } else {
    probes.telegram = { ok: null, status: 'not_configured' };
  }

  // 6. Opportunistic OAuth2 refresh self-heals (TikTok / X when refresh tokens exist)
  if (env.TIKTOK_REFRESH_TOKEN && env.TIKTOK_CLIENT_KEY && env.TIKTOK_CLIENT_SECRET && typeof refreshTikTokOAuth2Token === 'function') {
    try {
      const res = await refreshTikTokOAuth2Token(env);
      if (res?.accessToken) {
        probes.tiktok_refresh = { ok: true, status: 'refreshed' };
        selfHeals.push('Rotated TikTok OAuth2 token');
      }
    } catch {
      // Non-fatal; TikTok optional
    }
  }
  if (env.X_REFRESH_TOKEN && env.X_CLIENT_ID && typeof refreshXOAuth2Token === 'function') {
    try {
      const res = await refreshXOAuth2Token(env);
      if (res?.accessToken) {
        probes.x_refresh = { ok: true, status: 'refreshed' };
        selfHeals.push('Rotated X OAuth2 token');
      }
    } catch {
      // Non-fatal; X currently paused until credits replenished
    }
  }

  return { probes, detectedIncidents, selfHeals };
}

/**
 * Reconciles newly detected incidents against durable state:
 * - Opens new incidents & fires 🚨 alert immediately
 * - Sends 🔁 ONGOING REMINDER when past escalating interval
 * - Resolves cleared incidents & fires ✅ RESOLVED notification with downtime
 */
export async function reconcileIncidents({
  state,
  detectedIncidents = [],
  checkedScopes = null, // null = all incidents checked; Set/Array = only auto-resolve listed IDs
  now = new Date(),
  dryRun = false,
  env = process.env,
  alertSender = dispatchIncidentAlert,
  autoHealedIds = new Set(),
  resolutionNotes = {},
} = {}) {
  const nextState = {
    ...createEmptyHealthState(),
    ...state,
    lastHealthCheckAt: now.toISOString(),
    incidents: { ...(state?.incidents || {}) },
    recentHistory: Array.isArray(state?.recentHistory) ? [...state.recentHistory] : [],
  };

  const detectedById = new Map();
  for (const inc of detectedIncidents || []) {
    if (inc?.id) detectedById.set(inc.id, inc);
  }

  const actions = [];

  // Open or remind detected incidents
  for (const [id, det] of detectedById.entries()) {
    const existing = nextState.incidents[id];
    if (!existing || existing.status !== 'open') {
      const opened = {
        id,
        severity: det.severity || 'critical',
        title: det.title || id,
        summary: redactSecrets(det.summary || ''),
        remediation: redactSecrets(det.remediation || ''),
        lastHealAttempt: det.lastHealAttempt ? redactSecrets(det.lastHealAttempt) : null,
        status: 'open',
        openedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        lastAlertSentAt: dryRun ? null : now.toISOString(),
        reminderCount: 1,
        occurrences: (existing?.occurrences || 0) + 1,
        autoHealed: false,
      };
      nextState.incidents[id] = opened;
      if (!dryRun) {
        const res = await alertSender({ eventType: 'opened', incident: opened, env });
        actions.push({ id, event: 'opened', channels: res?.notifiedChannels || [] });
      } else {
        actions.push({ id, event: 'opened_dry_run', channels: [] });
      }
      nextState.recentHistory.unshift({
        id,
        title: opened.title,
        event: 'opened',
        at: now.toISOString(),
        summary: opened.summary.slice(0, 200),
      });
    } else {
      const updated = {
        ...existing,
        severity: det.severity || existing.severity,
        title: det.title || existing.title,
        summary: redactSecrets(det.summary || existing.summary),
        remediation: redactSecrets(det.remediation || existing.remediation),
        lastHealAttempt: det.lastHealAttempt ? redactSecrets(det.lastHealAttempt) : existing.lastHealAttempt,
        updatedAt: now.toISOString(),
        occurrences: (Number(existing.occurrences) || 1) + 1,
      };
      if (shouldSendReminder(updated, now)) {
        if (!dryRun) {
          const res = await alertSender({ eventType: 'reminder', incident: updated, env });
          updated.lastAlertSentAt = now.toISOString();
          updated.reminderCount = (Number(existing.reminderCount) || 1) + 1;
          actions.push({ id, event: 'reminder', reminderCount: updated.reminderCount, channels: res?.notifiedChannels || [] });
        } else {
          actions.push({ id, event: 'reminder_dry_run', channels: [] });
        }
      }
      nextState.incidents[id] = updated;
    }
  }

  // Resolve cleared open incidents (only within checkedScopes when specified)
  const scopeSet = checkedScopes ? new Set(checkedScopes) : null;
  for (const [id, inc] of Object.entries(nextState.incidents)) {
    if (!inc || inc.status !== 'open') continue;
    if (detectedById.has(id)) continue;
    if (scopeSet && !scopeSet.has(id)) continue;

    const autoHealed = autoHealedIds.has(id);
    const durationMs = Math.max(0, now.getTime() - new Date(inc.openedAt || now).getTime());
    const resolutionNote =
      resolutionNotes[id] ||
      (autoHealed
        ? 'Autonomous safe-fallback self-healing succeeded and verified system recovery.'
        : 'All health checks returned green.');
    const resolved = {
      ...inc,
      status: 'resolved',
      resolvedAt: now.toISOString(),
      updatedAt: now.toISOString(),
      autoHealed,
      resolutionNote,
      durationMs,
    };
    nextState.incidents[id] = resolved;
    if (!dryRun) {
      const res = await alertSender({
        eventType: 'resolved',
        incident: resolved,
        autoHealed,
        resolutionNote,
        durationMs,
        env,
      });
      actions.push({ id, event: 'resolved', autoHealed, durationMs, channels: res?.notifiedChannels || [] });
    } else {
      actions.push({ id, event: 'resolved_dry_run', autoHealed, durationMs, channels: [] });
    }
    nextState.recentHistory.unshift({
      id,
      title: resolved.title,
      event: autoHealed ? 'self_healed' : 'resolved',
      at: now.toISOString(),
      durationMs,
      summary: resolutionNote.slice(0, 200),
    });
  }

  nextState.recentHistory = nextState.recentHistory.slice(0, 30);
  const openIncidents = Object.values(nextState.incidents).filter((i) => i?.status === 'open');
  return { state: nextState, actions, openIncidents };
}

async function defaultHealRunner({ env = process.env } = {}) {
  const scriptPath = path.join(PUBLISHER_ROOT, 'src', 'library-publisher.mjs');
  try {
    const { stdout } = await execFileAsync(
      process.execPath,
      [scriptPath, '--limit', '1', '--approved', '--ignore-schedule', '--safe-fallback'],
      { env, timeout: 420_000, maxBuffer: 4 * 1024 * 1024 }
    );
    return { ok: true, summary: 'Safe-fallback publish succeeded', stdout: String(stdout || '').slice(-400) };
  } catch (err) {
    return {
      ok: false,
      error: redactSecrets(err?.stderr || err?.message || String(err)).slice(-400),
    };
  }
}

export async function runWatchdogCycle({
  mode = 'heal', // 'check' | 'heal'
  stepName = null,
  stepExit = 0,
  errorText = '',
  dryRun = false,
  now = new Date(),
  env = process.env,
  fetchImpl = fetch,
  supabaseFactory = createClient,
  alertSender = dispatchIncidentAlert,
  healRunner = defaultHealRunner,
  statePath = DEFAULT_HEALTH_STATE_PATH,
  ledgerOverride = null,
  scheduleConfigOverride = null,
} = {}) {
  const state = await loadHealthStateSynced({ statePath, env });
  const scheduleConfig = scheduleConfigOverride || (await loadScheduleConfigSynced({ env }));
  const ledger = ledgerOverride || (await loadPublishLedgerSynced(undefined, env));

  const liveEntries = (ledger?.entries || []).filter(
    (e) => !e.dryRun && (e.status === 'published' || e.status === 'partial') && e.publishedAt
  );
  const latestPub = [...liveEntries].sort((a, b) =>
    String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''))
  )[0];
  if (latestPub?.publishedAt) {
    state.lastHealthyPublishAt = latestPub.publishedAt;
  }

  const probeRes = await runLiveHealthProbes({
    env,
    fetchImpl,
    supabaseFactory,
    allowSelfHealBuckets: mode === 'heal',
  });
  const detectedIncidents = [...probeRes.detectedIncidents];
  const checkedScopes = new Set([
    'supabase_sync_broken',
    'meta_token_invalid',
    'linkedin_org_token_invalid',
    'linkedin_personal_token_invalid',
    'telegram_bot_invalid',
  ]);
  const autoHealedIds = new Set();
  const resolutionNotes = {};

  // Track step exit crash/recovery when invoked from GitHub Actions
  const cleanErr = redactSecrets(errorText || '').slice(-450);
  if (stepName === 'library_drip') {
    checkedScopes.add('publish_pipeline_crash');
    if (Number(stepExit) !== 0) {
      detectedIncidents.push({
        id: 'publish_pipeline_crash',
        severity: 'critical',
        title: 'Publish Pipeline Crash (library_drip)',
        summary: cleanErr || `library-publisher.mjs exited with code ${stepExit}.`,
        remediation: 'Check GitHub Actions library_drip logs and confirm Supabase/Meta secrets are valid.',
      });
    }
  } else if (stepName === 'recurring_eval') {
    checkedScopes.add('eval_pipeline_crash');
    if (Number(stepExit) !== 0) {
      detectedIncidents.push({
        id: 'eval_pipeline_crash',
        severity: 'warning',
        title: 'Performance Eval Crash (recurring_eval)',
        summary: cleanErr || `performance-eval.mjs exited with code ${stepExit}.`,
        remediation: 'Check GitHub Actions recurring_eval logs and Supabase/Meta credentials.',
      });
    }
  }

  // Evaluate daytime publish stall
  const stall = evaluatePublishStall({ ledgerEntries: ledger?.entries || [], scheduleConfig, now });
  checkedScopes.add('publish_stall');
  if (stall.stalled) {
    detectedIncidents.push({
      id: 'publish_stall',
      severity: 'critical',
      title: 'Autopilot Daytime Publish Stall',
      summary: stall.reason,
      remediation: 'Autonomous safe-fallback publish will be attempted when in heal mode.',
    });
  }

  // Autonomous Self-Healing for publish_pipeline_crash or publish_stall
  const needsPublishHeal = detectedIncidents.some(
    (d) => d.id === 'publish_pipeline_crash' || d.id === 'publish_stall'
  );
  if (mode === 'heal' && !dryRun && needsPublishHeal) {
    const lastHealTs = state.incidents?.publish_pipeline_crash?.lastHealAt || state.incidents?.publish_stall?.lastHealAt;
    const healCooldownOk = !lastHealTs || (now.getTime() - new Date(lastHealTs).getTime()) >= 20 * 60 * 1000;
    if (healCooldownOk) {
      state.totalSelfHealsAttempted = (Number(state.totalSelfHealsAttempted) || 0) + 1;
      const healRes = await healRunner({ env });
      if (healRes?.ok) {
        state.totalSelfHealsSucceeded = (Number(state.totalSelfHealsSucceeded) || 0) + 1;
        state.lastHealthyPublishAt = now.toISOString();
        for (const id of ['publish_pipeline_crash', 'publish_stall']) {
          const idx = detectedIncidents.findIndex((d) => d.id === id);
          if (idx !== -1) {
            detectedIncidents.splice(idx, 1);
            autoHealedIds.add(id);
            resolutionNotes[id] = `Autonomous safe-fallback publish succeeded (${healRes.summary || 'editorial_carousel fallback'}).`;
          }
        }
      } else {
        for (const d of detectedIncidents) {
          if (d.id === 'publish_pipeline_crash' || d.id === 'publish_stall') {
            d.lastHealAttempt = `Safe-fallback self-heal failed: ${redactSecrets(healRes?.error || 'unknown error').slice(0, 260)}`;
          }
        }
      }
    }
  }

  const reconciled = await reconcileIncidents({
    state,
    detectedIncidents,
    checkedScopes,
    now,
    dryRun,
    env,
    alertSender,
    autoHealedIds,
    resolutionNotes,
  });

  if (mode === 'heal' && !dryRun && needsPublishHeal) {
    for (const id of ['publish_pipeline_crash', 'publish_stall']) {
      if (reconciled.state.incidents[id]?.status === 'open') {
        reconciled.state.incidents[id].lastHealAt = now.toISOString();
      }
    }
  }

  const saved = dryRun
    ? { persisted: false, state: reconciled.state }
    : await saveHealthStateSynced(reconciled.state, { statePath, env });

  const hasCriticalOpen = reconciled.openIncidents.some((i) => i.severity === 'critical');
  return {
    healthy: reconciled.openIncidents.length === 0,
    hasCriticalOpen,
    openIncidents: reconciled.openIncidents,
    actions: reconciled.actions,
    probes: probeRes.probes,
    selfHeals: probeRes.selfHeals,
    stall,
    persisted: saved.persisted,
    state: saved.state,
  };
}

function parseCliArgs(argv) {
  const getVal = (flag, fallback = null) => {
    const idx = argv.indexOf(flag);
    return idx !== -1 && argv[idx + 1] && !argv[idx + 1].startsWith('--') ? argv[idx + 1] : fallback;
  };
  return {
    mode: argv.includes('--check-only') ? 'check' : 'heal',
    dryRun: argv.includes('--dry-run'),
    failOnCritical: argv.includes('--fail-on-critical'),
    stepName: getVal('--step-name', null),
    stepExit: Number(getVal('--step-exit', '0')) || 0,
    errorFile: getVal('--error-file', null),
  };
}

async function cliMain() {
  loadPublisherEnv();
  const args = parseCliArgs(process.argv.slice(2));
  let errorText = '';
  if (args.errorFile && fs.existsSync(args.errorFile)) {
    try {
      const raw = fs.readFileSync(args.errorFile, 'utf-8');
      errorText = raw.slice(-1500);
    } catch {
      errorText = '';
    }
  }

  const result = await runWatchdogCycle({
    mode: args.mode,
    stepName: args.stepName,
    stepExit: args.stepExit,
    errorText,
    dryRun: args.dryRun,
  });

  console.log('\n=== AUTOPILOT HEALTH WATCHDOG SUMMARY ===');
  console.log(
    JSON.stringify(
      {
        mode: args.mode,
        dryRun: args.dryRun,
        healthy: result.healthy,
        persisted: result.persisted,
        openIncidents: result.openIncidents.map((i) => ({
          id: i.id,
          severity: i.severity,
          title: i.title,
          reminderCount: i.reminderCount,
          openedAt: i.openedAt,
        })),
        actions: result.actions,
        selfHeals: result.selfHeals,
        probes: result.probes,
        stall: result.stall,
      },
      null,
      2
    )
  );

  if (args.failOnCritical && result.hasCriticalOpen) {
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  cliMain().catch((err) => {
    console.error('[HealthWatchdog] Fatal error:', redactSecrets(err?.message || err));
    process.exit(1);
  });
}
