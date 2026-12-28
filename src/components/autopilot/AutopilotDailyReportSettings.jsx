import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  Send,
  Save,
  Trash2,
  BarChart3,
} from 'lucide-react';
import {
  loadReportingConfigClient,
  saveReportingConfigClient,
  sendDailyReportNowClient,
} from '../../services/autopilotPlannerApi';

const DEFAULT_REPORTING = {
  enabled: true,
  frequency: 'daily',
  deliveryHour: 19,
  deliveryMinute: 0,
  timezone: 'America/Los_Angeles',
  channels: {
    telegram: true,
    email: true,
    sms: false,
    slack: false,
    discord: false,
  },
  emails: [],
  smsNumbers: [],
  telegramChatIds: [],
  slackWebhookUrl: '',
  discordWebhookUrl: '',
  includeSections: {
    executiveSummary: true,
    titleAndSubtitleAnalysis: true,
    textAndHashtagAnalysis: true,
    visualsAndFormats: true,
    alternativesAudit: true,
    healthAndSelfHealing: true,
    nextDayRecommendations: true,
  },
};

const TIMEZONES = [
  { id: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { id: 'America/Denver', label: 'Mountain Time (MT)' },
  { id: 'America/Chicago', label: 'Central Time (CT)' },
  { id: 'America/New_York', label: 'Eastern Time (ET)' },
  { id: 'UTC', label: 'UTC' },
  { id: 'Europe/London', label: 'London' },
];

const SECTION_LABELS = [
  ['executiveSummary', 'Executive KPI Summary'],
  ['titleAndSubtitleAnalysis', 'Titles, Hooks & Subtitles'],
  ['textAndHashtagAnalysis', 'Text Copy & Hashtag Leaderboard'],
  ['visualsAndFormats', 'Visuals, Formats & Polarity'],
  ['alternativesAudit', 'Alternatives Considered Audit'],
  ['healthAndSelfHealing', 'Watchdog Health & Self-Healing'],
  ['nextDayRecommendations', 'Next-Day Recommendations'],
];

export default function AutopilotDailyReportSettings() {
  const [cfg, setCfg] = useState(DEFAULT_REPORTING);
  const [channelsReady, setChannelsReady] = useState({});
  const [scope, setScope] = useState('local');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [smsInput, setSmsInput] = useState('');
  const [tgInput, setTgInput] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);
  const [delivery, setDelivery] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await loadReportingConfigClient();
      if (!active) return;
      if (res.ok && res.reportingConfig) {
        setCfg({
          ...DEFAULT_REPORTING,
          ...res.reportingConfig,
          channels: { ...DEFAULT_REPORTING.channels, ...(res.reportingConfig.channels || {}) },
          includeSections: { ...DEFAULT_REPORTING.includeSections, ...(res.reportingConfig.includeSections || {}) },
        });
      }
      setChannelsReady(res.channelsReady || {});
      setScope(res.scope || 'local');
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const addEmails = () => {
    const incoming = emailInput
      .split(/[,;\s]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s));
    if (!incoming.length) return;
    setCfg((prev) => ({
      ...prev,
      emails: Array.from(new Set([...(prev.emails || []), ...incoming])).slice(0, 10),
    }));
    setEmailInput('');
  };

  const addSms = () => {
    const incoming = smsInput
      .split(/[,;\n]+/)
      .map((s) => s.replace(/[\s()-]/g, '').trim())
      .filter((s) => /^\+?[1-9]\d{7,14}$/.test(s))
      .map((s) => (s.startsWith('+') ? s : `+${s}`));
    if (!incoming.length) return;
    setCfg((prev) => ({
      ...prev,
      smsNumbers: Array.from(new Set([...(prev.smsNumbers || []), ...incoming])).slice(0, 10),
    }));
    setSmsInput('');
  };

  const addTgIds = () => {
    const incoming = tgInput
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^-?\d{5,20}$/.test(s));
    if (!incoming.length) return;
    setCfg((prev) => ({
      ...prev,
      telegramChatIds: Array.from(new Set([...(prev.telegramChatIds || []), ...incoming])).slice(0, 5),
    }));
    setTgInput('');
  };

  const removeItem = (field, value) => {
    setCfg((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((x) => x !== value),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    const res = await saveReportingConfigClient(cfg);
    setSaving(false);
    if (res.ok) {
      setCfg((prev) => ({ ...prev, ...(res.reportingConfig || {}) }));
      setStatusMsg(
        res.persisted
          ? 'Daily report delivery settings saved to cloud.'
          : 'Saved locally (sign in with cloud storage enabled to sync across devices).'
      );
    } else {
      setStatusMsg(res.error || 'Please sign in to save daily report settings.');
    }
  };

  const handleSendNow = async () => {
    setSending(true);
    setDelivery(null);
    setStatusMsg(null);
    const res = await sendDailyReportNowClient(cfg);
    setSending(false);
    if (res.ok) {
      setDelivery(res.delivery || {});
    } else {
      setStatusMsg(res.error || 'Please sign in to send reports.');
    }
  };

  if (loading) {
    return (
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex items-center gap-2 text-xs text-slate-300">
        <Loader2 className="w-4 h-4 animate-spin text-cyan-300" /> Loading daily report delivery settings...
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300">
            <BarChart3 className="w-4 h-4" /> Daily Deep Analytics Report Delivery
          </div>
          <h3 className="text-lg font-extrabold text-white mt-0.5">
            Telegram, Multiple Emails, SMS &amp; Webhook Destinations
          </h3>
          <p className="text-xs text-slate-400">
            Any user can configure their own destinations and report sections ({scope === 'admin' ? 'Admin workspace' : 'Your workspace'}).
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(cfg.enabled)}
            onChange={(e) => setCfg((prev) => ({ ...prev, enabled: e.target.checked }))}
            className="w-4 h-4 accent-cyan-400"
          />
          <span>{cfg.enabled ? 'Daily Reports ON' : 'Paused'}</span>
        </label>
      </div>

      {/* Schedule Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-[10px] font-mono uppercase text-slate-400">Frequency</span>
          <select
            value={cfg.frequency}
            onChange={(e) => setCfg((prev) => ({ ...prev, frequency: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
          >
            <option value="daily">Daily</option>
            <option value="twice_daily">Twice Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[10px] font-mono uppercase text-slate-400">Delivery Time</span>
          <input
            type="time"
            value={`${String(cfg.deliveryHour).padStart(2, '0')}:${String(cfg.deliveryMinute).padStart(2, '0')}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(':').map(Number);
              if (Number.isFinite(h) && Number.isFinite(m)) {
                setCfg((prev) => ({ ...prev, deliveryHour: h, deliveryMinute: m }));
              }
            }}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[10px] font-mono uppercase text-slate-400">Timezone</span>
          <select
            value={cfg.timezone}
            onChange={(e) => setCfg((prev) => ({ ...prev, timezone: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz.id} value={tz.id}>{tz.label}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Channels Toggles */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          ['telegram', 'Telegram'],
          ['email', `Email ${channelsReady.email ? '(Ready)' : ''}`],
          ['sms', `SMS ${channelsReady.sms ? '(Ready)' : ''}`],
          ['slack', 'Slack'],
          ['discord', 'Discord'],
        ].map(([k, label]) => {
          const active = Boolean(cfg.channels?.[k]);
          return (
            <button
              key={k}
              type="button"
              onClick={() =>
                setCfg((prev) => ({
                  ...prev,
                  channels: { ...prev.channels, [k]: !active },
                }))
              }
              className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${
                active
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Multi-Email, Multi-SMS, Multi-Telegram */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <div className="space-y-2 rounded-xl bg-slate-950 border border-slate-800 p-3">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <Mail className="w-3.5 h-3.5 text-cyan-300" /> Email Addresses (up to 10)
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addEmails())}
              placeholder="name@company.com, team@..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
            />
            <button type="button" onClick={addEmails} className="px-2.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-bold cursor-pointer">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(cfg.emails || []).map((em) => (
              <span key={em} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 text-[11px]">
                {em}
                <button type="button" onClick={() => removeItem('emails', em)} className="text-slate-400 hover:text-rose-300 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-2 rounded-xl bg-slate-950 border border-slate-800 p-3">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-300" /> SMS Numbers (E.164)
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={smsInput}
              onChange={(e) => setSmsInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSms())}
              placeholder="+14155551234"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
            />
            <button type="button" onClick={addSms} className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(cfg.smsNumbers || []).map((num) => (
              <span key={num} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 text-[11px] font-mono">
                {num}
                <button type="button" onClick={() => removeItem('smsNumbers', num)} className="text-slate-400 hover:text-rose-300 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-2 rounded-xl bg-slate-950 border border-slate-800 p-3">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <Send className="w-3.5 h-3.5 text-sky-300" /> Telegram Chat IDs
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={tgInput}
              onChange={(e) => setTgInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTgIds())}
              placeholder="1475885654"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
            />
            <button type="button" onClick={addTgIds} className="px-2.5 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-bold cursor-pointer">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(cfg.telegramChatIds || []).length === 0 && (
              <span className="text-[10px] text-slate-500">Leave blank to use your default connected bot chat (Admin).</span>
            )}
            {(cfg.telegramChatIds || []).map((cid) => (
              <span key={cid} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 text-[11px] font-mono">
                {cid}
                <button type="button" onClick={() => removeItem('telegramChatIds', cid)} className="text-slate-400 hover:text-rose-300 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Optional Slack / Discord Webhooks */}
      {(cfg.channels?.slack || cfg.channels?.discord) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {cfg.channels?.slack && (
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Slack Webhook URL</span>
              <input
                type="url"
                value={cfg.slackWebhookUrl || ''}
                onChange={(e) => setCfg((prev) => ({ ...prev, slackWebhookUrl: e.target.value }))}
                placeholder="https://hooks.slack.com/services/..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
          )}
          {cfg.channels?.discord && (
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Discord Webhook URL</span>
              <input
                type="url"
                value={cfg.discordWebhookUrl || ''}
                onChange={(e) => setCfg((prev) => ({ ...prev, discordWebhookUrl: e.target.value }))}
                placeholder="https://discord.com/api/webhooks/..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </label>
          )}
        </div>
      )}

      {/* Included Report Sections */}
      <div className="space-y-2">
        <div className="text-[10px] font-mono uppercase text-slate-400">Report Sections Included</div>
        <div className="flex flex-wrap gap-3 text-xs text-slate-300">
          {SECTION_LABELS.map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.includeSections?.[key] !== false}
                onChange={(e) =>
                  setCfg((prev) => ({
                    ...prev,
                    includeSections: { ...prev.includeSections, [key]: e.target.checked },
                  }))
                }
                className="accent-cyan-400"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save Report Settings'}
        </button>

        <button
          type="button"
          onClick={handleSendNow}
          disabled={sending}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          {sending ? 'Sending...' : 'Send Daily Report Now'}
        </button>
      </div>

      {statusMsg && (
        <div className="text-xs text-cyan-200 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {delivery && (
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          {Object.entries(delivery).map(([ch, info]) => (
            <div key={ch} className="rounded-lg bg-slate-900 border border-slate-800 p-2">
              <div className="font-mono font-bold uppercase text-cyan-300">{ch}</div>
              <div className="text-white font-semibold mt-0.5">{info?.status || 'unknown'}</div>
              {info?.detail && <div className="text-slate-400 mt-0.5">{info.detail}</div>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
