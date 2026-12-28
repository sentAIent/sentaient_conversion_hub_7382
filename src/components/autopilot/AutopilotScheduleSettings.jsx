import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Lock,
  Moon,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import AutopilotAdvancedControls from './AutopilotAdvancedControls';
import AutopilotDailyReportSettings from './AutopilotDailyReportSettings';
import { getAuthHeaders } from '../../utils/authToken';
import { useAutopilotAccess } from '../../utils/autopilotAccess';

const LOCAL_STORAGE_KEY = 'autopilot_schedule_config_v1';

const PRESET_DEFAULT = {
  version: '1.0.0',
  enabled: true,
  timezone: 'America/Los_Angeles',
  daytimeWindow: {
    enabled: true,
    startHour: 5,
    startMinute: 0,
    endHour: 23,
    endMinute: 0,
    intervalMinutes: 60,
  },
  overnightSlots: ['02:00'],
  activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  slotToleranceMinutes: 14,
  maxPostsPer24h: 18,
  minCooldownMinutes: 50,
  platformSafeLimits: {
    linkedin: { maxPer24h: 2, absoluteHardMax: 3, minCooldownMinutes: 360, sameBrandCooldownHours: 48 },
    facebook: { maxPer24h: 6, absoluteHardMax: 10, minCooldownMinutes: 120, sameBrandCooldownHours: 12 },
    instagramCentral: { maxFeedPer24h: 4, maxStoriesPer24h: 8, maxReelsPer24h: 2, maxTotalPer24h: 12, absoluteHardMaxTotal: 20, minFeedCooldownMinutes: 180 },
    instagramPerAccount: { maxFeedPer24h: 2, maxStoriesPer24h: 4, maxReelsPer24h: 1, maxTotalPer24h: 6, absoluteHardMaxTotal: 10, minFeedCooldownMinutes: 240 },
    x: { maxPer24h: 10, absoluteHardMax: 15, minCooldownMinutes: 90 },
    tiktok: { maxPer24h: 3, absoluteHardMax: 6, minCooldownMinutes: 240 },
    youtube: { maxPer24h: 3, absoluteHardMax: 5, minCooldownMinutes: 360 },
    bluesky: { maxPer24h: 12, absoluteHardMax: 20, minCooldownMinutes: 60 },
    telegram: { maxPer24h: 24, absoluteHardMax: 48, minCooldownMinutes: 30 },
  },
  minQualityScore: 80,
  platforms: ['instagram', 'facebook', 'linkedin', 'telegram'],
  platformRules: {
    pairFacebookAndInstagram: true,
    linkedinOnlyUnlessVisualSuitable: true,
    enforceBrandIntegrityGate: true,
    instagramPlacements: ['post', 'story', 'reel'],
    instagramStoryFormat: 'image',
    instagramTrialReels: {
      enabled: true,
      graduationStrategy: 'SS_PERFORMANCE',
      trialRatioPercent: 60,
    },
  },
  contentMix: {
    mode: 'hybrid',
    newContentEveryNPosts: 3,
    tierOrder: 'highest_first',
    lowestTierThreshold: 80,
    lowestTierFloor: 70,
    allowLowestTier: false,
    notifyBeforeLowestTier: true,
    lowestTierNotifiedAt: null,
  },
  creativeControls: {
    enabledArchetypes: [
      'cinematic_action_poster',
      'game_hud_keyart',
      'editorial_magazine_cover',
      'editorial_ivory_magazine',
      'swiss_color_flood',
      'sculptural_data_poster',
      'split_editorial_diptych',
      'monolith_hardware_frame',
      'bold_manifesto_quote',
      'comparison_vs_card',
      'bento_feature_grid',
    ],
    defaultPostFormat: 'auto',
    antiRepeatWindow: 3,
    alternateLightDarkPolarity: true,
    carouselSlideCount: 5,
    includeReelVoiceover: true,
    voicePersona: 'Aoede',
    aiCreativeDirector: true,
    creativityTemperature: 0.45,
    maxHashtags: 4,
    emojiPolicy: 'minimal',
    ctaStyle: 'brand_url',
    stripUnverifiedFreeClaims: true,
    appendUtmTracking: true,
    visualQaMinScore: 88,
    autoRetryOnQaFail: true,
  },
  publishingControls: {
    approvalMode: 'auto_publish',
    publisherTransport: 'direct_first',
    crosspostDefaultIgAccounts: true,
    reelShareToFeedMode: 'auto_clean_grid',
    autoRespondComments: true,
    autoRunPerformanceEval: true,
    alertChannels: ['telegram', 'email', 'sms'],
  },
  brandBlacklist: [
    'elevate',
    'fantasyquant',
    'lightspeed',
    'pyramid',
    'liquid',
    'matrix',
    'contangoquant',
  ],
  pausedUntil: null,
};

