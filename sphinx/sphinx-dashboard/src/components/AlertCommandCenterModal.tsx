"use client";

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Bell,
  Mail,
  MessageSquare,
  Smartphone,
  Globe,
  Volume2,
  VolumeX,
  ShieldAlert,
  CheckCheck,
  Send,
  Download,
  Trash2,
  SlidersHorizontal,
  Server,
  Eye,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Sun,
  Clock,
  Repeat,
  Search,
  Plus,
  AlertTriangle,
  RotateCcw,
  Upload,
  Cloud,
  Link2,
  Radio,
  Play,
} from 'lucide-react';
import {
  alertDispatchEngine,
  ALERT_DOMAIN_META,
  AlertCategory,
  AlertChannelId,
  AlertCloudSyncState,
  AlertDomain,
  AlertPreferences,
  AlertSeverity,
  ChannelDeliveryReceipt,
  DispatchedAlertRecord,
  LIVE_AUTOMATIC_ALERT_CATEGORIES,
  MonitorStatusDetail,
  NearbyPoiScanGroup,
  ServerStatusDetail,
  WeatherBriefingScheduleMode,
  isDefaultUnsetHomeLocation,
  resolveAlertAnchor,
  parseEmailRecipients,
  parsePhoneRecipients,
} from '../lib/alerts/alertDispatchEngine';
import { tacticalSentinel } from '../lib/sentinel/TacticalSentinelService';
import { FITZPATRICK_PROFILES } from '../lib/solar/sunExposureEngine';

export type AlertModalTab = 'feed' | 'channels' | 'rules' | 'server';

interface AlertCommandCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpTo?: (lat: number, lon: number, zoom?: number) => void;
  onInspectAlert?: (record: DispatchedAlertRecord) => void;
  onSetHomeToCurrentView?: () => void;
  homeLocationConfigured?: boolean;
  onOpenSetupGuide?: (step?: 'home' | 'solar' | 'contacts' | 'rules' | 'cloud' | 'playbook') => void;
  onAskMaya?: (record: DispatchedAlertRecord) => void;
  onRunNearbyScan?: (radiusKm: number) => NearbyPoiScanGroup[];
  onTriggerWeatherBriefing?: () => Promise<DispatchedAlertRecord | null>;
  homeLocation: { lat: number; lon: number };
  currentCenter: { lat: number; lon: number };
  initialTab?: AlertModalTab;
}

const SEVERITIES: AlertSeverity[] = ['low', 'medium', 'high', 'critical'];
const COOLDOWN_PRESETS = [
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
  { label: '15m', value: 900 },
  { label: '30m', value: 1800 },
];
const RADIUS_PRESETS = [5, 10, 25, 50, 100, 250];
const QUAKE_MAG_PRESETS = [3.5, 4.5, 5.5, 6.0];
const WIND_KNOT_PRESETS = [25, 35, 50];
const UV_BURN_PRESETS = [5, 7, 9, 11];
const AQI_PRESETS = [51, 101, 151, 201];
const AIRCRAFT_ALT_PRESETS = [
  { label: '5k ft', value: 5000 },
  { label: '12k ft', value: 12000 },
  { label: '18k ft', value: 18000 },
  { label: '45k ft', value: 45000 },
];
const REMINDER_INTERVAL_PRESETS = [
  { label: '5m', value: 5 },
  { label: '10m', value: 10 },
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '60m', value: 60 },
  { label: '2h', value: 120 },
];
const SUN_REMINDER_PRESETS = [
  { label: 'Off', value: 0 },
  { label: '10m', value: 10 },
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '60m', value: 60 },
];
const SUN_PRE_LEAD_PRESETS = [0, 15, 30, 60];
const SUN_CLOSE_LEAD_PRESETS = [0, 10, 15, 30];
const REPEAT_PRESETS = [
  { label: '2×', value: 2 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: '∞', value: 0 },
];