const TIMEZONES = [
  { id: 'America/Los_Angeles', label: 'Pacific Time (PT — PST/PDT)' },
  { id: 'America/Denver', label: 'Mountain Time (MT)' },
  { id: 'America/Chicago', label: 'Central Time (CT)' },
  { id: 'America/New_York', label: 'Eastern Time (ET)' },
  { id: 'UTC', label: 'UTC' },
  { id: 'Europe/London', label: 'London (GMT/BST)' },
  { id: 'Asia/Tokyo', label: 'Tokyo (JST)' },
];

const DAYS = [
  { id: 'mon', label: 'Mon' },
  { id: 'tue', label: 'Tue' },
  { id: 'wed', label: 'Wed' },
  { id: 'thu', label: 'Thu' },
  { id: 'fri', label: 'Fri' },
  { id: 'sat', label: 'Sat' },
  { id: 'sun', label: 'Sun' },
];

const INTERVAL_PRESETS = [
  { value: 15, label: '15m' },
  { value: 30, label: '30m' },
  { value: 45, label: '45m' },
  { value: 60, label: '1h' },
  { value: 120, label: '2h' },
  { value: 240, label: '4h' },
];

const OVERNIGHT_CANDIDATES = [
  '23:30', '00:00', '00:30', '01:00', '01:30', '02:00', '02:30', '03:00', '03:30', '04:00', '04:30',
];

const ALL_PLATFORMS = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X / Twitter' },
  { id: 'bluesky', label: 'Bluesky' },
  { id: 'youtube', label: 'YouTube' },
];

const ALL_BRANDS = [
  { id: 'sentaient', label: 'SentAIent' },
  { id: 'elevate', label: 'Elevate (Snowboarding)' },
  { id: 'mindwave', label: 'MindWave' },
  { id: 'icebreaker', label: 'Icebreaker' },
  { id: 'fantasyquant', label: 'Fantasy Quant' },
  { id: 'interstellar', label: 'Interstellar' },
  { id: 'lightspeed', label: 'LightSpeed' },
  { id: 'legaleagle', label: 'Legal Eagle' },
  { id: 'sphinx', label: 'Sphinx' },
  { id: 'maya', label: 'Maya' },
  { id: 'autopilot', label: 'AutoPilot' },
  { id: 'liquid', label: 'Liquid' },
  { id: 'contangoquant', label: 'Contango Quant' },
  { id: 'matrix', label: 'Matrix' },
  { id: 'pyramid', label: 'PyRAmid' },
];

function fmtMin(m) {
  const norm = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}`;
}

function fmtTime12(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m || 0).padStart(2, '0')} ${ampm}`;
}

function computeSlots(cfg) {
  const daytime = new Set();
  const overnight = new Set();
  const dw = cfg.daytimeWindow || {};
  if (dw.enabled !== false) {
    const start = Number(dw.startHour ?? 5) * 60 + Number(dw.startMinute ?? 0);
    const end = Number(dw.endHour ?? 23) * 60 + Number(dw.endMinute ?? 0);
    const step = Math.max(15, Number(dw.intervalMinutes ?? 30));
    if (end >= start) {
      for (let m = start; m <= end; m += step) daytime.add(m);
    } else {
      for (let m = start; m < 1440; m += step) daytime.add(m);
      for (let m = 0; m <= end; m += step) daytime.add(m);
    }
  }
  for (const s of cfg.overnightSlots || []) {
    if (/^([01]\d|2[0-3]):([0-5]\d)$/.test(s)) {
      const [h, m] = s.split(':').map(Number);
      overnight.add(h * 60 + m);
    }
  }
  const all = [...new Set([...daytime, ...overnight])].sort((a, b) => a - b);
  return { daytime, overnight, all };
}

export default function AutopilotScheduleSettings({ isAdmin: isAdminProp, onCreateMyBrand } = {}) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const [config, setConfig] = useState(PRESET_DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState('default');
  const [status, setStatus] = useState(null);
  const [customSlot, setCustomSlot] = useState('');
  const [clockTick, setClockTick] = useState(() => new Date());
  const [subSection, setSubSection] = useState('all');

  useEffect(() => {
    const timer = setInterval(() => setClockTick(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      let hydrated = PRESET_DEFAULT;
      let src = 'default';
      try {
        const res = await fetch('/data/autopilot-schedule-config.json', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json && typeof json === 'object') hydrated = { ...PRESET_DEFAULT, ...json };
        }
      } catch {
        // Fallback to default
      }
      try {
        const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
        const apiRes = await fetch('/api/autopilot-planner', {
          method: 'POST',
          headers,
          body: JSON.stringify({ action: 'get_schedule_config' }),
        });
        const data = await apiRes.json().catch(() => null);
        if (apiRes.ok && data?.ok && data.config) {
          hydrated = {
            ...hydrated,
            ...data.config,
            daytimeWindow: { ...hydrated.daytimeWindow, ...(data.config.daytimeWindow || {}) },
            platformRules: { ...hydrated.platformRules, ...(data.config.platformRules || {}) },
            contentMix: { ...hydrated.contentMix, ...(data.config.contentMix || {}) },
            creativeControls: { ...hydrated.creativeControls, ...(data.config.creativeControls || {}) },
            publishingControls: { ...hydrated.publishingControls, ...(data.config.publishingControls || {}) },
          };
          src = data.source || 'supabase';
        }
      } catch {
        // Non-fatal offline fallback
      }
      try {
        if (src !== 'supabase') {
          const localRaw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
          if (localRaw) {
            const parsed = JSON.parse(localRaw);
            if (parsed && typeof parsed === 'object') {
              hydrated = { ...hydrated, ...parsed };
              src = 'local';
            }
          }
        }
      } catch {
        // Ignore malformed localStorage
      }
      if (active) {
        setConfig(hydrated);
        setSource(src);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const slotsInfo = useMemo(() => computeSlots(config), [config]);

  const localNowLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: config.timezone || 'America/Los_Angeles',
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      }).format(clockTick);
    } catch {
      return clockTick.toUTCString();
    }
  }, [clockTick, config.timezone]);

  const nextSlotLabel = useMemo(() => {
    if (!config.enabled) return 'Paused';
    if (config.pausedUntil && new Date(config.pausedUntil) > clockTick) {
      return `Paused until ${new Date(config.pausedUntil).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    }
    if (slotsInfo.all.length === 0) return 'None configured';
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: config.timezone || 'America/Los_Angeles',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      });
      const parts = fmt.formatToParts(clockTick);
      const h = Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
      const m = Number(parts.find((p) => p.type === 'minute')?.value || 0);
      const curMin = h * 60 + m;
      const next = slotsInfo.all.find((s) => s > curMin) ?? slotsInfo.all[0];
      return fmtTime12(fmtMin(next));
    } catch {
      return fmtTime12(fmtMin(slotsInfo.all[0]));
    }
  }, [clockTick, config, slotsInfo.all]);

  const updateDw = (patch) =>
    setConfig((prev) => ({
      ...prev,
      daytimeWindow: { ...prev.daytimeWindow, ...patch },
    }));

  const updateRule = (patch) =>
    setConfig((prev) => ({
      ...prev,
      platformRules: { ...prev.platformRules, ...patch },
    }));

  const updateMix = (patch) =>
    setConfig((prev) => ({
      ...prev,
      contentMix: { ...(prev.contentMix || PRESET_DEFAULT.contentMix), ...patch },
    }));

  const updateCreative = (patch) =>
    setConfig((prev) => ({
      ...prev,
      creativeControls: { ...(prev.creativeControls || PRESET_DEFAULT.creativeControls), ...patch },
    }));

  const updatePublishing = (patch) =>
    setConfig((prev) => ({
      ...prev,
      publishingControls: { ...(prev.publishingControls || PRESET_DEFAULT.publishingControls), ...patch },
    }));

  const handleImportConfig = (raw) =>
    setConfig((prev) => ({
      ...prev,
      ...raw,
      daytimeWindow: { ...prev.daytimeWindow, ...(raw.daytimeWindow || {}) },
      platformRules: { ...prev.platformRules, ...(raw.platformRules || {}) },
      contentMix: { ...prev.contentMix, ...(raw.contentMix || {}) },
      creativeControls: { ...prev.creativeControls, ...(raw.creativeControls || {}) },
      publishingControls: { ...prev.publishingControls, ...(raw.publishingControls || {}) },
    }));

  const updateSafeLimit = (key, patch) =>
    setConfig((prev) => {
      const base = PRESET_DEFAULT.platformSafeLimits[key] || {};
      const cur = prev.platformSafeLimits?.[key] || base;
      return {
        ...prev,
        platformSafeLimits: {
          ...PRESET_DEFAULT.platformSafeLimits,
          ...(prev.platformSafeLimits || {}),
          [key]: { ...base, ...cur, ...patch },
        },
      };
    });

  const toggleInList = (field, value) =>
    setConfig((prev) => {
      const cur = Array.isArray(prev[field]) ? prev[field] : [];
      const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
      return { ...prev, [field]: next };
    });

  const handlePauseFor = (hours) => {
    const dt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
    setConfig((prev) => ({ ...prev, pausedUntil: dt }));
    setStatus({ type: 'ok', text: `Draft paused for ${hours}h — click Save Settings to apply live.` });
  };

  const handleResumeNow = () => {
    setConfig((prev) => ({ ...prev, enabled: true, pausedUntil: null }));
    setStatus({ type: 'ok', text: 'Draft resumed — click Save Settings to apply live.' });
  };

  const handleAddOvernightSlot = (e) => {
    e.preventDefault();
    const clean = customSlot.trim();
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(clean)) {
      setStatus({ type: 'error', text: 'Enter time in 24h HH:MM format (e.g. 03:30).' });
      return;
    }
    setConfig((prev) => ({
      ...prev,
      overnightSlots: [...new Set([...(prev.overnightSlots || []), clean])].sort(),
    }));
    setCustomSlot('');
  };

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    setStatus(null);
    const payload = { ...config, updatedAt: new Date().toISOString() };
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Non-fatal
    }
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/autopilot-planner', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'save_schedule_config', config: payload }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data.persisted) {
        setConfig(data.config || payload);
        setSource('supabase');
        setStatus({
          type: 'ok',
          text: 'Saved live to Supabase Storage! GitHub Actions will enforce this schedule on the very next 30-minute tick — zero git push or Netlify credits used.',
        });
      } else {
        setStatus({
          type: 'warn',
          text: `Saved locally in this browser${data?.warning ? ` (${data.warning})` : ''}. Server storage unavailable.`,
        });
      }
    } catch {
      setStatus({ type: 'warn', text: 'Saved locally in this browser (API unreachable).' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-10 flex items-center justify-center gap-3 text-sm text-cyan-200">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading live Autopilot schedule &amp; safety settings...
      </div>
    );
  }

  const isPaused = !config.enabled || (config.pausedUntil && new Date(config.pausedUntil) > clockTick);

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <section className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300">
              <SlidersHorizontal className="w-4 h-4" /> Schedule, Cadence &amp; Integrity Settings
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white flex flex-wrap items-center gap-2.5">
              Autopilot Posting Schedule
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${
                  isPaused
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                    : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                }`}
              >
                {isPaused ? 'PAUSED' : 'LIVE'}
              </span>
              <span className="text-[11px] font-mono text-slate-400">source: {source}</span>
            </h2>
            <p className="text-xs text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-300" /> {localNowLabel}
              </span>
              <span>
                <strong className="text-emerald-300">{slotsInfo.all.length}</strong> slots/day
              </span>
              <span>
                Next slot: <strong className="text-white">{nextSlotLabel}</strong>
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPaused ? (
              <button
                type="button"
                disabled={!isAdmin}
                onClick={handleResumeNow}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <PlayCircle className="w-3.5 h-3.5" /> Resume Now
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => handlePauseFor(2)}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-950 border border-slate-700 text-amber-200 hover:border-amber-400/50 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PauseCircle className="w-3.5 h-3.5" /> Pause 2h
                </button>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => handlePauseFor(24)}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-950 border border-slate-700 text-amber-200 hover:border-amber-400/50 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PauseCircle className="w-3.5 h-3.5" /> Pause 24h
                </button>
              </>
            )}

            <button
              type="button"
              disabled={!isAdmin}
              onClick={() => {
                setConfig(PRESET_DEFAULT);
                setStatus({ type: 'ok', text: 'Loaded default: 5:00 AM–11:00 PM (30m) + 2:00 AM Pacific. Click Save Settings.' });
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-950 border border-slate-700 text-slate-300 hover:border-slate-500 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Preset
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={!isAdmin || saving}
              className="px-4 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 hover:brightness-110 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {!isAdmin ? <Lock className="w-3.5 h-3.5" /> : saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {isAdmin ? 'Save Settings' : 'Admin Only — Settings Locked'}
            </button>
          </div>
        </div>

        {!isAdmin && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              Viewing SentAIent&apos;s live posting schedule in Read-Only Demo Mode. All schedule, safe-limit, and publish controls are locked to Admin.
            </span>
            {onCreateMyBrand && (
              <button
                type="button"
                onClick={onCreateMyBrand}
                className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-100 font-bold cursor-pointer"
              >
                + Create My Brand
              </button>
            )}
          </div>
        )}

        {/* Live 24-Hour Visual Schedule Heatmap Bar (48 half-hour blocks) */}
        <div className="space-y-2 rounded-xl bg-slate-950/90 border border-slate-800 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <span className="text-slate-300 font-bold uppercase">24-Hour Posting Timeline ({config.timezone})</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" /> Daytime ({slotsInfo.daytime.size})
              </span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Overnight ({slotsInfo.overnight.size})
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-800" /> Quiet
              </span>
            </div>
          </div>
          <div className="grid gap-1 overflow-x-auto pb-1" style={{ gridTemplateColumns: 'repeat(48, minmax(8px, 1fr))' }}>
            {Array.from({ length: 48 }, (_, i) => {
              const min = i * 30;
              const isDay = slotsInfo.daytime.has(min);
              const isNight = !isDay && slotsInfo.overnight.has(min);
              const label = fmtTime12(fmtMin(min));
              return (
                <div
                  key={min}
                  title={`${label} — ${isDay ? 'Daytime active' : isNight ? 'Overnight slot' : 'Quiet'}`}
                  className={`h-5 rounded-sm transition ${
                    isDay
                      ? 'bg-emerald-400/90'
                      : isNight
                      ? 'bg-amber-400'
                      : 'bg-slate-800/80'
                  }`}
                />
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>12 AM</span>
            <span>3 AM</span>
            <span>6 AM</span>
            <span>9 AM</span>
            <span>12 PM</span>
            <span>3 PM</span>
            <span>6 PM</span>
            <span>9 PM</span>
            <span>11:30 PM</span>
          </div>
        </div>

        {status && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
              status.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                : status.type === 'error'
                ? 'bg-rose-500/10 border-rose-400/40 text-rose-200'
                : 'bg-amber-500/10 border-amber-400/40 text-amber-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{status.text}</span>
          </div>
        )}
      </section>

      {/* In-Page Control Center Quick Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-900/90 border border-slate-800 p-2">
        {[
          { id: 'all', label: 'All Controls' },
          { id: 'schedule', label: 'Schedule' },
          { id: 'mix', label: 'Content Mix & Tiers' },
          { id: 'creative', label: 'Creative & Voice Studio' },
          { id: 'platforms', label: 'Platforms & IG' },
          { id: 'automation', label: 'Automation & Run Now' },
        ].map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setSubSection(sec.id)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              subSection === sec.id
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>

      {/* Daytime Window & Overnight Slots */}
      <fieldset disabled={!isAdmin} className="contents">
      {(subSection === 'all' || subSection === 'schedule') && (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono uppercase text-emerald-300">
                <Sun className="w-4 h-4" /> Daytime Active Window
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Posts automatically at your chosen cadence throughout peak waking hours.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.daytimeWindow?.enabled !== false}
                onChange={(e) => updateDw({ enabled: e.target.checked })}
                className="w-4 h-4 accent-emerald-400"
              />
              Enabled
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] font-mono uppercase text-slate-400">Timezone (DST-Aware)</span>
              <select
                value={config.timezone}
                onChange={(e) => setConfig((prev) => ({ ...prev, timezone: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                {TIMEZONES.map((tz) => (
                  <option className="bg-slate-950 text-white" key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-mono uppercase text-slate-400">Start Time</span>
              <input
                type="time"
                value={`${String(config.daytimeWindow?.startHour ?? 5).padStart(2, '0')}:${String(config.daytimeWindow?.startMinute ?? 0).padStart(2, '0')}`}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(':').map(Number);
                  if (Number.isFinite(h) && Number.isFinite(m)) updateDw({ startHour: h, startMinute: m });
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-mono uppercase text-slate-400">End Time</span>
              <input
                type="time"
                value={`${String(config.daytimeWindow?.endHour ?? 23).padStart(2, '0')}:${String(config.daytimeWindow?.endMinute ?? 0).padStart(2, '0')}`}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(':').map(Number);
                  if (Number.isFinite(h) && Number.isFinite(m)) updateDw({ endHour: h, endMinute: m });
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase text-slate-400">Posting Interval</span>
            <div className="flex flex-wrap gap-1.5">
              {INTERVAL_PRESETS.map((opt) => {
                const active = Number(config.daytimeWindow?.intervalMinutes) === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateDw({ intervalMinutes: opt.value })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase text-slate-400">Active Days</span>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const active = (config.activeDays || []).includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleInList('activeDays', d.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-amber-300">
              <Moon className="w-4 h-4" /> Overnight Explicit Slots
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Only the selected overnight times will publish outside your daytime window (default: <strong>2:00 AM Pacific only</strong>).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {OVERNIGHT_CANDIDATES.map((slot) => {
              const active = (config.overnightSlots || []).includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleInList('overnightSlots', slot)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'
                  }`}
                >
                  {fmtTime12(slot)}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleAddOvernightSlot} className="flex items-center gap-2 pt-1">
            <input
              type="time"
              value={customSlot}
              onChange={(e) => setCustomSlot(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-950 border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 cursor-pointer"
            >
              + Add Custom Slot
            </button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Min Score</span>
              <input
                type="number"
                min={70}
                max={99}
                value={config.minQualityScore}
                onChange={(e) => setConfig((p) => ({ ...p, minQualityScore: Number(e.target.value) || 80 }))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Max / 24h</span>
              <input
                type="number"
                min={1}
                max={96}
                value={config.maxPostsPer24h}
                onChange={(e) => setConfig((p) => ({ ...p, maxPostsPer24h: Number(e.target.value) || 42 }))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Cooldown (m)</span>
              <input
                type="number"
                min={5}
                max={240}
                value={config.minCooldownMinutes}
                onChange={(e) => setConfig((p) => ({ ...p, minCooldownMinutes: Number(e.target.value) || 20 }))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Jitter (±m)</span>
              <input
                type="number"
                min={5}
                max={29}
                value={config.slotToleranceMinutes}
                onChange={(e) => setConfig((p) => ({ ...p, slotToleranceMinutes: Number(e.target.value) || 14 }))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
            </label>
          </div>
        </section>
      </div>
      )}

      {/* Content Mix & Rating Tier Drain Gate */}
      {(subSection === 'all' || subSection === 'mix') && (
      <section className="rounded-2xl bg-slate-900/90 border border-indigo-500/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-indigo-300">
              <Layers className="w-4 h-4" /> Content Mix &amp; Library Tier Drain
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Blend brand-new original posts with top-rated accumulated library content, draining <strong className="text-white">90–100% → 80–89%</strong> first and holding <strong className="text-amber-300">70–79%</strong> until you approve.
            </p>
          </div>
          {config.contentMix?.lowestTierNotifiedAt && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-[11px] font-mono text-amber-200">
              <Bell className="w-3.5 h-3.5" />
              <span>Alert sent {new Date(config.contentMix.lowestTierNotifiedAt).toLocaleDateString()}</span>
              <button
                type="button"
                onClick={() => updateMix({ lowestTierNotifiedAt: null })}
                className="underline hover:text-white cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <span className="text-[11px] font-mono uppercase text-slate-400">Publishing Source Mode</span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'hybrid', label: 'Hybrid (Library + New)' },
                { id: 'library_only', label: 'Library Only' },
                { id: 'new_only', label: 'New Content Only' },
              ].map((m) => {
                const active = (config.contentMix?.mode || 'hybrid') === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateMix({ mode: m.id })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-500/20 border-indigo-400 text-indigo-100'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(config.contentMix?.mode || 'hybrid') === 'hybrid' && (
            <div className="space-y-2.5">
              <span className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" /> Fresh New Content Frequency
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { n: 2, label: 'Every 2nd (50%)' },
                  { n: 3, label: 'Every 3rd (33%)' },
                  { n: 4, label: 'Every 4th (25%)' },
                  { n: 5, label: 'Every 5th (20%)' },
                  { n: 6, label: 'Every 6th' },
                ].map((opt) => {
                  const active = Number(config.contentMix?.newContentEveryNPosts || 3) === opt.n;
                  return (
                    <button
                      key={opt.n}
                      type="button"
                      onClick={() => updateMix({ newContentEveryNPosts: opt.n })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Visual 3-Stage Tier Drain Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-emerald-300">
              <span>1. S-TIER (90–100%)</span>
              <span>AUTO FIRST</span>
            </div>
            <p className="text-[11px] text-slate-300">Highest-rated integrity-verified library gems drain strictly descending first.</p>
          </div>
          <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/35 p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-cyan-300">
              <span>2. A-TIER ({config.contentMix?.lowestTierThreshold ?? 80}–89%)</span>
              <span>AUTO NEXT</span>
            </div>
            <p className="text-[11px] text-slate-300">Publishes automatically once every S-tier item is completed.</p>
          </div>
          <div
            className={`rounded-xl border p-3 space-y-1 ${
              config.contentMix?.allowLowestTier
                ? 'bg-emerald-500/10 border-emerald-400/40'
                : 'bg-amber-500/10 border-amber-400/40'
            }`}
          >
            <div
              className={`flex items-center justify-between text-[11px] font-mono font-bold ${
                config.contentMix?.allowLowestTier ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              <span>3. LOWEST ({config.contentMix?.lowestTierFloor ?? 70}–{(config.contentMix?.lowestTierThreshold ?? 80) - 1}%)</span>
              <span>{config.contentMix?.allowLowestTier ? 'APPROVED' : 'HELD • NOTIFY'}</span>
            </div>
            <p className="text-[11px] text-slate-300">
              {config.contentMix?.allowLowestTier
                ? 'Approved to publish once higher tiers are complete.'
                : 'Pauses & notifies you first before posting any lowest-tier piece.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <label className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={config.contentMix?.notifyBeforeLowestTier !== false}
              onChange={(e) => updateMix({ notifyBeforeLowestTier: e.target.checked })}
              className="mt-0.5 w-4 h-4 accent-amber-400"
            />
            <span className="space-y-0.5">
              <span className="block text-xs font-extrabold text-white">Notify Me Before Lowest Tier (70–79%)</span>
              <span className="block text-[11px] text-slate-400 leading-snug">
                Sends a one-time alert via Telegram (plus Email/SMS/Webhook when configured) as soon as all 80–100% posts are finished.
              </span>
            </span>
          </label>

          <label className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={config.contentMix?.allowLowestTier === true}
              onChange={(e) => updateMix({ allowLowestTier: e.target.checked })}
              className="mt-0.5 w-4 h-4 accent-emerald-400"
            />
            <span className="space-y-0.5">
              <span className="block text-xs font-extrabold text-white">Allow Lowest Tier (70–79%) Publishing</span>
              <span className="block text-[11px] text-slate-400 leading-snug">
                Keep OFF until notified. Toggle ON only when you want Autopilot to begin posting the 70–79% library tier.
              </span>
            </span>
          </label>
        </div>
      </section>
      )}

      {/* Creative Studio, Voice, Copy Governance & Automation Controls */}
      <AutopilotAdvancedControls
        config={config}
        updateCreative={updateCreative}
        updatePublishing={updatePublishing}
        onImportConfig={handleImportConfig}
        onNotify={setStatus}
        activeSection={subSection}
        isAdmin={isAdmin}
      />

      {/* Hard Platform Safe Ceilings (Anti-Ban Guardrails) */}
      {(subSection === 'all' || subSection === 'platforms') && (
      <section className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-emerald-300 font-bold">
              <ShieldCheck className="w-4 h-4" /> Hard Platform Safe Ceilings (Non-Bypassable Anti-Ban Rules)
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Enforced on every live publish and CI run — even <code className="text-cyan-300">--force-cooldown</code> cannot exceed these rolling 24h limits.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-mono text-emerald-200 font-bold self-start">
            HARD-CLAMPED
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { key: 'linkedin', title: 'LinkedIn (Personal)', field: 'maxPer24h', max: 3, cdField: 'minCooldownMinutes', note: '48h same-brand cooldown' },
            { key: 'facebook', title: 'Facebook Page', field: 'maxPer24h', max: 10, cdField: 'minCooldownMinutes', note: '12h same-brand cooldown' },
            { key: 'instagramCentral', title: 'IG Central (@sentaient.ai/.sai)', field: 'maxFeedPer24h', max: 12, cdField: 'minFeedCooldownMinutes', note: 'Feed/24h (Stories cap: 8)' },
            { key: 'instagramPerAccount', title: 'IG Per-App Account (×15)', field: 'maxFeedPer24h', max: 6, cdField: 'minFeedCooldownMinutes', note: 'Feed/24h (Stories cap: 4)' },
            { key: 'x', title: 'X / Twitter', field: 'maxPer24h', max: 15, cdField: 'minCooldownMinutes', note: 'Free tier limit: 17/24h' },
            { key: 'tiktok', title: 'TikTok', field: 'maxPer24h', max: 6, cdField: 'minCooldownMinutes', note: 'Anti-spam safe ceiling' },
            { key: 'youtube', title: 'YouTube Shorts', field: 'maxPer24h', max: 5, cdField: 'minCooldownMinutes', note: 'Daily quota ~6 uploads' },
            { key: 'bluesky', title: 'Bluesky', field: 'maxPer24h', max: 20, cdField: 'minCooldownMinutes', note: 'Organic feed safety' },
            { key: 'telegram', title: 'Telegram Bot Feed', field: 'maxPer24h', max: 48, cdField: 'minCooldownMinutes', note: 'Live notification feed' },
          ].map((item) => {
            const cur = config.platformSafeLimits?.[item.key] || PRESET_DEFAULT.platformSafeLimits[item.key] || {};
            const capVal = Number(cur[item.field] ?? 0);
            const cdVal = Number(cur[item.cdField] ?? 60);
            return (
              <div key={item.key} className="rounded-xl bg-slate-950/85 border border-slate-800 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">{item.title}</span>
                  <span className="text-[10px] font-mono text-emerald-300 font-bold">MAX {item.max}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-400">
                  <label className="space-y-1">
                    <span className="block uppercase">24h Cap</span>
                    <input
                      type="number"
                      min={0}
                      max={item.max}
                      value={capVal}
                      onChange={(e) => updateSafeLimit(item.key, { [item.field]: Math.max(0, Math.min(item.max, Number(e.target.value) || 0)) })}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block uppercase">Gap (min)</span>
                    <input
                      type="number"
                      min={5}
                      max={1440}
                      value={cdVal}
                      onChange={(e) => updateSafeLimit(item.key, { [item.cdField]: Math.max(5, Math.min(1440, Number(e.target.value) || 30)) })}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </label>
                </div>
                <div className="text-[10px] text-slate-500">{item.note}</div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* Integrity Gate, Routing & Per-Brand Controls */}
      {(subSection === 'all' || subSection === 'platforms') && (
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300">
          <ShieldCheck className="w-4 h-4" /> Safety Gates, Platforms &amp; Brand Pause Controls
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              key: 'enforceBrandIntegrityGate',
              title: 'Hard Brand-Content Integrity Gate',
              desc: 'Blocks mismatched cross-brand posts (e.g. MindWave dopamine content on Elevate snowboarding).',
            },
            {
              key: 'pairFacebookAndInstagram',
              title: 'Pair Facebook & Instagram',
              desc: 'Posts anything designed for FB or IG to both platforms automatically.',
            },
            {
              key: 'linkedinOnlyUnlessVisualSuitable',
              title: 'Smart LinkedIn-to-IG/FB Gate',
              desc: 'Keeps dry B2B memos on LinkedIn only; shares visual/product posts to IG + FB.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex items-start gap-3 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={config.platformRules?.[item.key] !== false}
                onChange={(e) => updateRule({ [item.key]: e.target.checked })}
                className="mt-0.5 w-4 h-4 accent-emerald-400"
              />
              <span className="space-y-0.5">
                <span className="block text-xs font-extrabold text-white">{item.title}</span>
                <span className="block text-[11px] text-slate-400 leading-snug">{item.desc}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-fuchsia-500/30 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="block text-xs font-mono uppercase font-bold text-fuchsia-300">
                Instagram Placements (Post · Story · Reel)
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Publish every Instagram post as a <strong className="text-white">Post</strong>, <strong className="text-white">Story</strong>, <strong className="text-white">Reel</strong>, or any combination including all 3. When both Post and Reel are selected, Reels use <code className="text-cyan-300">share_to_feed=false</code> to keep your grid clean.
              </p>
            </div>
            <select
              value={config.platformRules?.instagramStoryFormat || 'image'}
              onChange={(e) => updateRule({ instagramStoryFormat: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white focus:outline-none focus:border-fuchsia-400"
            >
              <option className="bg-slate-950 text-white" value="image">Story Format: Crisp 9:16 Image (Fast)</option>
              <option className="bg-slate-950 text-white" value="video">Story Format: 9:16 Video (With Reel)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'post', label: 'Feed Post' },
              { id: 'story', label: 'Story (9:16)' },
              { id: 'reel', label: 'Reel (9:16 Video)' },
            ].map((pl) => {
              const cur = Array.isArray(config.platformRules?.instagramPlacements) && config.platformRules.instagramPlacements.length > 0
                ? config.platformRules.instagramPlacements
                : ['post', 'story', 'reel'];
              const active = cur.includes(pl.id);
              const toggle = () => {
                const next = active ? cur.filter((x) => x !== pl.id) : [...cur, pl.id];
                if (next.length === 0) return; // keep at least 1 placement active
                updateRule({ instagramPlacements: ['post', 'story', 'reel'].filter((x) => next.includes(x)) });
              };
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={toggle}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    active
                      ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-100'
                      : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-600'
                  }`}
                >
                  {active ? '✓ ' : ''}{pl.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-mono uppercase text-slate-500 mr-1">Quick Presets:</span>
            {[
              { label: 'Post + Story', val: ['post', 'story'] },
              { label: 'All 3 (Post + Story + Reel)', val: ['post', 'story', 'reel'] },
              { label: 'Reel + Story', val: ['story', 'reel'] },
              { label: 'Story Only', val: ['story'] },
              { label: 'Post Only', val: ['post'] },
              { label: 'Reel Only', val: ['reel'] },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => updateRule({ instagramPlacements: preset.val })}
                className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-slate-900 border border-slate-700 text-slate-300 hover:border-fuchsia-400/60 hover:text-fuchsia-200 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-fuchsia-500/20 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-fuchsia-100 cursor-pointer pb-1.5">
              <input
                type="checkbox"
                checked={config.platformRules?.instagramTrialReels?.enabled !== false}
                onChange={(e) =>
                  updateRule({
                    instagramTrialReels: {
                      enabled: e.target.checked,
                      graduationStrategy: config.platformRules?.instagramTrialReels?.graduationStrategy || 'SS_PERFORMANCE',
                      trialRatioPercent: config.platformRules?.instagramTrialReels?.trialRatioPercent ?? 60,
                    },
                  })
                }
                className="w-4 h-4 accent-fuchsia-400"
              />
              <span>Enable IG Trial Reels</span>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">Trial Graduation Strategy</span>
              <select
                value={config.platformRules?.instagramTrialReels?.graduationStrategy || 'SS_PERFORMANCE'}
                onChange={(e) =>
                  updateRule({
                    instagramTrialReels: {
                      enabled: config.platformRules?.instagramTrialReels?.enabled !== false,
                      graduationStrategy: e.target.value,
                      trialRatioPercent: config.platformRules?.instagramTrialReels?.trialRatioPercent ?? 60,
                    },
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white focus:outline-none focus:border-fuchsia-400"
              >
                <option className="bg-slate-950 text-white" value="SS_PERFORMANCE">Auto by Performance (SS_PERFORMANCE)</option>
                <option className="bg-slate-950 text-white" value="MANUAL">Manual Review (MANUAL)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-slate-400">
                Trial Reel Ratio ({config.platformRules?.instagramTrialReels?.trialRatioPercent ?? 60}%)
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={config.platformRules?.instagramTrialReels?.trialRatioPercent ?? 60}
                onChange={(e) =>
                  updateRule({
                    instagramTrialReels: {
                      enabled: config.platformRules?.instagramTrialReels?.enabled !== false,
                      graduationStrategy: config.platformRules?.instagramTrialReels?.graduationStrategy || 'SS_PERFORMANCE',
                      trialRatioPercent: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-fuchsia-400"
              />
            </label>
          </div>
          <p className="text-[10px] text-slate-400">
            Trial Reels test your video with non-followers first using Meta Graph <code className="text-fuchsia-300">trial_params</code> and auto-fallback to a standard Reel if an account is below Meta&apos;s eligibility threshold.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase text-slate-400">Enabled Platforms</span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_PLATFORMS.map((p) => {
                const active = (config.platforms || []).includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleInList('platforms', p.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase text-slate-400">
              Brand Queue (Click to Pause / Resume)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_BRANDS.map((b) => {
                const paused = (config.brandBlacklist || []).includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleInList('brandBlacklist', b.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      paused
                        ? 'bg-rose-500/15 border-rose-400/50 text-rose-200 line-through'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-cyan-400/50'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
      )}
      </fieldset>

      <AutopilotDailyReportSettings />
    </div>
  );
}