export const AlertCommandCenterModal: React.FC<AlertCommandCenterModalProps> = ({
  isOpen,
  onClose,
  onJumpTo,
  onInspectAlert,
  onSetHomeToCurrentView,
  homeLocationConfigured,
  onOpenSetupGuide,
  onAskMaya,
  onRunNearbyScan,
  onTriggerWeatherBriefing,
  homeLocation,
  currentCenter,
  initialTab = 'feed',
}) => {
  const [activeTab, setActiveTab] = useState<AlertModalTab>(initialTab);
  const [prefs, setPrefs] = useState<AlertPreferences>(() => alertDispatchEngine.getPreferences());
  const [history, setHistory] = useState<DispatchedAlertRecord[]>(() => alertDispatchEngine.getHistory());
  const [storageError, setStorageError] = useState<string | null>(() => alertDispatchEngine.getStorageError());
  const [severityFilter, setSeverityFilter] = useState<'all' | AlertSeverity>('all');
  const [unreadOnlyFilter, setUnreadOnlyFilter] = useState(false);
  const [feedSearch, setFeedSearch] = useState('');
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    alertDispatchEngine.getBrowserNotificationPermission()
  );
  const [sentinelMuted, setSentinelMuted] = useState<boolean>(() => tacticalSentinel.getMuted());
  const [serverStatus, setServerStatus] = useState<ServerStatusDetail | null>(null);
  const wasOpenRef = useRef(false);
  const [testRunning, setTestRunning] = useState(false);
  const [lastTestBanner, setLastTestBanner] = useState<{
    title: string;
    delivered: number;
    total: number;
    receipts: ChannelDeliveryReceipt[];
  } | null>(null);
  const [testingChannel, setTestingChannel] = useState<AlertChannelId | null>(null);
  const [retryingAlertId, setRetryingAlertId] = useState<string | null>(null);
  const [channelTestReceipts, setChannelTestReceipts] = useState<Partial<Record<AlertChannelId, ChannelDeliveryReceipt>>>({});
  const [swReady, setSwReady] = useState(false);
  const [textbeltQuotaInfo, setTextbeltQuotaInfo] = useState<{ checking?: boolean; ok?: boolean; quotaRemaining?: number | null; error?: string } | null>(null);
  const [telegramDetectInfo, setTelegramDetectInfo] = useState<{ detecting?: boolean; ok?: boolean; msg?: string } | null>(null);
  const [copiedNtfyTopic, setCopiedNtfyTopic] = useState(false);

  // Draft inputs for chip-based Email and SMS recipient managers
  const [emailDraft, setEmailDraft] = useState('');
  const [emailFeedback, setEmailFeedback] = useState<{ kind: 'saved' | 'error'; msg: string } | null>(null);
  const [smsDraft, setSmsDraft] = useState('');
  const [smsFeedback, setSmsFeedback] = useState<{ kind: 'saved' | 'error'; msg: string } | null>(null);

  const [copiedEnv, setCopiedEnv] = useState(false);
  const [domainFilter, setDomainFilter] = useState<'all' | AlertDomain>('all');
  const [ruleSearch, setRuleSearch] = useState('');
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);
  const [configNotice, setConfigNotice] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [syncState, setSyncState] = useState<AlertCloudSyncState>(() => alertDispatchEngine.getCloudSyncState());
  const [monitorStatus, setMonitorStatus] = useState<MonitorStatusDetail | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [sweepBusy, setSweepBusy] = useState(false);
  const [pairingDraft, setPairingDraft] = useState('');
  const [showPairingInput, setShowPairingInput] = useState(false);
  const [copiedPairing, setCopiedPairing] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [nearbyScanRadiusKm, setNearbyScanRadiusKm] = useState<number>(25);
  const [nearbyScanGroups, setNearbyScanGroups] = useState<NearbyPoiScanGroup[] | null>(null);
  const [weatherBriefingBusy, setWeatherBriefingBusy] = useState(false);
  const [weatherBriefingMsg, setWeatherBriefingMsg] = useState<string | null>(null);
  const [webPushBusy, setWebPushBusy] = useState(false);
  const [webPushNotice, setWebPushNotice] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    const refresh = () => {
      setPrefs(alertDispatchEngine.getPreferences());
      setHistory(alertDispatchEngine.getHistory());
      setStorageError(alertDispatchEngine.getStorageError());
      setBrowserPerm(alertDispatchEngine.getBrowserNotificationPermission());
      setSyncState(alertDispatchEngine.getCloudSyncState());
    };
    refresh();
    return alertDispatchEngine.subscribe(refresh);
  }, []);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      alertDispatchEngine.reloadFromStorage();
      setActiveTab(initialTab || 'feed');
      setLastTestBanner(null);
      setSentinelMuted(tacticalSentinel.getMuted());
      setBrowserPerm(alertDispatchEngine.getBrowserNotificationPermission());
      alertDispatchEngine.ensureServiceWorkerRegistered().then(setSwReady);
      alertDispatchEngine.fetchServerStatusDetail().then(setServerStatus);
      alertDispatchEngine.fetchMonitorStatus().then(setMonitorStatus);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    alertDispatchEngine.setHomeLocationContext(homeLocation);
  }, [isOpen, homeLocation.lat, homeLocation.lon]);

  if (!isOpen) return null;

  const unreadCount = history.filter((h) => !h.acknowledged).length;
  const filteredHistory = history.filter((h) => {
    if (severityFilter !== 'all' && h.severity !== severityFilter) return false;
    if (unreadOnlyFilter && h.acknowledged) return false;
    if (feedSearch.trim()) {
      const q = feedSearch.trim().toLowerCase();
      return (
        h.title.toLowerCase().includes(q) ||
        h.description.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const homeIsUnsetDefault =
    homeLocationConfigured === false || isDefaultUnsetHomeLocation(homeLocation);
  const resolvedAnchor = resolveAlertAnchor(
    prefs.referenceMode,
    homeLocation,
    currentCenter,
    homeLocationConfigured
  );
  const effectiveMonitorLocation =
    homeIsUnsetDefault && !isDefaultUnsetHomeLocation(currentCenter) ? currentCenter : homeLocation;
  const sunWindow = alertDispatchEngine.getSunWindowSnapshot(resolvedAnchor.lat, resolvedAnchor.lon);
  const sunCompletedToday = alertDispatchEngine.isSunCompletedToday();
  const sunRule = prefs.rules.optimal_sun_window;
  const allRuleKeys = LIVE_AUTOMATIC_ALERT_CATEGORIES.filter((k) => Boolean(prefs.rules[k]));
  const armedCount = allRuleKeys.filter((k) => prefs.rules[k]?.enabled).length;
  const filteredRuleKeys = allRuleKeys.filter((cat) => {
    const r = prefs.rules[cat];
    if (!r) return false;
    if (domainFilter !== 'all' && r.domain !== domainFilter) return false;
    if (ruleSearch.trim()) {
      const q = ruleSearch.trim().toLowerCase();
      return (
        r.label.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleRunNearbyScanClick = (radiusOverride?: number) => {
    const r = radiusOverride ?? nearbyScanRadiusKm;
    if (radiusOverride !== undefined) setNearbyScanRadiusKm(radiusOverride);
    if (!onRunNearbyScan) return;
    setNearbyScanGroups(onRunNearbyScan(r));
  };

  const handleTriggerWeatherBriefingClick = async () => {
    setWeatherBriefingBusy(true);
    setWeatherBriefingMsg(null);
    try {
      const rec = onTriggerWeatherBriefing
        ? await onTriggerWeatherBriefing()
        : await alertDispatchEngine.evaluateLiveWeatherUpdates(
            resolvedAnchor.lat,
            resolvedAnchor.lon,
            undefined,
            { forceBriefing: true }
          );
      if (rec) {
        setWeatherBriefingMsg(`✓ ${rec.title}: ${rec.description}`);
      } else {
        setWeatherBriefingMsg('Unable to fetch live weather right now (ensure Home Location is set and network is online).');
      }
    } finally {
      setWeatherBriefingBusy(false);
    }
  };

  const commitEmailDraft = (overrideRaw?: string, silentIfEmpty = false): string[] => {
    const raw = (overrideRaw ?? emailDraft).trim();
    const current = alertDispatchEngine.getPreferences().channels.email.recipients;
    if (!raw) {
      if (!silentIfEmpty) setEmailFeedback(null);
      return current;
    }
    const { valid, invalid } = parseEmailRecipients(raw);
    if (valid.length === 0) {
      setEmailFeedback({
        kind: 'error',
        msg: 'Enter a valid email address (e.g. name@domain.com).',
      });
      return current;
    }
    const merged = [...new Set([...current, ...valid])];
    const autoEnable = current.length === 0 || alertDispatchEngine.getPreferences().channels.email.enabled;
    alertDispatchEngine.updateChannel('email', { recipients: merged, enabled: autoEnable });
    setEmailDraft(invalid.join(', '));
    setEmailFeedback(
      invalid.length > 0
        ? { kind: 'error', msg: `Saved ${valid.length} email(s); invalid skipped: ${invalid.join(', ')}` }
        : { kind: 'saved', msg: `Saved ${valid.join(', ')} ✓` }
    );
    return merged;
  };

  const removeEmailRecipient = (addr: string) => {
    const next = prefs.channels.email.recipients.filter((r) => r !== addr);
    alertDispatchEngine.updateChannel('email', {
      recipients: next,
      ...(next.length === 0 ? { enabled: false } : {}),
    });
    setEmailFeedback({ kind: 'saved', msg: `Removed ${addr}` });
  };

  const commitSmsDraft = (overrideRaw?: string, silentIfEmpty = false): string[] => {
    const raw = (overrideRaw ?? smsDraft).trim();
    const current = alertDispatchEngine.getPreferences().channels.sms.recipients;
    if (!raw) {
      if (!silentIfEmpty) setSmsFeedback(null);
      return current;
    }
    const { valid, invalid } = parsePhoneRecipients(raw);
    if (valid.length === 0) {
      setSmsFeedback({
        kind: 'error',
        msg: 'Enter a valid phone number (e.g. 5551234567 or +15551234567).',
      });
      return current;
    }
    const merged = [...new Set([...current, ...valid])];
    const autoEnable = current.length === 0 || alertDispatchEngine.getPreferences().channels.sms.enabled;
    alertDispatchEngine.updateChannel('sms', { recipients: merged, enabled: autoEnable });
    setSmsDraft(invalid.join(', '));
    setSmsFeedback(
      invalid.length > 0
        ? { kind: 'error', msg: `Saved ${valid.join(', ')}; invalid skipped: ${invalid.join(', ')}` }
        : { kind: 'saved', msg: `Saved ${valid.join(', ')} ✓` }
    );
    return merged;
  };

  const removeSmsRecipient = (phone: string) => {
    const next = prefs.channels.sms.recipients.filter((r) => r !== phone);
    alertDispatchEngine.updateChannel('sms', {
      recipients: next,
      ...(next.length === 0 ? { enabled: false } : {}),
    });
    setSmsFeedback({ kind: 'saved', msg: `Removed ${phone}` });
  };

  const flushPendingContactDrafts = () => {
    if (emailDraft.trim()) {
      const { valid } = parseEmailRecipients(emailDraft);
      if (valid.length > 0) commitEmailDraft(emailDraft, true);
    }
    if (smsDraft.trim()) {
      const { valid } = parsePhoneRecipients(smsDraft);
      if (valid.length > 0) commitSmsDraft(smsDraft, true);
    }
  };

  const handleCloseModal = () => {
    flushPendingContactDrafts();
    onClose();
  };

  const handleEnableBrowserPush = async () => {
    const res = await alertDispatchEngine.requestBrowserNotificationPermission();
    setBrowserPerm(res);
    alertDispatchEngine.ensureServiceWorkerRegistered().then(setSwReady);
    if (res === 'granted') {
      alertDispatchEngine.updateChannel('browser', { enabled: true });
    }
  };

  const handleToggleNativeWebPush = async () => {
    setWebPushBusy(true);
    setWebPushNotice(null);
    const hasSubs = (prefs.channels.web_push?.subscriptions?.length || 0) > 0;
    if (hasSubs && prefs.channels.web_push.enabled) {
      const res = await alertDispatchEngine.unsubscribeNativeWebPush();
      setWebPushBusy(false);
      setWebPushNotice(
        res.ok
          ? { kind: 'ok', msg: 'Removed this device from native lock-screen Web Push.' }
          : { kind: 'err', msg: res.error || 'Failed to disable Web Push.' }
      );
      return;
    }
    const res = await alertDispatchEngine.subscribeNativeWebPush();
    setWebPushBusy(false);
    setWebPushNotice(
      res.ok
        ? { kind: 'ok', msg: `Lock-screen Web Push armed (${res.count || 1} device${(res.count || 1) === 1 ? '' : 's'}).` }
        : { kind: 'err', msg: res.error || 'Unable to enable lock-screen Web Push.' }
    );
  };

  const handleGenerateNtfyTopic = () => {
    const url = alertDispatchEngine.generatePrivateNtfyTopicUrl();
    alertDispatchEngine.updateChannel('ntfy', {
      enabled: true,
      topicUrl: url,
    });
  };

  const handleCopyNtfyTopic = () => {
    const raw = prefs.channels.ntfy.topicUrl.trim();
    const topicOnly = raw.split('/').filter(Boolean).pop() || raw;
    if (!topicOnly) return;
    navigator.clipboard?.writeText(topicOnly);
    setCopiedNtfyTopic(true);
    setTimeout(() => setCopiedNtfyTopic(false), 2000);
  };

  const handleCheckTextbeltQuota = async () => {
    setTextbeltQuotaInfo({ checking: true });
    const res = await alertDispatchEngine.checkTextbeltQuota();
    setTextbeltQuotaInfo({
      checking: false,
      ok: res.ok,
      quotaRemaining: res.quotaRemaining,
      error: res.error,
    });
  };

  const handleDetectTelegramChat = async () => {
    setTelegramDetectInfo({ detecting: true });
    const res = await alertDispatchEngine.detectTelegramChatId();
    setTelegramDetectInfo({
      detecting: false,
      ok: res.ok,
      msg: res.ok ? `Detected ${res.label || res.chatId} (${res.chatId}) ✓` : res.error || 'Unable to detect Chat ID.',
    });
  };

  const handleRunTestAlert = async () => {
    flushPendingContactDrafts();
    setTestRunning(true);
    try {
      const rec = await alertDispatchEngine.dispatchAlert(
        {
          id: `test_drill_${Date.now()}`,
          category: 'system_tactical',
          title: 'Multi-Channel Sentinel Drill',
          description: 'End-to-end verification across browser push, Maya voice, email, SMS, and webhook relays.',
          severity: 'high',
          distanceMeters: 4200,
          targetCoords: { lat: resolvedAnchor.lat, lng: resolvedAnchor.lon },
          actionText: 'Verify notification receipts',
        },
        { forceTest: true, bypassCooldown: true }
      );
      if (rec) {
        const receipts = rec.receipts || [];
        const delivered = receipts.filter((r) => r.status === 'delivered').length;
        const receiptMap: Partial<Record<AlertChannelId, ChannelDeliveryReceipt>> = {};
        receipts.forEach((r) => {
          receiptMap[r.channel] = r;
        });
        setChannelTestReceipts((prev) => ({ ...prev, ...receiptMap }));
        setLastTestBanner({
          title: rec.title,
          delivered,
          total: receipts.length,
          receipts,
        });
      }
    } finally {
      setTestRunning(false);
    }
  };

  const handleTestSingleChannel = async (channelId: AlertChannelId) => {
    if (channelId === 'email' && emailDraft.trim()) commitEmailDraft(emailDraft, false);
    if (channelId === 'sms' && smsDraft.trim()) commitSmsDraft(smsDraft, false);
    setTestingChannel(channelId);
    try {
      const receipt = await alertDispatchEngine.testSingleChannel(channelId, resolvedAnchor);
      setChannelTestReceipts((prev) => ({ ...prev, [channelId]: receipt }));
      if (channelId === 'sms' && typeof receipt.quotaRemaining === 'number') {
        setTextbeltQuotaInfo({ ok: true, quotaRemaining: receipt.quotaRemaining });
      }
    } finally {
      setTestingChannel(null);
    }
  };

  const handleRetryAlert = async (alertId: string) => {
    setRetryingAlertId(alertId);
    try {
      await alertDispatchEngine.retryAlertDispatch(alertId);
    } finally {
      setRetryingAlertId(null);
    }
  };

  const handleDownloadExport = (format: 'json' | 'csv') => {
    const content = alertDispatchEngine.exportHistory(format);
    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sphinx-alerts-${new Date().toISOString().slice(0, 10)}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportConfig = () => {
    const json = alertDispatchEngine.exportPreferencesJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sphinx-alert-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setConfigNotice({ kind: 'ok', msg: 'Exported alert configuration JSON.' });
  };

  const handleImportConfig = () => {
    const res = alertDispatchEngine.importPreferencesJson(importText);
    if (res.ok) {
      setConfigNotice({ kind: 'ok', msg: 'Imported & saved alert configuration ✓' });
      setImportText('');
      setShowImportBox(false);
    } else {
      setConfigNotice({ kind: 'err', msg: res.error || 'Import failed.' });
    }
  };

  const sevBadgeClass = (sev: AlertSeverity) => {
    switch (sev) {
      case 'critical':
        return 'bg-red-950 text-red-300 border-red-500/70';
      case 'high':
        return 'bg-amber-950 text-amber-300 border-amber-500/70';
      case 'medium':
        return 'bg-cyan-950 text-cyan-300 border-cyan-500/70';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-600';
    }
  };

  const receiptBadgeClass = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'bg-emerald-950/70 text-emerald-300 border-emerald-600/60';
      case 'unconfigured':
        return 'bg-amber-950/70 text-amber-300 border-amber-600/60';
      case 'failed':
        return 'bg-red-950/70 text-red-300 border-red-600/60';
      default:
        return 'bg-slate-900 text-slate-400 border-slate-700';
    }
  };

  const renderChannelReceiptNote = (ch: AlertChannelId) => {
    const r = channelTestReceipts[ch];
    if (!r) return null;
    const tone =
      r.status === 'delivered'
        ? 'text-emerald-300 border-emerald-700/60 bg-emerald-950/40'
        : r.status === 'unconfigured'
          ? 'text-amber-200 border-amber-700/60 bg-amber-950/40'
          : 'text-red-300 border-red-700/60 bg-red-950/40';
    const prefix = r.status === 'delivered' ? '✓ Delivered' : r.status === 'unconfigured' ? '⚠ Provider Key Needed' : '✗ Failed';
    return (
      <div className={`px-2.5 py-1.5 rounded-lg border text-[10px] leading-snug ${tone}`}>
        <strong>{prefix}</strong>
        {r.provider ? ` (${r.provider})` : ''}
        {r.message ? ` — ${r.message}` : ''}
      </div>
    );
  };

  const serverProviderBadge = (provider: string | null | undefined) => {
    if (provider) {
      return {
        label: provider.toUpperCase(),
        cls: 'bg-emerald-950 text-emerald-300 border-emerald-600',
      };
    }
    if (serverStatus && !serverStatus.reachable) {
      return {
        label: 'RELAY OFFLINE',
        cls: 'bg-red-950 text-red-300 border-red-600',
      };
    }
    return {
      label: 'NEEDS KEY',
      cls: 'bg-amber-950 text-amber-300 border-amber-700',
    };
  };

  const emailProviderBadge = serverProviderBadge(serverStatus?.providers?.email);
  const smsProviderBadge = (() => {
    const customTbKey = prefs.channels.sms.textbeltApiKey?.trim();
    if (customTbKey) {
      return {
        label: customTbKey === 'textbelt' ? 'TEXTBELT (FREE TEST)' : 'TEXTBELT (KEY READY)',
        cls: 'bg-emerald-950 text-emerald-300 border-emerald-600',
      };
    }
    return serverProviderBadge(serverStatus?.providers?.sms);
  })();

  const envSnippet = `# Email (choose one)
RESEND_API_KEY=re_...
# SENDGRID_API_KEY=SG....
ALERT_FROM_EMAIL=SPHINX Alerts <alerts@sentaient.com>

# SMS via Textbelt (No Twilio Required — use "textbelt" for 1 free test SMS/day or create a key at textbelt.com)
TEXTBELT_API_KEY=

# Optional SMS via Twilio
# TWILIO_ACCOUNT_SID=AC...
# TWILIO_AUTH_TOKEN=...
# TWILIO_FROM_NUMBER=+15551234567

# Optional Server Bot Tokens
TELEGRAM_BOT_TOKEN=
PUSHOVER_APP_TOKEN=

# Optional 24/7 Cloud Sync & Scheduled Background Alerts (Netlify)
ALERT_MONITOR_INTERVAL_MS=300000
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=`;

  const handleToggleBackgroundWatch = async () => {
    setSyncBusy(true);
    setCloudNotice(null);
    const nextBg = !syncState.backgroundMonitoringEnabled;
    const res = await alertDispatchEngine.setCloudSyncOptions({
      cloudSyncEnabled: nextBg ? true : syncState.cloudSyncEnabled,
      backgroundMonitoringEnabled: nextBg,
      homeLocation: effectiveMonitorLocation,
    });
    setSyncBusy(false);
    setCloudNotice(
      res.ok
        ? {
            kind: 'ok',
            msg: nextBg
              ? `24/7 Background Watch ARMED (${res.storageBackend || 'cloud'}). Alerts run every 5 min even with tabs closed.`
              : '24/7 Background Watch paused. Local preferences remain synced.',
          }
        : { kind: 'err', msg: res.error || 'Failed to update 24/7 Background Watch.' }
    );
    alertDispatchEngine.fetchMonitorStatus().then(setMonitorStatus);
  };

  const handleManualPushSync = async () => {
    setSyncBusy(true);
    setCloudNotice(null);
    const res = await alertDispatchEngine.setCloudSyncOptions({
      cloudSyncEnabled: true,
      homeLocation: effectiveMonitorLocation,
    });
    setSyncBusy(false);
    setCloudNotice(
      res.ok
        ? { kind: 'ok', msg: `Cloud profile synced to ${res.storageBackend || 'server'} ✓` }
        : { kind: 'err', msg: res.error || 'Cloud sync push failed.' }
    );
  };

  const handleManualPullSync = async () => {
    setSyncBusy(true);
    setCloudNotice(null);
    const res = await alertDispatchEngine.pullCloudSync();
    setSyncBusy(false);
    setCloudNotice(
      res.ok
        ? {
            kind: 'ok',
            msg: `Pulled remote settings${res.mergedAlerts ? ` & ${res.mergedAlerts} background alert(s)` : ''} ✓`,
          }
        : { kind: 'err', msg: res.error || 'Cloud pull failed.' }
    );
  };

  const handleRunBackgroundSweepNow = async () => {
    setSweepBusy(true);
    setCloudNotice(null);
    const res = await alertDispatchEngine.runBackgroundMonitorNow(effectiveMonitorLocation);
    setSweepBusy(false);
    if (res.ok) {
      setCloudNotice({
        kind: 'ok',
        msg: res.skipped
          ? `Sweep skipped (${res.reason || 'no active server channels enabled'})`
          : `Evaluated ${res.feedsChecked ?? 0} live feeds • ${res.alertsTriggered ?? 0} alert(s) triggered ✓`,
      });
    } else {
      setCloudNotice({ kind: 'err', msg: res.error || '24/7 monitor sweep failed.' });
    }
  };

  const handleApplyPairing = async () => {
    setSyncBusy(true);
    setCloudNotice(null);
    const res = await alertDispatchEngine.applyPairingCode(pairingDraft);
    setSyncBusy(false);
    if (res.ok) {
      setPairingDraft('');
      setShowPairingInput(false);
      setCloudNotice({ kind: 'ok', msg: 'Device linked and alert settings synced ✓' });
    } else {
      setCloudNotice({ kind: 'err', msg: res.error || 'Could not link pairing code.' });
    }
  };

  return (
    <div
      data-testid="alert-command-center-modal"
      className="fixed inset-0 z-[125] flex items-center justify-center bg-black/85 backdrop-blur-xl p-2 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#040914]/95 border border-cyan-500/40 rounded-2xl shadow-[0_0_60px_rgba(6,182,212,0.28)] flex flex-col overflow-hidden font-mono text-xs text-slate-200">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-cyan-950/80 via-[#060c1a] to-rose-950/60 border-b border-cyan-800/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-950 border border-cyan-400/70 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)]">
              <Bell className="text-cyan-300" size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wider">
                  SPHINX MULTI-CHANNEL ALERT COMMAND CENTER
                </h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
                    {unreadCount} UNREAD
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Real-time routing to Email, SMS, Desktop/Mobile Push, Maya Neural Voice, Discord, Slack, Telegram &amp; ntfy
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('server')}
              className={`px-2.5 py-1.5 rounded-lg border font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-colors ${
                syncState.backgroundMonitoringEnabled
                  ? 'bg-cyan-950 text-cyan-200 border-cyan-400/70'
                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
              }`}
              title="Configure 24/7 Background Watch & Cross-Device Cloud Sync"
            >
              <Cloud size={11} />
              <span>{syncState.backgroundMonitoringEnabled ? '24/7 WATCH: ON' : '24/7 WATCH: OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => alertDispatchEngine.updatePreferences({ enabled: !prefs.enabled })}
              className={`px-3 py-1.5 rounded-lg border font-bold text-[11px] cursor-pointer transition-colors ${
                prefs.enabled
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-500/70'
                  : 'bg-red-950 text-red-300 border-red-500/70'
              }`}
            >
              {prefs.enabled ? 'SENTINEL ARMED' : 'SENTINEL PAUSED'}
            </button>
            <button
              type="button"
              onClick={handleRunTestAlert}
              disabled={testRunning}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={12} />
              <span>{testRunning ? 'DISPATCHING...' : 'TEST ALL'}</span>
            </button>
            <button
              type="button"
              onClick={handleCloseModal}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
              title="Close Alert Command Center"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Storage Error Alert if browser blocks localStorage */}
        {storageError && (
          <div className="px-5 py-2 bg-red-950/80 border-b border-red-500/50 text-red-200 text-[11px] flex items-center gap-2 shrink-0">
            <AlertTriangle size={14} className="shrink-0 text-red-400" />
            <span>Storage warning: {storageError}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-5 py-2 bg-black/50 border-b border-slate-800 flex flex-wrap gap-2 shrink-0">
          {[
            { id: 'feed' as AlertModalTab, label: `Live Feed (${history.length})`, icon: ShieldAlert },
            {
              id: 'channels' as AlertModalTab,
              label: `Delivery Channels (${prefs.channels.email.recipients.length + prefs.channels.sms.recipients.length} contacts)`,
              icon: Mail,
            },
            { id: 'rules' as AlertModalTab, label: `Rules, Sun & Reminders (${allRuleKeys.length})`, icon: SlidersHorizontal },
            { id: 'server' as AlertModalTab, label: '24/7 Sync & Server', icon: Server },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === t.id
                    ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Icon size={13} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Inline Test Dispatch Banner (preserves active setup tab) */}
        {lastTestBanner && (
          <div
            data-testid="alert-test-result-banner"
            className="px-5 py-2.5 bg-cyan-950/60 border-b border-cyan-500/40 text-[11px] flex flex-wrap items-center justify-between gap-2 shrink-0"
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-bold text-cyan-200">
                ✓ {lastTestBanner.title} ({lastTestBanner.delivered}/{lastTestBanner.total} delivered)
              </span>
              <div className="flex flex-wrap gap-1">
                {lastTestBanner.receipts.map((r) => {
                  const sym = r.status === 'delivered' ? '✓' : r.status === 'unconfigured' ? '⚠' : r.status === 'failed' ? '✗' : '•';
                  const cls =
                    r.status === 'delivered'
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                      : r.status === 'unconfigured'
                        ? 'bg-amber-950/70 border-amber-500/50 text-amber-200'
                        : r.status === 'failed'
                          ? 'bg-red-950/70 border-red-500/50 text-red-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300';
                  return (
                    <span
                      key={`${r.channel}-${r.status}`}
                      className={`px-1.5 py-0.5 rounded border text-[10px] ${cls}`}
                      title={r.message || r.status}
                    >
                      {sym} {r.channel.replace(/_/g, ' ')}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeTab !== 'feed' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('feed')}
                  className="px-2 py-0.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[10px] cursor-pointer"
                >
                  View in Live Feed
                </button>
              )}
              <button
                type="button"
                onClick={() => setLastTestBanner(null)}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                title="Dismiss test summary"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )}

        {/* Tab Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'feed' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-2.5 py-1 rounded border text-[11px] uppercase font-bold cursor-pointer ${
                        severityFilter === sev
                          ? 'bg-cyan-900/70 border-cyan-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setUnreadOnlyFilter((v) => !v)}
                    className={`px-2.5 py-1 rounded border text-[11px] uppercase font-bold cursor-pointer ${
                      unreadOnlyFilter
                        ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                  <span
                    title="Alerts only fire from real live sensors, official NOAA/NWS warnings, and exact local Sun Windows (synthetic/offline baseline layers are excluded)."
                    className="px-2 py-1 rounded border border-emerald-700/60 bg-emerald-950/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider"
                  >
                    LIVE TELEMETRY ONLY
                  </span>
                  <div className="relative">
                    <Search size={12} className="absolute left-2.5 top-2 text-slate-500" />
                    <input
                      type="text"
                      value={feedSearch}
                      onChange={(e) => setFeedSearch(e.target.value)}
                      placeholder="Filter feed..."
                      className="pl-7 pr-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-white w-40 sm:w-52 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {onRunNearbyScan && (
                    <button
                      type="button"
                      data-testid="btn-scan-nearby-pois"
                      onClick={() => handleRunNearbyScanClick()}
                      className="px-2.5 py-1 rounded bg-emerald-950/70 border border-emerald-500/60 hover:bg-emerald-900 text-emerald-200 flex items-center gap-1 cursor-pointer font-bold"
                      title="On-demand scan of fixed trails, springs, towers, hospitals & infrastructure near your anchor"
                    >
                      <Globe size={12} />
                      <span>Scan Nearby ({nearbyScanRadiusKm}km)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="btn-weather-briefing-feed"
                    disabled={weatherBriefingBusy}
                    onClick={handleTriggerWeatherBriefingClick}
                    className="px-2.5 py-1 rounded bg-sky-950/70 border border-sky-500/60 hover:bg-sky-900 text-sky-200 flex items-center gap-1 cursor-pointer font-bold disabled:opacity-50"
                    title="Fetch live Open-Meteo weather and speak/dispatch a Weather Briefing"
                  >
                    <Volume2 size={12} />
                    <span>{weatherBriefingBusy ? 'Briefing...' : 'Weather Briefing'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => alertDispatchEngine.acknowledgeAll()}
                    className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-500 text-slate-200 flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck size={12} />
                    <span>Ack All</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadExport('json')}
                    className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-500 text-slate-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Download size={12} />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadExport('csv')}
                    className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-500 text-slate-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Download size={12} />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => alertDispatchEngine.clearHistory()}
                    className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-red-500 text-red-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {weatherBriefingMsg && (
                <div className="p-2.5 rounded-lg bg-sky-950/50 border border-sky-500/40 text-sky-200 text-[11px] flex items-center justify-between gap-2">
                  <span>{weatherBriefingMsg}</span>
                  <button
                    type="button"
                    onClick={() => setWeatherBriefingMsg(null)}
                    className="text-sky-300 hover:text-white cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {/* On-Demand Nearby Waypoints & Infrastructure Results Card */}
              {nearbyScanGroups !== null && (
                <div
                  data-testid="nearby-poi-scan-panel"
                  className="p-3.5 rounded-xl bg-slate-950/90 border border-emerald-500/40 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-emerald-300 uppercase">
                        On-Demand Nearby Waypoints &amp; Infrastructure ({nearbyScanGroups.reduce((s, g) => s + g.count, 0)} in {nearbyScanRadiusKm} km)
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Fixed terrain waypoints, parks, trails, towers &amp; facilities are on-demand only — never automatic spam alerts.
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[5, 10, 25, 50].map((km) => (
                        <button
                          key={km}
                          type="button"
                          onClick={() => handleRunNearbyScanClick(km)}
                          className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                            nearbyScanRadiusKm === km
                              ? 'bg-emerald-500 text-black border-emerald-300'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {km}km
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setNearbyScanGroups(null)}
                        className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                        title="Dismiss scan results"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                  {nearbyScanGroups.length === 0 ? (
                    <div className="text-[11px] text-slate-400 py-2">
                      No cached waypoints or infrastructure found within {nearbyScanRadiusKm} km of your anchor yet (pan map or zoom out to load Watchtower tiles, or increase radius to 50 km).
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {nearbyScanGroups.map((grp) => (
                        <div key={grp.category} className="p-2.5 rounded-lg bg-black/50 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-white">
                            <span>{grp.icon} {grp.label}</span>
                            <span className="text-emerald-300">{grp.count} found</span>
                          </div>
                          <div className="space-y-1">
                            {grp.items.slice(0, 4).map((it, idx) => (
                              <div key={`${it.name}-${idx}`} className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
                                <span className="truncate">
                                  <strong>{it.name}</strong> <span className="text-slate-500">({it.distKm} km)</span>
                                </span>
                                {onJumpTo && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onJumpTo(it.lat, it.lng, 14);
                                      onClose();
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-600/60 text-cyan-200 shrink-0 cursor-pointer"
                                  >
                                    Jump
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {filteredHistory.length === 0 ? (
                <div className="p-10 rounded-xl border border-slate-800 bg-black/40 text-center space-y-2">
                  <Bell size={28} className="mx-auto text-slate-600" />
                  <p className="text-sm font-bold text-slate-300">No Matching Alerts Recorded</p>
                  <p className="text-xs text-slate-500">
                    Click <strong>TEST ALL</strong> above to verify your configured notification channels or arm rules under <strong>Rules, Sun &amp; Reminders</strong>.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl border transition-all ${
                        item.acknowledged
                          ? 'bg-slate-950/50 border-slate-800/80 opacity-80'
                          : 'bg-slate-900/80 border-cyan-700/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 flex-1 min-w-[220px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${sevBadgeClass(item.severity)}`}>
                              {item.severity}
                            </span>
                            <span className="text-[10px] text-slate-400 uppercase">{item.category.replace(/_/g, ' ')}</span>
                            {item.distanceMeters > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-200 text-[10px]">
                                {item.distanceMeters >= 1000
                                  ? `${(item.distanceMeters / 1000).toFixed(1)} km`
                                  : `${Math.round(item.distanceMeters)} m`}
                              </span>
                            )}
                            {(item.reminderCount || 0) > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-950/70 border border-amber-500/50 text-amber-300 text-[10px] font-bold">
                                REMINDER #{item.reminderCount}
                              </span>
                            )}
                            {item.snoozedUntil && item.snoozedUntil > Date.now() && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-950/70 border border-indigo-500/50 text-indigo-300 text-[10px] font-bold">
                                SNOOZED
                              </span>
                            )}
                            <span className="text-[10px] text-slate-500">
                              {new Date(item.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-white whitespace-normal break-words">{item.title}</h4>
                          <p className="text-xs text-slate-300 whitespace-normal break-words">{item.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {(() => {
                            const isSolar =
                              item.category === 'optimal_sun_window' ||
                              item.category === 'circadian_sunrise_sunset' ||
                              item.category === 'uv_burn_risk';
                            const isWx = item.category === 'severe_weather' || item.category === 'weather_update';
                            const canInspect = Boolean((item.targetCoords || isSolar || isWx) && (onInspectAlert || onJumpTo));
                            if (!canInspect) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  if (onInspectAlert) {
                                    onInspectAlert(item);
                                  } else if (item.targetCoords && onJumpTo) {
                                    onJumpTo(item.targetCoords.lat, item.targetCoords.lng, 14);
                                  }
                                  handleCloseModal();
                                }}
                                className={`px-2 py-1 rounded border flex items-center gap-1 cursor-pointer ${
                                  isSolar
                                    ? 'bg-amber-950/80 hover:bg-amber-900 text-amber-200 border-amber-500/60'
                                    : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                                }`}
                                title={isSolar ? 'Open Solar & Vitamin D Photobiology HUD' : isWx ? 'Open Weather HUD & Location' : 'Center map and inspect alert'}
                              >
                                {isSolar ? <Sun size={12} /> : <Eye size={12} />}
                                <span>{isSolar ? 'SOLAR HUD' : isWx ? 'WEATHER' : 'VIEW MAP'}</span>
                              </button>
                            );
                          })()}
                          {onAskMaya && (
                            <button
                              type="button"
                              onClick={() => {
                                onAskMaya(item);
                                handleCloseModal();
                              }}
                              className="px-2 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/50 flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles size={12} />
                              <span>ASK MAYA</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={retryingAlertId === item.id}
                            onClick={() => handleRetryAlert(item.id)}
                            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Re-dispatch alert across enabled channels"
                          >
                            <RefreshCw size={11} className={retryingAlertId === item.id ? 'animate-spin' : ''} />
                            <span>RETRY</span>
                          </button>
                          {!item.acknowledged && (
                            <>
                              {item.category === 'optimal_sun_window' && (
                                <button
                                  type="button"
                                  onClick={() => alertDispatchEngine.markSunExposureCompleteToday()}
                                  className="px-2 py-1 rounded bg-amber-950 hover:bg-amber-900 text-amber-200 border border-amber-500/70 font-bold cursor-pointer"
                                >
                                  ✓ GOT SUN
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => alertDispatchEngine.snoozeAlert(item.id, 15)}
                                className="px-2 py-1 rounded bg-indigo-950 hover:bg-indigo-900 text-indigo-200 border border-indigo-600/60 cursor-pointer"
                              >
                                SNOOZE 15m
                              </button>
                              <button
                                type="button"
                                onClick={() => alertDispatchEngine.acknowledgeAlert(item.id)}
                                className="px-2 py-1 rounded bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-600/60 cursor-pointer"
                              >
                                ACK
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {item.receipts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2 border-t border-slate-800/80">
                          {item.receipts.map((r, idx) => (
                            <span
                              key={`${r.channel}-${idx}`}
                              title={r.message || r.status}
                              className={`px-2 py-0.5 rounded border text-[10px] ${receiptBadgeClass(r.status)}`}
                            >
                              {r.channel}: {r.status}
                              {r.provider ? ` (${r.provider})` : ''}
                              {r.status !== 'delivered' && r.message ? ` — ${r.message}` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'channels' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Instant Mobile Push & Textbelt Quick-Start Bar */}
              <div className="md:col-span-2 p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/50 via-slate-950 to-indigo-950/50 border border-cyan-500/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-cyan-300">1. ntfy.sh Instant Phone Push</div>
                    <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                      Free iOS/Android push in 10s, zero API keys, works even directly from browser.
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold ${prefs.channels.ntfy.enabled && prefs.channels.ntfy.topicUrl ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {prefs.channels.ntfy.enabled && prefs.channels.ntfy.topicUrl ? '✓ ARMED' : 'READY TO GENERATE'}
                    </span>
                    <button
                      type="button"
                      onClick={handleGenerateNtfyTopic}
                      className="px-2 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-black text-[10px] font-bold cursor-pointer"
                    >
                      {prefs.channels.ntfy.topicUrl ? 'New Topic' : 'Generate & Arm'}
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-rose-300">2. Textbelt SMS (No Twilio)</div>
                    <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                      Real carrier SMS with per-text credits or free 1/day test key (<code className="text-rose-200">textbelt</code>).
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold ${smsProviderBadge.cls.includes('emerald') ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {prefs.channels.sms.recipients.length} #s • {smsProviderBadge.label}
                    </span>
                    {!prefs.channels.sms.textbeltApiKey && !serverStatus?.providers?.sms && (
                      <button
                        type="button"
                        onClick={() =>
                          alertDispatchEngine.updateChannel('sms', {
                            provider: 'textbelt',
                            textbeltApiKey: 'textbelt',
                            enabled: true,
                          })
                        }
                        className="px-2 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Use Free Test Key
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-indigo-300">3. Mobile / Desktop PWA Push</div>
                    <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                      Native OS notifications + offline Service Worker (iOS: Add to Home Screen).
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold ${browserPerm === 'granted' ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {browserPerm === 'granted' ? (swReady ? '✓ GRANTED + SW' : '✓ GRANTED') : browserPerm.toUpperCase()}
                    </span>
                    <button
                      type="button"
                      onClick={handleEnableBrowserPush}
                      className="px-2 py-1 rounded bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-bold cursor-pointer"
                    >
                      {browserPerm === 'granted' ? 'Re-Verify' : 'Enable Push'}
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-emerald-300">4. 24/7 Cloud Watch</div>
                    <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                      Monitors Sun Window, Quakes, NWS, Wildfires &amp; Wind every 5m even when tab is closed.
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold ${syncState.backgroundMonitoringEnabled ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {syncState.backgroundMonitoringEnabled ? '✓ 24/7 ARMED' : 'LOCAL ONLY'}
                    </span>
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={handleToggleBackgroundWatch}
                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer disabled:opacity-50 ${
                        syncState.backgroundMonitoringEnabled
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                          : 'bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/60'
                      }`}
                    >
                      {syncState.backgroundMonitoringEnabled ? 'Armed ✓' : 'Arm 24/7'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Email Tactical Dossiers — Verified Chip Manager */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Mail size={15} className="text-amber-400" />
                    <span>Email Tactical Dossiers</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                      {prefs.channels.email.recipients.length} saved
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] border ${emailProviderBadge.cls}`}>
                      {emailProviderBadge.label}
                    </span>
                    <button
                      type="button"
                      disabled={testingChannel === 'email'}
                      onClick={() => handleTestSingleChannel('email')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'email' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateChannel('email', { enabled: !prefs.channels.email.enabled })}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.email.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.email.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>

                {prefs.channels.email.recipients.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {prefs.channels.email.recipients.map((addr) => (
                      <span
                        key={addr}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-100 text-[11px]"
                      >
                        <span>{addr}</span>
                        <button
                          type="button"
                          onClick={() => removeEmailRecipient(addr)}
                          className="text-amber-300 hover:text-white cursor-pointer"
                          title={`Remove ${addr}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-1.5">
                  <input
                    type="email"
                    value={emailDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.includes(',') || val.includes(';')) {
                        commitEmailDraft(val.replace(/;/g, ','), true);
                      } else {
                        setEmailDraft(val);
                        if (emailFeedback?.kind === 'error') setEmailFeedback(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitEmailDraft();
                      }
                    }}
                    onBlur={() => {
                      if (emailDraft.trim()) commitEmailDraft(emailDraft, true);
                    }}
                    placeholder="you@example.com — Enter or Add"
                    className="flex-1 p-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => commitEmailDraft()}
                    className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                </div>

                {emailFeedback && (
                  <div className={`text-[10px] font-bold ${emailFeedback.kind === 'saved' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {emailFeedback.msg}
                  </div>
                )}
                {renderChannelReceiptNote('email')}

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Minimum Severity:</span>
                  <select
                    value={prefs.channels.email.minSeverity}
                    onChange={(e) => alertDispatchEngine.updateChannel('email', { minSeverity: e.target.value as AlertSeverity })}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>

              {/* SMS / Text Alerts — Verified E.164 Chip Manager */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <MessageSquare size={15} className="text-rose-400" />
                    <span>SMS / Text Alerts</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                      {prefs.channels.sms.recipients.length} saved
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] border ${smsProviderBadge.cls}`}>
                      {smsProviderBadge.label}
                    </span>
                    <button
                      type="button"
                      disabled={testingChannel === 'sms'}
                      onClick={() => handleTestSingleChannel('sms')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'sms' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateChannel('sms', { enabled: !prefs.channels.sms.enabled })}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.sms.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.sms.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>

                {prefs.channels.sms.recipients.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {prefs.channels.sms.recipients.map((phone) => (
                      <span
                        key={phone}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-950/60 border border-rose-500/40 text-rose-100 text-[11px]"
                      >
                        <span>{phone}</span>
                        <button
                          type="button"
                          onClick={() => removeSmsRecipient(phone)}
                          className="text-rose-300 hover:text-white cursor-pointer"
                          title={`Remove ${phone}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-1.5">
                  <input
                    type="tel"
                    value={smsDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.includes(',') || val.includes(';')) {
                        commitSmsDraft(val.replace(/;/g, ','), true);
                      } else {
                        setSmsDraft(val);
                        if (smsFeedback?.kind === 'error') setSmsFeedback(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitSmsDraft();
                      }
                    }}
                    onBlur={() => {
                      if (smsDraft.trim()) commitSmsDraft(smsDraft, true);
                    }}
                    placeholder="5551234567 or +15551234567"
                    className="flex-1 p-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-rose-400"
                  />
                  <button
                    type="button"
                    onClick={() => commitSmsDraft()}
                    className="px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                </div>

                {smsFeedback && (
                  <div className={`text-[10px] font-bold ${smsFeedback.kind === 'saved' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {smsFeedback.msg}
                  </div>
                )}

                {/* Textbelt (No-Twilio) vs Twilio Provider Configuration */}
                <div className="pt-2 border-t border-slate-800/90 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                    <span className="text-slate-400 font-bold uppercase">SMS Gateway:</span>
                    <div className="flex gap-1">
                      {(
                        [
                          { id: 'textbelt', label: 'Textbelt (No Twilio)' },
                          { id: 'auto', label: 'Auto' },
                          { id: 'twilio', label: 'Twilio' },
                        ] as const
                      ).map((opt) => {
                        const active = (prefs.channels.sms.provider || 'textbelt') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => alertDispatchEngine.updateChannel('sms', { provider: opt.id })}
                            className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                              active
                                ? 'bg-rose-950 border-rose-400 text-rose-200'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(prefs.channels.sms.provider || 'textbelt') !== 'twilio' && (
                    <div className="space-y-1.5">
                      <div className="flex gap-1.5">
                        <input
                          type="password"
                          value={prefs.channels.sms.textbeltApiKey || ''}
                          onChange={(e) => alertDispatchEngine.updateChannel('sms', { textbeltApiKey: e.target.value })}
                          placeholder="Textbelt API key (or click Free Test Key)"
                          className="flex-1 p-1.5 rounded bg-slate-900 border border-slate-700 text-white text-[11px] focus:outline-none focus:border-rose-400"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            alertDispatchEngine.updateChannel('sms', {
                              provider: 'textbelt',
                              textbeltApiKey: 'textbelt',
                              enabled: true,
                            })
                          }
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[10px] font-bold cursor-pointer shrink-0"
                          title="Uses Textbelt's public key (1 free test SMS per day)"
                        >
                          Free Key
                        </button>
                        <button
                          type="button"
                          onClick={handleCheckTextbeltQuota}
                          disabled={textbeltQuotaInfo?.checking}
                          className="px-2 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-600/60 text-cyan-200 text-[10px] font-bold cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          {textbeltQuotaInfo?.checking ? '...' : 'Credits'}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                        <a
                          href="https://textbelt.com/create-key"
                          target="_blank"
                          rel="noreferrer"
                          className="text-cyan-400 hover:text-cyan-300 underline"
                        >
                          Get prepaid Textbelt key →
                        </a>
                        {textbeltQuotaInfo && !textbeltQuotaInfo.checking && (
                          <span className={textbeltQuotaInfo.ok ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
                            {textbeltQuotaInfo.ok
                              ? `Credits remaining: ${textbeltQuotaInfo.quotaRemaining ?? 'Unknown'}`
                              : textbeltQuotaInfo.error || 'Quota unavailable'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {renderChannelReceiptNote('sms')}

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Minimum Severity:</span>
                  <select
                    value={prefs.channels.sms.minSeverity}
                    onChange={(e) => alertDispatchEngine.updateChannel('sms', { minSeverity: e.target.value as AlertSeverity })}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>

              {/* In-App Tactical Banner & Audio */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Bell size={15} className="text-cyan-400" />
                    <span>In-App Banner &amp; Tactical Audio</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={testingChannel === 'in_app'}
                      onClick={() => handleTestSingleChannel('in_app')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'in_app' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateChannel('in_app', { enabled: !prefs.channels.in_app.enabled })}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.in_app.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.in_app.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Audible Alert Chimes:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !sentinelMuted;
                      tacticalSentinel.setMuted(next);
                      setSentinelMuted(next);
                    }}
                    className={`px-2.5 py-1 rounded border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                      sentinelMuted
                        ? 'bg-red-950/70 border-red-500/60 text-red-200'
                        : 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                    }`}
                  >
                    {sentinelMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
                    <span>{sentinelMuted ? 'CHIMES MUTED' : 'CHIMES ACTIVE'}</span>
                  </button>
                </div>
                {renderChannelReceiptNote('in_app')}
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Minimum Severity:</span>
                  <select
                    value={prefs.channels.in_app.minSeverity}
                    onChange={(e) => alertDispatchEngine.updateChannel('in_app', { minSeverity: e.target.value as AlertSeverity })}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>

              {/* Browser / Desktop / PWA Push */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Globe size={15} className="text-cyan-400" />
                    <span>Browser &amp; Desktop OS Push</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={testingChannel === 'browser'}
                      onClick={() => handleTestSingleChannel('browser')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'browser' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateChannel('browser', { enabled: !prefs.channels.browser.enabled })}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.browser.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.browser.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span>
                      Permission: <strong className="text-white uppercase">{browserPerm}</strong>
                    </span>
                    <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${swReady ? 'bg-emerald-950/70 border-emerald-600/60 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
                      {swReady ? 'SW READY' : 'SW PENDING'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleEnableBrowserPush}
                    className="px-2.5 py-1 rounded bg-cyan-900/70 hover:bg-cyan-800 text-cyan-100 border border-cyan-500/60 text-[11px] font-bold cursor-pointer"
                  >
                    {browserPerm === 'granted' ? 'Permission Granted' : 'Enable Desktop / PWA Push'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Works on Desktop Chrome/Edge/macOS Safari and Android PWA. On iPhone/iPad: tap Share → Add to Home Screen first.
                </p>
                {renderChannelReceiptNote('browser')}
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Minimum Severity:</span>
                  <select
                    value={prefs.channels.browser.minSeverity}
                    onChange={(e) => alertDispatchEngine.updateChannel('browser', { minSeverity: e.target.value as AlertSeverity })}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>

              {/* Maya Neural Voice + Native Mobile */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Volume2 size={15} className="text-indigo-400" />
                    <span>Maya Neural Voice Alerts</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={testingChannel === 'maya_voice'}
                      onClick={() => handleTestSingleChannel('maya_voice')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'maya_voice' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateChannel('maya_voice', { enabled: !prefs.channels.maya_voice.enabled })}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.maya_voice.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.maya_voice.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Speak Alerts At Severity ≥</span>
                  <select
                    value={prefs.channels.maya_voice.minSeverity}
                    onChange={(e) => alertDispatchEngine.updateChannel('maya_voice', { minSeverity: e.target.value as AlertSeverity })}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
                {renderChannelReceiptNote('maya_voice')}

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-300 font-bold">
                      <Smartphone size={14} className="text-cyan-400" />
                      <span>Native iOS/Android Push</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={testingChannel === 'mobile_native'}
                        onClick={() => handleTestSingleChannel('mobile_native')}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                      >
                        {testingChannel === 'mobile_native' ? '...' : 'Test'}
                      </button>
                      <button
                        type="button"
                        onClick={() => alertDispatchEngine.updateChannel('mobile_native', { enabled: !prefs.channels.mobile_native.enabled })}
                        className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          prefs.channels.mobile_native.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        {prefs.channels.mobile_native.enabled ? 'ENABLED' : 'OFF'}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Minimum Severity:</span>
                    <select
                      value={prefs.channels.mobile_native.minSeverity}
                      onChange={(e) => alertDispatchEngine.updateChannel('mobile_native', { minSeverity: e.target.value as AlertSeverity })}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                    </select>
                  </div>
                  {renderChannelReceiptNote('mobile_native')}
                </div>
              </div>

              {/* Native Lock-Screen Web Push (PWA + VAPID) */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-cyan-500/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell size={14} className="text-cyan-400" />
                    <span className="font-bold text-white">Native Lock-Screen Web Push (PWA)</span>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                      prefs.channels.web_push?.enabled && (prefs.channels.web_push?.subscriptions?.length || 0) > 0
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                        : serverStatus?.providers?.webPush
                          ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50'
                          : 'bg-amber-950 text-amber-300 border-amber-500/50'
                    }`}>
                      {prefs.channels.web_push?.enabled && (prefs.channels.web_push?.subscriptions?.length || 0) > 0
                        ? `ARMED (${prefs.channels.web_push.subscriptions.length})`
                        : serverStatus?.providers?.webPush
                          ? 'READY'
                          : 'NEEDS SERVER VAPID KEYS'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={testingChannel === 'web_push'}
                      onClick={() => handleTestSingleChannel('web_push')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'web_push' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updateChannel('web_push', {
                          enabled: !prefs.channels.web_push?.enabled,
                        })
                      }
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.web_push?.enabled
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                          : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.web_push?.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Zero-credit, end-to-end encrypted (`aes128gcm` + VAPID) push notifications delivered directly to your phone or desktop lock screen even when SPHINX is closed.
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={webPushBusy}
                    onClick={handleToggleNativeWebPush}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                      prefs.channels.web_push?.enabled && (prefs.channels.web_push?.subscriptions?.length || 0) > 0
                        ? 'bg-red-950/60 hover:bg-red-950 text-red-200 border-red-700/60'
                        : 'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-400/60'
                    }`}
                  >
                    {webPushBusy
                      ? 'Working...'
                      : prefs.channels.web_push?.enabled && (prefs.channels.web_push?.subscriptions?.length || 0) > 0
                        ? 'Disable This Device'
                        : 'Enable Lock-Screen Push'}
                  </button>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-slate-400">Min Severity:</span>
                    <select
                      value={prefs.channels.web_push?.minSeverity || 'medium'}
                      onChange={(e) =>
                        alertDispatchEngine.updateChannel('web_push', {
                          minSeverity: e.target.value as AlertSeverity,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {SEVERITIES.map((s) => (
                        <option key={s} value={s}>
                          {s.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {webPushNotice && (
                  <div
                    className={`text-[11px] px-2.5 py-1.5 rounded border ${
                      webPushNotice.kind === 'ok'
                        ? 'bg-emerald-950/50 border-emerald-700/50 text-emerald-200'
                        : 'bg-amber-950/50 border-amber-700/50 text-amber-200'
                    }`}
                  >
                    {webPushNotice.msg}
                  </div>
                )}
                {renderChannelReceiptNote('web_push')}
              </div>

              {/* Instant Mobile/Desktop via ntfy */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">Instant Mobile/Desktop Push (ntfy.sh)</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={testingChannel === 'ntfy'}
                      onClick={() => handleTestSingleChannel('ntfy')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'ntfy' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateChannel('ntfy', { enabled: !prefs.channels.ntfy.enabled })}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.ntfy.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.ntfy.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={prefs.channels.ntfy.topicUrl}
                    onChange={(e) => alertDispatchEngine.updateChannel('ntfy', { topicUrl: e.target.value })}
                    placeholder="https://ntfy.sh/your-private-topic"
                    className="flex-1 p-2 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateNtfyTopic}
                    className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/60 text-[11px] font-bold cursor-pointer"
                  >
                    Generate
                  </button>
                </div>
                {prefs.channels.ntfy.topicUrl.trim() && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={handleCopyNtfyTopic}
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedNtfyTopic ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                      <span>{copiedNtfyTopic ? 'Topic Copied' : 'Copy Topic Name'}</span>
                    </button>
                    {(() => {
                      try {
                        const u = new URL(prefs.channels.ntfy.topicUrl.trim());
                        const deepUrl = `ntfy://${u.host}${u.pathname}`;
                        return (
                          <>
                            <a
                              href={deepUrl}
                              className="px-2 py-0.5 rounded bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-600/50 text-cyan-200 font-bold"
                            >
                              Open in ntfy App ↗
                            </a>
                            <a
                              href={u.toString()}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300"
                            >
                              Open Web Feed ↗
                            </a>
                          </>
                        );
                      } catch {
                        return null;
                      }
                    })()}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    value={prefs.channels.ntfy.authToken || ''}
                    onChange={(e) => alertDispatchEngine.updateChannel('ntfy', { authToken: e.target.value })}
                    placeholder="Optional Bearer Token"
                    className="p-1.5 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
                  />
                  <select
                    value={prefs.channels.ntfy.priorityOverride || 'auto'}
                    onChange={(e) =>
                      alertDispatchEngine.updateChannel('ntfy', { priorityOverride: e.target.value as 'auto' | '5' | '4' | '3' })
                    }
                    className="p-1.5 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
                  >
                    <option value="auto">Priority: Auto</option>
                    <option value="5">Priority: Urgent (5)</option>
                    <option value="4">Priority: High (4)</option>
                    <option value="3">Priority: Default (3)</option>
                  </select>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Install the free <strong>ntfy</strong> iOS/Android app, subscribe to your topic, and alerts arrive immediately even without a backend relay.
                </p>
                {renderChannelReceiptNote('ntfy')}
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Minimum Severity:</span>
                  <select
                    value={prefs.channels.ntfy.minSeverity}
                    onChange={(e) => alertDispatchEngine.updateChannel('ntfy', { minSeverity: e.target.value as AlertSeverity })}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>

              {/* Discord & Slack */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white">Discord Webhook</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={testingChannel === 'discord'}
                        onClick={() => handleTestSingleChannel('discord')}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                      >
                        {testingChannel === 'discord' ? '...' : 'Test'}
                      </button>
                      <button
                        type="button"
                        onClick={() => alertDispatchEngine.updateChannel('discord', { enabled: !prefs.channels.discord.enabled })}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          prefs.channels.discord.enabled ? 'bg-indigo-950 text-indigo-300 border-indigo-400' : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        Discord: {prefs.channels.discord.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                  <input
                    type="url"
                    value={prefs.channels.discord.webhookUrl}
                    onChange={(e) => alertDispatchEngine.updateChannel('discord', { webhookUrl: e.target.value })}
                    placeholder="https://discord.com/api/webhooks/..."
                    className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Discord Min Severity:</span>
                    <select
                      value={prefs.channels.discord.minSeverity}
                      onChange={(e) => alertDispatchEngine.updateChannel('discord', { minSeverity: e.target.value as AlertSeverity })}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                    </select>
                  </div>
                  {renderChannelReceiptNote('discord')}
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white">Slack Webhook</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={testingChannel === 'slack'}
                        onClick={() => handleTestSingleChannel('slack')}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                      >
                        {testingChannel === 'slack' ? '...' : 'Test'}
                      </button>
                      <button
                        type="button"
                        onClick={() => alertDispatchEngine.updateChannel('slack', { enabled: !prefs.channels.slack.enabled })}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          prefs.channels.slack.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-400' : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        Slack: {prefs.channels.slack.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                  <input
                    type="url"
                    value={prefs.channels.slack.webhookUrl}
                    onChange={(e) => alertDispatchEngine.updateChannel('slack', { webhookUrl: e.target.value })}
                    placeholder="https://hooks.slack.com/services/..."
                    className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Slack Min Severity:</span>
                    <select
                      value={prefs.channels.slack.minSeverity}
                      onChange={(e) => alertDispatchEngine.updateChannel('slack', { minSeverity: e.target.value as AlertSeverity })}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                    </select>
                  </div>
                  {renderChannelReceiptNote('slack')}
                </div>
              </div>

              {/* Telegram & Pushover */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white">Telegram Bot</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={testingChannel === 'telegram'}
                        onClick={() => handleTestSingleChannel('telegram')}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                      >
                        {testingChannel === 'telegram' ? '...' : 'Test'}
                      </button>
                      <button
                        type="button"
                        onClick={() => alertDispatchEngine.updateChannel('telegram', { enabled: !prefs.channels.telegram.enabled })}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          prefs.channels.telegram.enabled ? 'bg-sky-950 text-sky-300 border-sky-400' : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        Telegram: {prefs.channels.telegram.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={prefs.channels.telegram.chatId}
                      onChange={(e) => alertDispatchEngine.updateChannel('telegram', { chatId: e.target.value })}
                      placeholder="Telegram Chat ID"
                      className="p-2 rounded bg-slate-900 border border-slate-700 text-white"
                    />
                    <input
                      type="password"
                      value={prefs.channels.telegram.botToken}
                      onChange={(e) => alertDispatchEngine.updateChannel('telegram', { botToken: e.target.value })}
                      placeholder="Bot Token (or server env)"
                      className="p-2 rounded bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <button
                      type="button"
                      disabled={telegramDetectInfo?.detecting}
                      onClick={handleDetectTelegramChat}
                      className="px-2.5 py-1 rounded bg-sky-950 hover:bg-sky-900 border border-sky-500/60 text-sky-200 font-bold cursor-pointer disabled:opacity-50"
                    >
                      {telegramDetectInfo?.detecting ? 'Detecting...' : 'Auto-Detect Chat ID'}
                    </button>
                    <span className={telegramDetectInfo?.ok ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                      {telegramDetectInfo?.msg || 'Message /start to your bot first'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Telegram Min Severity:</span>
                    <select
                      value={prefs.channels.telegram.minSeverity}
                      onChange={(e) => alertDispatchEngine.updateChannel('telegram', { minSeverity: e.target.value as AlertSeverity })}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                    </select>
                  </div>
                  {renderChannelReceiptNote('telegram')}
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white">Pushover</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={testingChannel === 'pushover'}
                        onClick={() => handleTestSingleChannel('pushover')}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                      >
                        {testingChannel === 'pushover' ? '...' : 'Test'}
                      </button>
                      <button
                        type="button"
                        onClick={() => alertDispatchEngine.updateChannel('pushover', { enabled: !prefs.channels.pushover.enabled })}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          prefs.channels.pushover.enabled ? 'bg-cyan-950 text-cyan-300 border-cyan-400' : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        Pushover: {prefs.channels.pushover.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={prefs.channels.pushover.userKey}
                      onChange={(e) => alertDispatchEngine.updateChannel('pushover', { userKey: e.target.value })}
                      placeholder="Pushover User Key"
                      className="p-2 rounded bg-slate-900 border border-slate-700 text-white"
                    />
                    <input
                      type="password"
                      value={prefs.channels.pushover.appToken}
                      onChange={(e) => alertDispatchEngine.updateChannel('pushover', { appToken: e.target.value })}
                      placeholder="Pushover App Token"
                      className="p-2 rounded bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(prefs.channels.pushover.emergencyBypassDnd ?? true)}
                        onChange={(e) =>
                          alertDispatchEngine.updateChannel('pushover', { emergencyBypassDnd: e.target.checked })
                        }
                      />
                      <span>Critical alerts bypass Silent/DND (Priority 2)</span>
                    </label>
                    <select
                      value={prefs.channels.pushover.sound || 'siren'}
                      onChange={(e) => alertDispatchEngine.updateChannel('pushover', { sound: e.target.value })}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-white text-[10px]"
                    >
                      <option value="siren">Sound: Siren</option>
                      <option value="alien">Sound: Alien</option>
                      <option value="cosmic">Sound: Cosmic</option>
                      <option value="pushover">Sound: Pushover</option>
                      <option value="default">Sound: Default</option>
                      <option value="none">Sound: Silent</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Pushover Min Severity:</span>
                    <select
                      value={prefs.channels.pushover.minSeverity}
                      onChange={(e) => alertDispatchEngine.updateChannel('pushover', { minSeverity: e.target.value as AlertSeverity })}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                    </select>
                  </div>
                  {renderChannelReceiptNote('pushover')}
                </div>
              </div>

              {/* Custom Webhook */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">Custom Signed HTTPS Webhook</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={testingChannel === 'webhook'}
                      onClick={() => handleTestSingleChannel('webhook')}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/60 cursor-pointer disabled:opacity-50"
                    >
                      {testingChannel === 'webhook' ? '...' : 'Test'}
                    </button>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateChannel('webhook', { enabled: !prefs.channels.webhook.enabled })}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.channels.webhook.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prefs.channels.webhook.enabled ? 'ENABLED' : 'OFF'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="url"
                    value={prefs.channels.webhook.url}
                    onChange={(e) => alertDispatchEngine.updateChannel('webhook', { url: e.target.value })}
                    placeholder="https://your-siem.example.com/hooks/sphinx"
                    className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="password"
                    value={prefs.channels.webhook.secret}
                    onChange={(e) => alertDispatchEngine.updateChannel('webhook', { secret: e.target.value })}
                    placeholder="Optional HMAC-SHA256 Signing Secret"
                    className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                {renderChannelReceiptNote('webhook')}
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Minimum Severity:</span>
                  <select
                    value={prefs.channels.webhook.minSeverity}
                    onChange={(e) => alertDispatchEngine.updateChannel('webhook', { minSeverity: e.target.value as AlertSeverity })}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="space-y-4">
              {/* Optimal Sun Time & Vitamin D Exposure Recurring Reminders */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-950/40 via-slate-950 to-black border border-amber-500/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sun size={16} className="text-amber-400" />
                    <div>
                      <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                        Optimal Sun Exposure Window &amp; Recurring Reminders
                      </div>
                      <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-2">
                        <span>
                          Window ({resolvedAnchor.effectiveSource} {resolvedAnchor.lat.toFixed(2)}, {resolvedAnchor.lon.toFixed(2)}): <strong className="text-white">{sunWindow.windowRangeLabel}</strong> • Elev {sunWindow.currentElevationDeg}° • Peak {sunWindow.peakElevationDeg}° • Rec Dose: <strong className="text-amber-300">~{sunWindow.recommendedMinutes} min</strong>
                        </span>
                        {homeIsUnsetDefault && (
                          <>
                            {onOpenSetupGuide && (
                              <button
                                type="button"
                                onClick={() => onOpenSetupGuide('home')}
                                className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-bold cursor-pointer"
                              >
                                Enter Home Location
                              </button>
                            )}
                            {onSetHomeToCurrentView && !isDefaultUnsetHomeLocation(currentCenter) && (
                              <button
                                type="button"
                                onClick={onSetHomeToCurrentView}
                                className="px-2 py-0.5 rounded bg-amber-950/80 hover:bg-amber-900 border border-amber-500/60 text-amber-200 text-[10px] font-bold cursor-pointer"
                              >
                                Set Current Map as Home
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                      sunCompletedToday
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : sunWindow.status === 'open' || sunWindow.status === 'closing_soon'
                          ? 'bg-amber-500 text-black border-amber-300'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}>
                      {sunCompletedToday ? 'COMPLETED TODAY' : sunWindow.status.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => alertDispatchEngine.updateRule('optimal_sun_window', { enabled: !sunRule?.enabled })}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                        sunRule?.enabled ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {sunRule?.enabled ? 'ARMED' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        sunCompletedToday
                          ? alertDispatchEngine.clearSunExposureCompleteToday()
                          : alertDispatchEngine.markSunExposureCompleteToday()
                      }
                      className={`px-2.5 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                        sunCompletedToday
                          ? 'bg-slate-900 border-slate-600 text-slate-300 hover:text-white'
                          : 'bg-amber-500 hover:bg-amber-400 text-black border-amber-300'
                      }`}
                    >
                      {sunCompletedToday ? 'Reset Today' : '✓ Got My Sun Today'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 pt-2 border-t border-amber-900/40">
                  <div>
                    <div className="text-[10px] text-amber-200/80 uppercase mb-1">Fitzpatrick Skin Type</div>
                    <div className="flex gap-1">
                      {FITZPATRICK_PROFILES.map((fp) => (
                        <button
                          key={fp.type}
                          type="button"
                          onClick={() =>
                            alertDispatchEngine.updatePreferences({
                              solar: { ...prefs.solar, skinType: fp.type },
                            })
                          }
                          title={fp.name}
                          className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                            prefs.solar.skinType === fp.type
                              ? 'bg-amber-500 text-black border-amber-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-amber-700'
                          }`}
                        >
                          {fp.type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-amber-200/80 uppercase mb-1">Pre-Window Heads-Up</div>
                    <div className="flex gap-1">
                      {SUN_PRE_LEAD_PRESETS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            alertDispatchEngine.updatePreferences({
                              solar: { ...prefs.solar, preWindowLeadMinutes: m },
                            })
                          }
                          className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                            prefs.solar.preWindowLeadMinutes === m
                              ? 'bg-amber-950 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {m === 0 ? 'Off' : `${m}m`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-amber-200/80 uppercase mb-1">Closing Soon Warning</div>
                    <div className="flex gap-1">
                      {SUN_CLOSE_LEAD_PRESETS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            alertDispatchEngine.updatePreferences({
                              solar: { ...prefs.solar, closingWarningMinutes: m },
                            })
                          }
                          className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                            prefs.solar.closingWarningMinutes === m
                              ? 'bg-amber-950 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {m === 0 ? 'Off' : `${m}m`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-amber-200/80 uppercase mb-1">Recurring Sun Reminders</div>
                    <div className="flex gap-1">
                      {SUN_REMINDER_PRESETS.map((p) => {
                        const isActive =
                          p.value === 0
                            ? !sunRule?.reminder?.enabled
                            : Boolean(sunRule?.reminder?.enabled && sunRule?.reminder?.intervalMinutes === p.value);
                        return (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() =>
                              alertDispatchEngine.updateRuleReminder(
                                'optimal_sun_window',
                                p.value === 0
                                  ? { enabled: false }
                                  : { enabled: true, intervalMinutes: p.value }
                              )
                            }
                            className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              isActive
                                ? 'bg-amber-950 border-amber-400 text-amber-200'
                                : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Weather Updates & Maya Voice Briefings Control Card */}
              <div
                data-testid="weather-voice-briefings-card"
                className="p-4 rounded-xl bg-gradient-to-r from-sky-950/60 via-slate-950 to-cyan-950/40 border border-sky-500/45 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Volume2 size={15} className="text-sky-400" />
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                        Proactive Weather Updates &amp; Maya Voice Briefings
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          prefs.weatherBriefing?.enabled
                            ? 'bg-sky-950 text-sky-200 border-sky-500/60'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        {prefs.weatherBriefing?.enabled ? 'ACTIVE' : 'PAUSED'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Live Open-Meteo spoken &amp; push forecast briefings, rain/snow approaching alerts, and pressure/temperature shift detection.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={weatherBriefingBusy}
                    onClick={handleTriggerWeatherBriefingClick}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Volume2 size={13} />
                    <span>{weatherBriefingBusy ? 'Reading Forecast...' : 'Speak Weather Briefing Now'}</span>
                  </button>
                </div>

                {weatherBriefingMsg && (
                  <div className="p-2 rounded bg-black/50 border border-sky-500/40 text-sky-200 text-[11px]">
                    {weatherBriefingMsg}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="text-slate-400 uppercase font-bold">Schedule:</span>
                  {(
                    [
                      { id: 'off', label: 'Off (Events Only)' },
                      { id: 'daily_morning', label: 'Morning' },
                      { id: 'morning_evening', label: 'Morning + Eve' },
                      { id: 'every_3h', label: 'Every 3h' },
                      { id: 'every_6h', label: 'Every 6h' },
                    ] as Array<{ id: WeatherBriefingScheduleMode; label: string }>
                  ).map((opt) => {
                    const active = prefs.weatherBriefing?.scheduleMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          alertDispatchEngine.updatePreferences({
                            weatherBriefing: { ...prefs.weatherBriefing, scheduleMode: opt.id, enabled: true },
                          })
                        }
                        className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                          active
                            ? 'bg-sky-950 border-sky-400 text-sky-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}

                  {(prefs.weatherBriefing?.scheduleMode === 'daily_morning' ||
                    prefs.weatherBriefing?.scheduleMode === 'morning_evening') && (
                    <select
                      value={prefs.weatherBriefing?.morningHour ?? 8}
                      onChange={(e) =>
                        alertDispatchEngine.updatePreferences({
                          weatherBriefing: { ...prefs.weatherBriefing, morningHour: Number(e.target.value) },
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {Array.from({ length: 12 }, (_, idx) => idx + 5).map((h) => (
                        <option key={h} value={h}>AM: {String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  )}
                  {prefs.weatherBriefing?.scheduleMode === 'morning_evening' && (
                    <select
                      value={prefs.weatherBriefing?.eveningHour ?? 18}
                      onChange={(e) =>
                        alertDispatchEngine.updatePreferences({
                          weatherBriefing: { ...prefs.weatherBriefing, eveningHour: Number(e.target.value) },
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {Array.from({ length: 8 }, (_, idx) => idx + 15).map((h) => (
                        <option key={h} value={h}>PM: {String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.updatePreferences({
                        weatherBriefing: {
                          ...prefs.weatherBriefing,
                          voiceEnabled: !prefs.weatherBriefing?.voiceEnabled,
                        },
                      })
                    }
                    className={`px-2.5 py-1 rounded border font-bold cursor-pointer ${
                      prefs.weatherBriefing?.voiceEnabled !== false
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Maya Voice: {prefs.weatherBriefing?.voiceEnabled !== false ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.updatePreferences({
                        weatherBriefing: {
                          ...prefs.weatherBriefing,
                          notifyOnPrecipitation: !prefs.weatherBriefing?.notifyOnPrecipitation,
                        },
                      })
                    }
                    className={`px-2.5 py-1 rounded border font-bold cursor-pointer ${
                      prefs.weatherBriefing?.notifyOnPrecipitation !== false
                        ? 'bg-sky-950 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Rain/Snow Approaching: {prefs.weatherBriefing?.notifyOnPrecipitation !== false ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.updatePreferences({
                        weatherBriefing: {
                          ...prefs.weatherBriefing,
                          notifyOnConditionShift: !prefs.weatherBriefing?.notifyOnConditionShift,
                        },
                      })
                    }
                    className={`px-2.5 py-1 rounded border font-bold cursor-pointer ${
                      prefs.weatherBriefing?.notifyOnConditionShift !== false
                        ? 'bg-sky-950 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Temp/Pressure Shifts: {prefs.weatherBriefing?.notifyOnConditionShift !== false ? 'ON' : 'OFF'}
                  </button>
                  {(['F', 'C'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updatePreferences({
                          weatherBriefing: { ...prefs.weatherBriefing, tempUnit: u },
                        })
                      }
                      className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                        (prefs.weatherBriefing?.tempUnit || 'F') === u
                          ? 'bg-amber-950 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      °{u}
                    </button>
                  ))}
                </div>
              </div>

              {/* Universal Optional Recurring Reminders Control Bar */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-800/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Repeat size={15} className="text-cyan-400" />
                  <div>
                    <div className="text-[11px] font-bold text-cyan-300 uppercase">
                      Optional Recurring Reminders (All Alert Types)
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Re-notify unacknowledged active alerts automatically across armed channels until ACK or snoozed.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.updatePreferences({
                        reminders: { ...prefs.reminders, globalEnabled: !prefs.reminders.globalEnabled },
                      })
                    }
                    className={`px-2.5 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                      prefs.reminders.globalEnabled
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {prefs.reminders.globalEnabled ? 'REMINDERS ON' : 'REMINDERS OFF'}
                  </button>
                  <select
                    value={prefs.reminders.defaultIntervalMinutes}
                    onChange={(e) =>
                      alertDispatchEngine.updatePreferences({
                        reminders: { ...prefs.reminders, defaultIntervalMinutes: Number(e.target.value) },
                      })
                    }
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-white"
                  >
                    {REMINDER_INTERVAL_PRESETS.map((r) => (
                      <option key={r.value} value={r.value}>Every {r.label}</option>
                    ))}
                  </select>
                  <select
                    value={prefs.reminders.defaultMaxRepeats}
                    onChange={(e) =>
                      alertDispatchEngine.updatePreferences({
                        reminders: { ...prefs.reminders, defaultMaxRepeats: Number(e.target.value) },
                      })
                    }
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-white"
                  >
                    {REPEAT_PRESETS.map((r) => (
                      <option key={r.value} value={r.value}>Max {r.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.applyReminderSettingsToAll(
                        prefs.reminders.defaultIntervalMinutes,
                        true,
                        prefs.reminders.defaultMaxRepeats,
                        true
                      )
                    }
                    className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/70 text-cyan-200 text-[10px] font-bold cursor-pointer"
                  >
                    Apply to All Armed ({armedCount})
                  </button>
                </div>
              </div>

              {/* Global Thresholds & Quiet Hours */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-cyan-300 uppercase">Proximity Reference</div>
                  <div className="flex gap-2">
                    {(['home', 'viewport'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => alertDispatchEngine.updatePreferences({ referenceMode: m })}
                        className={`flex-1 py-1.5 rounded border font-bold uppercase cursor-pointer ${
                          prefs.referenceMode === m ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] font-bold text-cyan-300 uppercase pt-1">Alert Cooldown</div>
                  <div className="flex gap-1.5">
                    {COOLDOWN_PRESETS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => alertDispatchEngine.updatePreferences({ cooldownSeconds: c.value })}
                        className={`flex-1 py-1 rounded border font-bold cursor-pointer ${
                          prefs.cooldownSeconds === c.value ? 'bg-cyan-950 border-cyan-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-cyan-300 uppercase">Quiet Hours</span>
                    <button
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updatePreferences({
                          quietHours: { ...prefs.quietHours, enabled: !prefs.quietHours.enabled },
                        })
                      }
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        prefs.quietHours.enabled ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {prefs.quietHours.enabled ? 'ACTIVE' : 'OFF'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={prefs.quietHours.startHour}
                      onChange={(e) =>
                        alertDispatchEngine.updatePreferences({
                          quietHours: { ...prefs.quietHours, startHour: Number(e.target.value) },
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>Start: {String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                    <select
                      value={prefs.quietHours.endHour}
                      onChange={(e) =>
                        alertDispatchEngine.updatePreferences({
                          quietHours: { ...prefs.quietHours, endHour: Number(e.target.value) },
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                    >
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>End: {String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={prefs.quietHours.criticalOverridesQuietHours}
                      onChange={(e) =>
                        alertDispatchEngine.updatePreferences({
                          quietHours: { ...prefs.quietHours, criticalOverridesQuietHours: e.target.checked },
                        })
                      }
                    />
                    <span>Critical alerts bypass quiet hours</span>
                  </label>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] font-bold text-cyan-300 uppercase mb-1">EQ Min Mag</div>
                      <div className="flex gap-1">
                        {QUAKE_MAG_PRESETS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => alertDispatchEngine.updatePreferences({ earthquakeMinMagnitude: m })}
                            className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              prefs.earthquakeMinMagnitude === m ? 'bg-amber-950 border-amber-400 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-cyan-300 uppercase mb-1">Wind Gusts</div>
                      <div className="flex gap-1">
                        {WIND_KNOT_PRESETS.map((kt) => (
                          <button
                            key={kt}
                            type="button"
                            onClick={() => alertDispatchEngine.updatePreferences({ windGustAlertKnots: kt })}
                            className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              prefs.windGustAlertKnots === kt ? 'bg-cyan-950 border-cyan-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {kt}kt
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <div className="text-[10px] font-bold text-amber-300 uppercase mb-1">UV Burn ≥</div>
                      <div className="flex gap-1">
                        {UV_BURN_PRESETS.map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() =>
                              alertDispatchEngine.updatePreferences({
                                thresholds: { ...prefs.thresholds, uvBurnAlertIndex: u },
                              })
                            }
                            className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                              prefs.thresholds.uvBurnAlertIndex === u ? 'bg-amber-950 border-amber-400 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-cyan-300 uppercase mb-1">Plane Alt ≤</div>
                      <div className="flex gap-1">
                        {AIRCRAFT_ALT_PRESETS.map((a) => (
                          <button
                            key={a.value}
                            type="button"
                            onClick={() =>
                              alertDispatchEngine.updatePreferences({
                                thresholds: { ...prefs.thresholds, aircraftMaxAltitudeFt: a.value },
                              })
                            }
                            className={`flex-1 py-1 rounded border text-[9px] font-bold cursor-pointer ${
                              prefs.thresholds.aircraftMaxAltitudeFt === a.value ? 'bg-cyan-950 border-cyan-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {a.label.replace(' ft', '')}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="pt-1">
                    <div className="text-[10px] font-bold text-emerald-300 uppercase mb-1">Air Quality (US AQI) ≥</div>
                    <div className="flex gap-1">
                      {AQI_PRESETS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() =>
                            alertDispatchEngine.updatePreferences({
                              thresholds: { ...prefs.thresholds, aqiAlertThreshold: q },
                            })
                          }
                          className={`flex-1 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                            (prefs.thresholds.aqiAlertThreshold ?? 101) === q
                              ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar + Bulk Actions across All Tracked Data Points */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDomainFilter('all')}
                    className={`px-2.5 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                      domainFilter === 'all' ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    All ({allRuleKeys.length})
                  </button>
                  {ALERT_DOMAIN_META.map((d) => {
                    const count = allRuleKeys.filter((k) => prefs.rules[k]?.domain === d.id).length;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDomainFilter(d.id)}
                        className={`px-2.5 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                          domainFilter === d.id ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {d.icon} {d.label} ({count})
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => alertDispatchEngine.setDomainRulesEnabled(domainFilter, true)}
                    className="px-2 py-1 rounded bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-600/60 text-emerald-200 text-[10px] font-bold cursor-pointer"
                  >
                    Arm Domain
                  </button>
                  <button
                    type="button"
                    onClick={() => alertDispatchEngine.setDomainRulesEnabled(domainFilter, false)}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-bold cursor-pointer"
                  >
                    Pause Domain
                  </button>
                  <div className="relative w-full sm:w-56">
                    <Search size={13} className="absolute left-2.5 top-2 text-slate-500" />
                    <input
                      type="text"
                      value={ruleSearch}
                      onChange={(e) => setRuleSearch(e.target.value)}
                      placeholder="Filter rules: plane, drone, sun..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-[11px] text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              </div>

              {/* On-Demand Nearby Infrastructure & Terrain Note */}
              <div className="px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <span>
                  <strong className="text-emerald-300">Zero Static-POI Spam:</strong> Fixed landmarks (parks, trails, cell towers, hospitals, springs, cameras, airfields) are excluded from auto-alerts and available via on-demand scan.
                </span>
                {onRunNearbyScan && (
                  <button
                    type="button"
                    onClick={() => {
                      handleRunNearbyScanClick();
                      setActiveTab('feed');
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-500/60 text-emerald-200 font-bold shrink-0 cursor-pointer"
                  >
                    Scan Nearby Now →
                  </button>
                )}
              </div>

              {/* Tracked Data-Point Alert Rules Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredRuleKeys.map((cat) => {
                  const rule = prefs.rules[cat];
                  return (
                    <div
                      key={cat}
                      className={`p-3 rounded-xl border flex flex-col gap-2 transition-colors ${
                        rule.enabled ? 'bg-slate-950/95 border-slate-700' : 'bg-slate-950/50 border-slate-800/80 opacity-80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-start gap-2 font-bold text-white leading-snug">
                            <span className="shrink-0">{rule.icon}</span>
                            <span>{rule.label}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{rule.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => alertDispatchEngine.updateRule(cat, { enabled: !rule.enabled })}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer shrink-0 ${
                            rule.enabled ? 'bg-emerald-950 text-emerald-300 border-emerald-500' : 'bg-slate-900 text-slate-500 border-slate-700'
                          }`}
                        >
                          {rule.enabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <select
                          value={rule.minSeverity}
                          onChange={(e) => alertDispatchEngine.updateRule(cat, { minSeverity: e.target.value as AlertSeverity })}
                          className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-[10px]"
                        >
                          {SEVERITIES.map((s) => <option key={s} value={s}>Min: {s.toUpperCase()}</option>)}
                        </select>
                        <div className="flex items-center gap-1 flex-wrap">
                          {RADIUS_PRESETS.map((km) => (
                            <button
                              key={km}
                              type="button"
                              onClick={() => alertDispatchEngine.updateRule(cat, { radiusKm: km })}
                              className={`px-1.5 py-0.5 rounded border text-[10px] cursor-pointer ${
                                rule.radiusKm === km ? 'bg-cyan-950 border-cyan-400 text-cyan-200 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400'
                              }`}
                            >
                              {km}k
                            </button>
                          ))}
                        </div>
                      </div>
                      {/* Per-Rule Optional Recurring Reminder Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-[10px]">
                        <button
                          type="button"
                          onClick={() =>
                            alertDispatchEngine.updateRuleReminder(cat, { enabled: !rule.reminder?.enabled })
                          }
                          className={`px-2 py-0.5 rounded border font-bold flex items-center gap-1 cursor-pointer ${
                            rule.reminder?.enabled
                              ? 'bg-amber-950/70 border-amber-500/70 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          <Clock size={10} />
                          <span>Reminder: {rule.reminder?.enabled ? 'ON' : 'OFF'}</span>
                        </button>
                        {rule.reminder?.enabled && (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={rule.reminder.intervalMinutes}
                              onChange={(e) =>
                                alertDispatchEngine.updateRuleReminder(cat, { intervalMinutes: Number(e.target.value) })
                              }
                              className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white"
                            >
                              {REMINDER_INTERVAL_PRESETS.map((r) => (
                                <option key={r.value} value={r.value}>Every {r.label}</option>
                              ))}
                            </select>
                            <select
                              value={rule.reminder.maxRepeats}
                              onChange={(e) =>
                                alertDispatchEngine.updateRuleReminder(cat, { maxRepeats: Number(e.target.value) })
                              }
                              className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white"
                            >
                              {REPEAT_PRESETS.map((r) => (
                                <option key={r.value} value={r.value}>Max {r.label}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'server' && (
            <div className="space-y-4">
              {/* 24/7 Background Watch & Cross-Device Cloud Sync */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-950/40 via-slate-950 to-indigo-950/40 border border-cyan-500/40 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Radio size={15} className="text-cyan-400" />
                      <h3 className="font-bold text-white text-sm">24/7 Background Watch &amp; Cloud Profile Sync</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          syncState.backgroundMonitoringEnabled
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        {syncState.backgroundMonitoringEnabled ? '24/7 WATCH ARMED' : 'BROWSER-ONLY'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Evaluates your Home Sector every 5 minutes on the server — even when SPHINX is closed or your phone screen is locked — for <strong>Optimal Sun Window reminders</strong>, <strong>USGS Quakes</strong>, <strong>NWS Severe Weather</strong>, <strong>NASA Wildfires</strong>, and <strong>Low-Altitude Aircraft</strong>, pushing straight to <strong>ntfy.sh</strong>, <strong>Textbelt SMS</strong>, <strong>Email</strong>, <strong>Pushover</strong>, or <strong>Telegram</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={handleToggleBackgroundWatch}
                    className={`px-3.5 py-2 rounded-lg font-bold text-[11px] border cursor-pointer shrink-0 disabled:opacity-50 ${
                      syncState.backgroundMonitoringEnabled
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-black border-emerald-300'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-black border-cyan-300'
                    }`}
                  >
                    {syncState.backgroundMonitoringEnabled ? '24/7 Watch ON (Click to Pause)' : 'Arm 24/7 Background Watch'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                  <div className="p-2 rounded bg-black/50 border border-slate-800">
                    <div className="text-slate-400 uppercase flex items-center justify-between gap-1">
                      <span>Home Sector</span>
                      {homeIsUnsetDefault && onOpenSetupGuide && (
                        <button
                          type="button"
                          onClick={() => onOpenSetupGuide('home')}
                          className="text-amber-300 hover:text-amber-200 underline font-bold cursor-pointer text-[9px] normal-case"
                        >
                          Enter Home
                        </button>
                      )}
                    </div>
                    <div className={`font-bold mt-0.5 ${homeIsUnsetDefault ? 'text-amber-300' : 'text-white'}`}>
                      {homeIsUnsetDefault
                        ? 'Not Set Yet'
                        : `${effectiveMonitorLocation.lat.toFixed(3)}, ${effectiveMonitorLocation.lon.toFixed(3)}`}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-black/50 border border-slate-800">
                    <div className="text-slate-400 uppercase">Cloud Backend</div>
                    <div className="text-cyan-300 font-bold mt-0.5 uppercase">
                      {syncState.storageBackend || monitorStatus?.storageBackend || (monitorStatus?.ok ? 'sphinx-core' : 'Local Browser')}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-black/50 border border-slate-800">
                    <div className="text-slate-400 uppercase">Last Cloud Sync</div>
                    <div className="text-white font-bold mt-0.5">
                      {syncState.lastSyncedAt ? new Date(syncState.lastSyncedAt).toLocaleTimeString() : 'Never'}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-black/50 border border-slate-800">
                    <div className="text-slate-400 uppercase">Last 24/7 Sweep</div>
                    <div className="text-white font-bold mt-0.5">
                      {syncState.lastEvaluatedAt ? new Date(syncState.lastEvaluatedAt).toLocaleTimeString() : 'Pending'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={handleManualPushSync}
                    className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/60 flex items-center gap-1 cursor-pointer text-[11px] disabled:opacity-50"
                  >
                    <Cloud size={12} />
                    <span>{syncBusy ? 'Syncing...' : 'Push Sync Now'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={handleManualPullSync}
                    className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer text-[11px] disabled:opacity-50"
                  >
                    <Download size={12} />
                    <span>Pull Remote</span>
                  </button>
                  <button
                    type="button"
                    disabled={sweepBusy}
                    onClick={handleRunBackgroundSweepNow}
                    className="px-2.5 py-1 rounded bg-amber-950/70 hover:bg-amber-900 text-amber-200 border border-amber-500/60 flex items-center gap-1 cursor-pointer text-[11px] disabled:opacity-50"
                  >
                    <Play size={12} />
                    <span>{sweepBusy ? 'Evaluating...' : 'Run 24/7 Sweep Now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(alertDispatchEngine.getPairingCode());
                      setCopiedPairing(true);
                      setTimeout(() => setCopiedPairing(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer text-[11px]"
                    title="Copy pairing code to sync this profile onto your phone or another browser"
                  >
                    {copiedPairing ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedPairing ? 'Pairing Code Copied' : 'Copy Pairing Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPairingInput((v) => !v)}
                    className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer text-[11px]"
                  >
                    <Link2 size={12} />
                    <span>Link Another Device</span>
                  </button>
                  {syncState.lastSyncedAt && (
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await alertDispatchEngine.deleteCloudSyncProfile();
                        setCloudNotice(
                          r.ok
                            ? { kind: 'ok', msg: 'Removed cloud profile copy from server.' }
                            : { kind: 'err', msg: r.error || 'Failed to delete cloud profile.' }
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-red-950/60 hover:bg-red-900/70 text-red-200 border border-red-600/50 flex items-center gap-1 cursor-pointer text-[11px]"
                    >
                      <Trash2 size={12} />
                      <span>Delete Cloud Copy</span>
                    </button>
                  )}
                </div>

                {showPairingInput && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-cyan-900/40">
                    <input
                      type="text"
                      value={pairingDraft}
                      onChange={(e) => setPairingDraft(e.target.value)}
                      placeholder="Paste sphinx-sync:... code from your other device"
                      className="flex-1 min-w-[200px] p-2 rounded bg-black border border-slate-700 text-cyan-200 text-[11px] focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={handleApplyPairing}
                      className="px-3 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[11px] cursor-pointer disabled:opacity-50"
                    >
                      Link &amp; Pull
                    </button>
                  </div>
                )}

                {(cloudNotice || syncState.syncError) && (
                  <div
                    className={`text-[11px] font-bold ${
                      cloudNotice?.kind === 'ok' ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {cloudNotice ? cloudNotice.msg : syncState.syncError}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-white text-sm">Server Alert Relay Provider Status</h3>
                  {serverStatus && (
                    <p className="text-[10px] text-slate-400">
                      Endpoint: <code className="text-cyan-300">{serverStatus.endpoint}</code> •{' '}
                      <span className={serverStatus.reachable ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                        {serverStatus.reachable ? 'ONLINE' : `OFFLINE (${serverStatus.error || 'Unreachable'})`}
                      </span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => alertDispatchEngine.fetchServerStatusDetail().then(setServerStatus)}
                  className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-500 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={12} />
                  <span>Refresh Status</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Email Provider', status: emailProviderBadge.label, ok: Boolean(serverStatus?.providers?.email) },
                  { label: 'SMS Provider', status: smsProviderBadge.label, ok: Boolean(serverStatus?.providers?.sms) },
                  { label: 'Telegram Bot Env', status: serverStatus?.providers?.telegramServerBot ? 'READY' : 'TOKEN PER-USER', ok: Boolean(serverStatus?.providers?.telegramServerBot) },
                  { label: 'Discord / Slack / ntfy', status: serverStatus?.reachable ? 'READY' : 'RELAY OFFLINE', ok: Boolean(serverStatus?.reachable) },
                ].map((card) => (
                  <div key={card.label} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">{card.label}</div>
                    <div className={`text-xs font-bold mt-1 ${card.ok ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {card.status}
                    </div>
                  </div>
                ))}
              </div>

              {/* Config Backup & Restore */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white">Alert Preferences Backup &amp; Reset</div>
                    <p className="text-[10px] text-slate-400">
                      Save your email/SMS lists, webhook URLs, sun exposure settings, and 36 threat rules to JSON.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={handleExportConfig}
                      className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/60 flex items-center gap-1 cursor-pointer text-[11px]"
                    >
                      <Download size={12} />
                      <span>Backup Config (JSON)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowImportBox((v) => !v)}
                      className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer text-[11px]"
                    >
                      <Upload size={12} />
                      <span>Restore Config</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        alertDispatchEngine.resetPreferencesToDefaults();
                        setConfigNotice({ kind: 'ok', msg: 'Reset alert preferences to defaults.' });
                      }}
                      className="px-2.5 py-1 rounded bg-red-950/60 hover:bg-red-900/70 text-red-200 border border-red-600/50 flex items-center gap-1 cursor-pointer text-[11px]"
                    >
                      <RotateCcw size={12} />
                      <span>Reset Defaults</span>
                    </button>
                  </div>
                </div>
                {showImportBox && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <textarea
                      rows={4}
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      placeholder="Paste previously exported sphinx-alert-config JSON here..."
                      className="w-full p-2 rounded bg-black border border-slate-700 text-cyan-200 text-[11px] focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={handleImportConfig}
                      className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-[11px] cursor-pointer"
                    >
                      Apply Restored Config
                    </button>
                  </div>
                )}
                {configNotice && (
                  <div className={`text-[10px] font-bold ${configNotice.kind === 'ok' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {configNotice.msg}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Environment Variables Template (Netlify / sphinx-core/.env)</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(envSnippet);
                      setCopiedEnv(true);
                      setTimeout(() => setCopiedEnv(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/60 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedEnv ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedEnv ? 'Copied' : 'Copy Template'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-lg bg-black border border-slate-800 text-[11px] text-cyan-200 overflow-x-auto">
                  {envSnippet}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
