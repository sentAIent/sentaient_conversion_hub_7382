"use client";

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  MapPin,
  Navigation,
  Search,
  Sun,
  Bell,
  Mail,
  MessageSquare,
  Smartphone,
  Shield,
  Cloud,
  Compass,
  Sparkles,
  Check,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Volume2,
  Radio,
  Copy,
  Link2,
  Plus,
  AlertTriangle,
  Clock,
  Loader2,
  Globe,
  Send,
} from 'lucide-react';
import {
  UserSettings,
  LocationState,
  isHomeLocationConfigured,
  upsertHomeLocationPreset,
} from '../lib/useSettings';
import { GeocodingSearch, GeocodingResult } from './GeocodingSearch';
import {
  alertDispatchEngine,
  AlertCategory,
  AlertCloudSyncState,
  AlertPreferences,
  ChannelDeliveryReceipt,
  LIVE_AUTOMATIC_ALERT_CATEGORIES,
  isDefaultUnsetHomeLocation,
  parseEmailRecipients,
  parsePhoneRecipients,
} from '../lib/alerts/alertDispatchEngine';
import { FITZPATRICK_PROFILES, type FitzpatrickType } from '../lib/solar/sunExposureEngine';
import { MAYA_VOICE_OPTIONS, MayaVoiceId, mayaVoiceController } from '../lib/maya/mayaJarvisEngine';
import { resolveUserLocation } from '../lib/geo/resolveUserLocation';

export type SetupGuideStep = 'home' | 'solar' | 'contacts' | 'rules' | 'cloud' | 'playbook';

export interface SetupGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStep?: SetupGuideStep;
  promptReason?: string | null;
  settings: UserSettings;
  updateSettings: (updates: Partial<UserSettings>) => void;
  currentViewState: LocationState;
  onHomeSaved?: (loc: LocationState, label?: string) => void;
  onOpenAlertCenter?: (tab?: 'feed' | 'channels' | 'rules' | 'server') => void;
  onOpenSettings?: () => void;
  onOpenSolarHud?: () => void;
  onOpenMaya?: () => void;
}

const STEPS: Array<{ id: SetupGuideStep; num: string; title: string; short: string }> = [
  { id: 'home', num: '1', title: 'Home Location', short: '1. Home' },
  { id: 'solar', num: '2', title: 'Sun & Biometrics', short: '2. Solar' },
  { id: 'contacts', num: '3', title: 'Contacts & Push', short: '3. Contacts' },
  { id: 'rules', num: '4', title: 'Alerts & Quiet Hours', short: '4. Alerts' },
  { id: 'cloud', num: '5', title: '24/7 Watch & Maya', short: '5. 24/7 & AI' },
  { id: 'playbook', num: '6', title: 'Operator Playbook', short: '6. Playbook' },
];

const SUN_REMINDER_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '10m', value: 10 },
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '60m', value: 60 },
];

const BALANCED_PRESET_CATEGORIES: AlertCategory[] = [
  'optimal_sun_window',
  'uv_burn_risk',
  'weather_update',
  'severe_weather',
  'flood_dam_risk',
  'earthquake_seismic',
  'wildfire_vector',
  'natural_disaster',
  'lightning_strike',
  'crime_hotspot',
  'road_closure',
];

const SOLAR_WEATHER_PRESET_CATEGORIES: AlertCategory[] = [
  'optimal_sun_window',
  'circadian_sunrise_sunset',
  'uv_burn_risk',
  'space_weather',
  'weather_update',
  'severe_weather',
  'lightning_strike',
];

export const SetupGuideModal: React.FC<SetupGuideModalProps> = ({
  isOpen,
  onClose,
  initialStep = 'home',
  promptReason,
  settings,
  updateSettings,
  currentViewState,
  onHomeSaved,
  onOpenAlertCenter,
  onOpenSettings,
  onOpenSolarHud,
  onOpenMaya,
}) => {
  const [activeStep, setActiveStep] = useState<SetupGuideStep>(initialStep);
  const [prefs, setPrefs] = useState<AlertPreferences>(() => alertDispatchEngine.getPreferences());
  const [syncState, setSyncState] = useState<AlertCloudSyncState>(() => alertDispatchEngine.getCloudSyncState());
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    alertDispatchEngine.getBrowserNotificationPermission()
  );
  const [selectedVoice, setSelectedVoice] = useState<MayaVoiceId>(() => mayaVoiceController.getVoice());
  const [voiceProvider, setVoiceProvider] = useState<'neural' | 'browser'>(() => mayaVoiceController.getActiveProvider());
  const [browserVoiceName, setBrowserVoiceName] = useState<string | null>(() => mayaVoiceController.getLastBrowserVoiceName());
  const [voiceSpeaking, setVoiceSpeaking] = useState<boolean>(() => mayaVoiceController.isSpeaking());

  // Step 1: Home entry states
  const [gpsBusy, setGpsBusy] = useState(false);
  const [homeStatus, setHomeStatus] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [manualLabel, setManualLabel] = useState(() => settings.home_location_name || '');
  const [manualLat, setManualLat] = useState('');
  const [manualLon, setManualLon] = useState('');

  // Step 3: Contacts & Push states
  const [emailDraft, setEmailDraft] = useState('');
  const [emailMsg, setEmailMsg] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [smsDraft, setSmsDraft] = useState('');
  const [smsMsg, setSmsMsg] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [tbKeyDraft, setTbKeyDraft] = useState(() => prefs.channels.sms.textbeltApiKey || '');
  const [tbCreditMsg, setTbCreditMsg] = useState<string | null>(null);
  const [ntfyCopied, setNtfyCopied] = useState(false);
  const wasOpenRef = useRef(false);
  const [testContactBusy, setTestContactBusy] = useState(false);
  const [testContactMsg, setTestContactMsg] = useState<string | null>(null);
  const [testContactReceipts, setTestContactReceipts] = useState<ChannelDeliveryReceipt[]>([]);

  // Step 4: Rules preset banner
  const [presetMsg, setPresetMsg] = useState<string | null>(null);

  // Step 5: 24/7 Cloud & Voice
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMsg, setCloudMsg] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [pairingDraft, setPairingDraft] = useState('');
  const [copiedPairing, setCopiedPairing] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const p = alertDispatchEngine.getPreferences();
      setPrefs(p);
      setSyncState(alertDispatchEngine.getCloudSyncState());
      setBrowserPerm(alertDispatchEngine.getBrowserNotificationPermission());
      setTbKeyDraft(p.channels.sms.textbeltApiKey || '');
    };
    refresh();
    const unsubAlerts = alertDispatchEngine.subscribe(refresh);
    const unsubVoice = mayaVoiceController.subscribeStatus(() => {
      setSelectedVoice(mayaVoiceController.getVoice());
      setVoiceProvider(mayaVoiceController.getActiveProvider());
      setBrowserVoiceName(mayaVoiceController.getLastBrowserVoiceName());
      setVoiceSpeaking(mayaVoiceController.isSpeaking());
    });
    return () => {
      unsubAlerts();
      unsubVoice();
    };
  }, []);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setActiveStep(initialStep || 'home');
      setHomeStatus(null);
      setTestContactMsg(null);
      setTestContactReceipts([]);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialStep]);

  useEffect(() => {
    if (!isOpen) return;
    setManualLabel(settings.home_location_name || '');
    if (isHomeLocationConfigured(settings)) {
      setManualLat(settings.home_location.lat.toFixed(4));
      setManualLon(settings.home_location.lon.toFixed(4));
    } else {
      setManualLat('');
      setManualLon('');
    }
  }, [isOpen, settings.home_location, settings.home_location_configured, settings.home_location_name]);

  if (!isOpen) return null;

  const homeConfigured = isHomeLocationConfigured(settings);
  const hasContactChannel =
    prefs.channels.email.recipients.length > 0 ||
    prefs.channels.sms.recipients.length > 0 ||
    Boolean(prefs.channels.ntfy.enabled && prefs.channels.ntfy.topicUrl) ||
    browserPerm === 'granted' ||
    Boolean(prefs.channels.pushover.enabled && prefs.channels.pushover.userKey) ||
    Boolean(prefs.channels.telegram.enabled && prefs.channels.telegram.chatId);

  const solarReady = Boolean(prefs.solar.skinType && prefs.rules.optimal_sun_window?.enabled);
  const alertsArmed = Boolean(prefs.enabled);
  const cloudOrVoiceReady = Boolean(syncState.backgroundMonitoringEnabled || syncState.cloudSyncEnabled);

  const checklistItems = [
    { id: 'home' as SetupGuideStep, label: 'Home Location', done: homeConfigured },
    { id: 'solar' as SetupGuideStep, label: 'Sun Profile', done: solarReady },
    { id: 'contacts' as SetupGuideStep, label: 'Contacts / Push', done: hasContactChannel },
    { id: 'rules' as SetupGuideStep, label: 'Alert Rules', done: alertsArmed },
    { id: 'cloud' as SetupGuideStep, label: '24/7 Cloud Sync', done: cloudOrVoiceReady },
  ];
  const doneCount = checklistItems.filter((c) => c.done).length;
  const readinessPct = Math.round((doneCount / checklistItems.length) * 100);

  const saveHomeCoordinates = (loc: LocationState, label?: string) => {
    const cleanLabel = (label || '').trim();
    const resolvedLabel = cleanLabel || settings.home_location_name || 'Primary Home';
    const nextLoc: LocationState = {
      lat: Number(loc.lat),
      lon: Number(loc.lon),
      zoom: Number.isFinite(loc.zoom) && loc.zoom > 0 ? loc.zoom : 11,
    };
    const updates = upsertHomeLocationPreset(
      settings,
      {
        id: settings.active_home_location_id || undefined,
        name: resolvedLabel,
        lat: nextLoc.lat,
        lon: nextLoc.lon,
        zoom: nextLoc.zoom,
      },
      true
    );
    updateSettings(updates);
    alertDispatchEngine.setHomeLocationContext(nextLoc);
    setManualLat(nextLoc.lat.toFixed(4));
    setManualLon(nextLoc.lon.toFixed(4));
    setManualLabel(resolvedLabel);
    setHomeStatus({
      kind: 'ok',
      msg: `Home Location saved (${resolvedLabel}): ${nextLoc.lat.toFixed(4)}, ${nextLoc.lon.toFixed(4)} ✓`,
    });
    onHomeSaved?.(nextLoc, resolvedLabel);
  };

  const handleDetectGps = async () => {
    setGpsBusy(true);
    setHomeStatus(null);
    try {
      const res = await resolveUserLocation();
      saveHomeCoordinates(
        { lat: res.lat, lon: res.lon, zoom: res.source === 'ip' ? 10.5 : 11.5 },
        res.label
      );
      if (res.source === 'ip') {
        setHomeStatus({
          kind: 'ok',
          msg: `Detected via network (${res.label}: ${res.lat.toFixed(4)}, ${res.lon.toFixed(4)}) — refine with city search below if needed ✓`,
        });
      }
    } catch (err: any) {
      setHomeStatus({
        kind: 'err',
        msg:
          err?.message ||
          'Unable to detect location automatically (GPS unavailable and network lookup offline). Search your city/ZIP or enter coordinates manually.',
      });
    } finally {
      setGpsBusy(false);
    }
  };

  const handleSearchSelect = (loc: GeocodingResult) => {
    const label = [loc.name, loc.state && loc.state !== loc.name ? loc.state : null].filter(Boolean).join(', ');
    saveHomeCoordinates({ lat: loc.lat, lon: loc.lon, zoom: loc.zoom || 11.5 }, label);
  };

  const handleManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    const latNum = Number(manualLat.trim());
    const lonNum = Number(manualLon.trim());
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      setHomeStatus({ kind: 'err', msg: 'Latitude must be between -90 and 90.' });
      return;
    }
    if (!Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
      setHomeStatus({ kind: 'err', msg: 'Longitude must be between -180 and 180.' });
      return;
    }
    saveHomeCoordinates(
      { lat: latNum, lon: lonNum, zoom: 11.5 },
      manualLabel.trim() || `${latNum.toFixed(3)}, ${lonNum.toFixed(3)}`
    );
  };

  const handleAddEmail = () => {
    const raw = emailDraft.trim();
    if (!raw) return;
    const { valid, invalid } = parseEmailRecipients(raw);
    if (valid.length === 0) {
      setEmailMsg({ kind: 'err', msg: 'Enter a valid email (e.g. name@domain.com).' });
      return;
    }
    const merged = [...new Set([...prefs.channels.email.recipients, ...valid])];
    alertDispatchEngine.updateChannel('email', { recipients: merged, enabled: true });
    setEmailDraft('');
    setEmailMsg({
      kind: invalid.length ? 'err' : 'ok',
      msg: invalid.length ? `Saved ${valid.join(', ')}; skipped ${invalid.join(', ')}` : `Saved ${valid.join(', ')} ✓`,
    });
  };

  const handleAddSms = () => {
    const raw = smsDraft.trim();
    if (!raw) return;
    const { valid, invalid } = parsePhoneRecipients(raw);
    if (valid.length === 0) {
      setSmsMsg({ kind: 'err', msg: 'Enter a valid phone (e.g. 7755551234 or +17755551234).' });
      return;
    }
    const merged = [...new Set([...prefs.channels.sms.recipients, ...valid])];
    alertDispatchEngine.updateChannel('sms', { recipients: merged, enabled: true });
    setSmsDraft('');
    setSmsMsg({
      kind: invalid.length ? 'err' : 'ok',
      msg: invalid.length ? `Saved ${valid.join(', ')}; skipped ${invalid.join(', ')}` : `Saved ${valid.join(', ')} ✓`,
    });
  };

  const flushPendingContactDrafts = () => {
    if (emailDraft.trim()) {
      const { valid } = parseEmailRecipients(emailDraft);
      if (valid.length > 0) handleAddEmail();
    }
    if (smsDraft.trim()) {
      const { valid } = parsePhoneRecipients(smsDraft);
      if (valid.length > 0) handleAddSms();
    }
  };

  const handleApplyPreset = (preset: 'balanced' | 'solar_weather' | 'full') => {
    const setCats = (cats: AlertCategory[], enabled: boolean) => {
      cats.forEach((c) => alertDispatchEngine.updateRule(c, { enabled }));
    };
    if (!prefs.enabled) {
      alertDispatchEngine.updatePreferences({ enabled: true });
    }
    const totalCount = LIVE_AUTOMATIC_ALERT_CATEGORIES.length;
    if (preset === 'balanced') {
      alertDispatchEngine.setDomainRulesEnabled('all', false);
      setCats(BALANCED_PRESET_CATEGORIES, true);
      setPresetMsg('Balanced Daily profile armed (Sun Window, Weather Briefings, Severe Weather, Flood, Quakes, Wildfires, Crime, Roads).');
    } else if (preset === 'solar_weather') {
      alertDispatchEngine.setDomainRulesEnabled('all', false);
      setCats(SOLAR_WEATHER_PRESET_CATEGORIES, true);
      setPresetMsg('Sun & Weather Focus armed (Optimal Sun Window, Circadian NIR, Space Weather, Weather Briefings, Severe Weather).');
    } else {
      alertDispatchEngine.setDomainRulesEnabled('all', true);
      setPresetMsg(`Full Sentinel Watch armed across all ${totalCount} live telemetry & environmental alert rules (static map landmarks stay on-demand only).`);
    }
  };

  const allRuleKeys = LIVE_AUTOMATIC_ALERT_CATEGORIES.filter((k) => Boolean(prefs.rules[k]));
  const armedRuleCount = allRuleKeys.filter((k) => prefs.rules[k]?.enabled).length;
  const activePreset: 'balanced' | 'solar_weather' | 'full' | 'custom' =
    allRuleKeys.length > 0 && armedRuleCount === allRuleKeys.length
      ? 'full'
      : armedRuleCount === BALANCED_PRESET_CATEGORIES.length &&
          BALANCED_PRESET_CATEGORIES.every((c) => prefs.rules[c]?.enabled)
        ? 'balanced'
        : armedRuleCount === SOLAR_WEATHER_PRESET_CATEGORIES.length &&
            SOLAR_WEATHER_PRESET_CATEGORIES.every((c) => prefs.rules[c]?.enabled)
          ? 'solar_weather'
          : 'custom';
  const activePresetLabel =
    activePreset === 'balanced'
      ? 'BALANCED'
      : activePreset === 'solar_weather'
        ? 'SUN & WEATHER'
        : activePreset === 'full'
          ? 'FULL SENTINEL'
          : 'CUSTOM';

  const stepIndex = STEPS.findIndex((s) => s.id === activeStep);
  const canGoPrev = stepIndex > 0;
  const canGoNext = stepIndex < STEPS.length - 1;
  const sunSnap = homeConfigured
    ? alertDispatchEngine.getSunWindowSnapshot(settings.home_location.lat, settings.home_location.lon)
    : null;
  const sunRule = prefs.rules.optimal_sun_window;
  const viewportIsReal = !isDefaultUnsetHomeLocation(currentViewState);

  return (
    <div
      data-testid="setup-guide-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-xl p-2 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[92vh] bg-[#040914]/95 border border-cyan-500/45 rounded-2xl shadow-[0_0_65px_rgba(6,182,212,0.3)] flex flex-col overflow-hidden font-mono text-xs text-slate-200">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-cyan-950/85 via-[#060c1a] to-amber-950/60 border-b border-cyan-800/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-950 border border-cyan-400/70 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)] shrink-0">
              <BookOpen className="text-cyan-300" size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wider">
                  SPHINX SETUP &amp; OPERATOR GUIDE
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    readinessPct === 100
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500/70'
                      : homeConfigured
                        ? 'bg-cyan-950 text-cyan-200 border-cyan-500/60'
                        : 'bg-amber-950 text-amber-200 border-amber-500/70'
                  }`}
                >
                  {readinessPct}% READY ({doneCount}/5)
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Guided calibration for first-time setup and quick long-term reference
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-slate-800 cursor-pointer shrink-0"
            title="Close Setup Guide"
          >
            <X size={16} />
          </button>
        </div>

        {/* Context Prompt Banner when triggered by View without Home Location */}
        {promptReason && (
          <div className="px-4 sm:px-5 py-2.5 bg-amber-950/80 border-b border-amber-500/50 text-amber-100 text-[11px] flex items-start gap-2.5 shrink-0">
            <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-amber-300 uppercase">Action Required: </strong>
              {promptReason}
            </div>
          </div>
        )}

        {/* Readiness Progress Strip */}
        <div className="px-4 sm:px-5 py-2 bg-black/60 border-b border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
          {checklistItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveStep(item.id)}
              className={`px-2 py-0.5 rounded-full border text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                item.done
                  ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                  : item.id === 'home'
                    ? 'bg-amber-950/80 border-amber-500/70 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              {item.done ? <Check size={10} /> : <span className="w-1.5 h-1.5 rounded-full bg-current" />}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Step Navigation Tabs */}
        <div className="px-4 sm:px-5 py-2 bg-black/40 border-b border-slate-800 flex flex-wrap gap-1.5 shrink-0">
          {STEPS.map((st) => {
            const active = activeStep === st.id;
            const needsReq = st.id === 'home' && !homeConfigured;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStep(st.id)}
                className={`px-2.5 py-1.5 rounded-lg border font-bold text-[11px] flex items-center gap-1.5 cursor-pointer transition-all ${
                  active
                    ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span>{st.short}</span>
                {needsReq && (
                  <span className="px-1 py-0.2 rounded bg-amber-500 text-black text-[9px] font-black">REQ</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Step Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {activeStep === 'home' && (
            <div className="space-y-4">
              {/* Current Home Status Card */}
              <div
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                  homeConfigured
                    ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                    : 'bg-amber-950/35 border-amber-500/60 text-amber-100'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <MapPin size={18} className={homeConfigured ? 'text-emerald-400 mt-0.5' : 'text-amber-400 mt-0.5'} />
                  <div>
                    <div className="font-bold text-xs uppercase tracking-wider">
                      {homeConfigured
                        ? `Home Location Configured${settings.home_location_name ? ` — ${settings.home_location_name}` : ''}`
                        : 'Home Location Not Set Yet (Required for Accurate Alerts)'}
                    </div>
                    <p className="text-[11px] opacity-90 mt-0.5">
                      {homeConfigured
                        ? `Locked at ${settings.home_location.lat.toFixed(4)}, ${settings.home_location.lon.toFixed(4)}. Clicking "View" on any local alert or using Solar HUD uses this sector.`
                        : 'Choose any quick method below to enter your real city, address, GPS, or map center so Sun Windows, weather, earthquakes, wildfires, and flights reflect your true area.'}
                    </p>
                  </div>
                </div>
                {homeConfigured && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-black font-black text-[10px] shrink-0">
                    SET ✓
                  </span>
                )}
              </div>

              {/* 1A + 1C Quick 1-Click Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={gpsBusy}
                  onClick={handleDetectGps}
                  className="p-3.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-500/60 text-left flex items-center gap-3 cursor-pointer disabled:opacity-50 transition-all"
                >
                  <div className="p-2 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 shrink-0">
                    {gpsBusy ? <Loader2 size={18} className="animate-spin" /> : <Navigation size={18} />}
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs">Detect My GPS Location</div>
                    <div className="text-[10px] text-cyan-200/80 mt-0.5">
                      Uses browser/device location &amp; auto-fills city name
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!viewportIsReal}
                  onClick={() =>
                    saveHomeCoordinates(
                      currentViewState,
                      manualLabel.trim() || `Sector ${currentViewState.lat.toFixed(2)}, ${currentViewState.lon.toFixed(2)}`
                    )
                  }
                  className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                    viewportIsReal
                      ? 'bg-indigo-950/60 hover:bg-indigo-900/70 border-indigo-500/60 cursor-pointer'
                      : 'bg-slate-950 border-slate-800 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-indigo-500/20 border border-indigo-400/50 text-indigo-300 shrink-0">
                    <Compass size={18} />
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs">Use Current Map View</div>
                    <div className="text-[10px] text-indigo-200/80 mt-0.5">
                      {viewportIsReal
                        ? `Save current center (${currentViewState.lat.toFixed(3)}, ${currentViewState.lon.toFixed(3)})`
                        : 'Pan the map to your city first to enable'}
                    </div>
                  </div>
                </button>
              </div>

              {/* 1B: City / ZIP / Address Autocomplete */}
              <div className="relative z-30 p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 font-bold text-white text-xs">
                  <Search size={14} className="text-cyan-400" />
                  <span>Search City, Postal/ZIP Code, or Address</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Type your city, postal/ZIP code, or address (e.g. &ldquo;London&rdquo;, &ldquo;Tokyo&rdquo;, &ldquo;SW1A 1AA&rdquo;, &ldquo;89501&rdquo;) and click any suggestion to save it immediately as Home.
                </p>
                <GeocodingSearch
                  placeholder="Search city, postal/ZIP, or landmark..."
                  onLocationSelected={handleSearchSelect}
                />
              </div>

              {/* 1D: Manual Lat / Lon + Label */}
              <form onSubmit={handleManualSave} className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="font-bold text-white text-xs">Or Enter Exact Coordinates Manually</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase block mb-1">Home Label</label>
                    <input
                      type="text"
                      value={manualLabel}
                      onChange={(e) => setManualLabel(e.target.value)}
                      placeholder="e.g. Reno Base"
                      className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase block mb-1">Latitude</label>
                    <input
                      type="text"
                      value={manualLat}
                      onChange={(e) => setManualLat(e.target.value)}
                      placeholder="e.g. 39.5296"
                      className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase block mb-1">Longitude</label>
                    <input
                      type="text"
                      value={manualLon}
                      onChange={(e) => setManualLon(e.target.value)}
                      placeholder="e.g. -119.8138"
                      className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500">
                    Coordinates stay in your browser unless you arm 24/7 Cloud Sync.
                  </span>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs cursor-pointer shrink-0"
                  >
                    Save Home Location
                  </button>
                </div>
              </form>

              {homeStatus && (
                <div
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                    homeStatus.kind === 'ok'
                      ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                      : 'bg-rose-950/60 border-rose-500/60 text-rose-300'
                  }`}
                >
                  {homeStatus.kind === 'ok' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                  <span>{homeStatus.msg}</span>
                </div>
              )}
            </div>
          )}

          {activeStep === 'solar' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/40 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-amber-300 text-xs uppercase">
                    <Sun size={15} />
                    <span>Optimal Sun Window Preview</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.isSunCompletedToday()
                        ? alertDispatchEngine.clearSunExposureCompleteToday()
                        : alertDispatchEngine.markSunExposureCompleteToday()
                    }
                    className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold text-[10px] cursor-pointer"
                  >
                    {alertDispatchEngine.isSunCompletedToday() ? '✓ Sun Completed Today (Reset)' : '✓ Mark Got My Sun Today'}
                  </button>
                </div>
                {sunSnap ? (
                  <p className="text-[11px] text-slate-200">
                    For <strong>{settings.home_location_name || `${settings.home_location.lat.toFixed(2)}, ${settings.home_location.lon.toFixed(2)}`}</strong>:
                    Window <strong className="text-white">{sunSnap.windowRangeLabel}</strong> • Peak Elev <strong>{sunSnap.peakElevationDeg}°</strong> • Recommended Dose <strong className="text-amber-300">~{sunSnap.recommendedMinutes} min</strong>
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200">
                    <span>Set your Home Location in Step 1 so SPHINX calculates your true solar window.</span>
                    <button
                      type="button"
                      onClick={() => setActiveStep('home')}
                      className="px-2.5 py-1 rounded bg-amber-500 text-black font-bold text-[10px] cursor-pointer"
                    >
                      Go to Step 1 →
                    </button>
                  </div>
                )}
              </div>

              {/* Fitzpatrick Skin Type */}
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="font-bold text-white text-xs">1. Select Your Fitzpatrick Skin Type (Calibrates Safe Vitamin-D Dose)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {FITZPATRICK_PROFILES.map((fp) => {
                    const active = prefs.solar.skinType === fp.type;
                    return (
                      <button
                        key={fp.type}
                        type="button"
                        onClick={() =>
                          alertDispatchEngine.updatePreferences({
                            solar: { ...prefs.solar, skinType: fp.type as FitzpatrickType },
                          })
                        }
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          active
                            ? 'bg-amber-950/70 border-amber-400 text-amber-100'
                            : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="font-bold text-xs">{fp.name}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{fp.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reminder Cadence */}
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-white text-xs">
                    <Clock size={14} className="text-amber-400" />
                    <span>2. Recurring Sun Reminders (So You Never Miss Your Window)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => alertDispatchEngine.updateRule('optimal_sun_window', { enabled: !sunRule?.enabled })}
                    className={`px-2.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                      sunRule?.enabled ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {sunRule?.enabled ? 'SUN ALERTS ARMED' : 'PAUSED'}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Remind every:</span>
                  {SUN_REMINDER_OPTIONS.map((opt) => {
                    const active = opt.value === 0 ? !sunRule?.reminder?.enabled : Boolean(sunRule?.reminder?.enabled) && sunRule?.reminder?.intervalMinutes === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          opt.value === 0
                            ? alertDispatchEngine.updateRuleReminder('optimal_sun_window', { enabled: false })
                            : alertDispatchEngine.updateRuleReminder('optimal_sun_window', { enabled: true, intervalMinutes: opt.value })
                        }
                        className={`px-2.5 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                          active ? 'bg-amber-950 border-amber-400 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {/* All Spectral Bands Quick Setup */}
                {(() => {
                  const bands = prefs.solar.spectralBands || {
                    nir: { enabled: false, reminderEnabled: true, intervalMinutes: 30 },
                    blue: { enabled: false, reminderEnabled: true, intervalMinutes: 30 },
                    uva: { enabled: false, reminderEnabled: true, intervalMinutes: 30 },
                    uvb: { enabled: false, reminderEnabled: true, intervalMinutes: 30 },
                  };
                  const armedBandsCount = (['nir', 'blue', 'uva', 'uvb'] as const).filter((b) => bands[b]?.enabled).length;
                  const allBandsArmed = armedBandsCount === 4;
                  return (
                    <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold text-amber-200">
                          3. Spectral Band Alerts (NIR, Circadian Blue, UVA, UVB)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Alert on open/close &amp; repeat across {armedBandsCount}/4 individual light bands (or customize per band in Solar HUD).
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => alertDispatchEngine.setAllSpectralBandAlerts({ enabled: !allBandsArmed })}
                          className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                            allBandsArmed ? 'bg-emerald-950 border-emerald-500 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          {allBandsArmed ? 'All 4 Bands ON' : 'Arm All 4 Bands'}
                        </button>
                        {[15, 30, 60].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() =>
                              alertDispatchEngine.setAllSpectralBandAlerts({
                                enabled: true,
                                reminderEnabled: true,
                                intervalMinutes: m,
                              })
                            }
                            className="px-2 py-1 rounded border border-slate-700 bg-slate-900 hover:border-amber-400 text-[10px] font-bold text-amber-200 cursor-pointer"
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {activeStep === 'contacts' && (
            <div className="space-y-3.5">
              {/* Instant ntfy.sh Push */}
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/45 to-slate-950 border border-cyan-500/45 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white text-xs">
                    <Smartphone size={14} className="text-cyan-400" />
                    <span>Fastest Free Mobile Push (ntfy.sh — Zero API Keys)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const url = alertDispatchEngine.generatePrivateNtfyTopicUrl();
                      alertDispatchEngine.updateChannel('ntfy', { topicUrl: url, enabled: true });
                    }}
                    className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[10px] cursor-pointer"
                  >
                    {prefs.channels.ntfy.topicUrl ? 'Generate New Topic' : 'Generate & Arm Push'}
                  </button>
                </div>
                {prefs.channels.ntfy.topicUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded bg-black/50 border border-slate-800 text-[11px]">
                    <span className="text-cyan-200 break-all">{prefs.channels.ntfy.topicUrl}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(prefs.channels.ntfy.topicUrl.split('/').pop() || '');
                        setNtfyCopied(true);
                        setTimeout(() => setNtfyCopied(false), 2000);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {ntfyCopied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                      <span>{ntfyCopied ? 'Topic Copied' : 'Copy Topic Name'}</span>
                    </button>
                  </div>
                )}
                <p className="text-[10px] text-slate-400">
                  Install the free <strong>ntfy</strong> app on iOS/Android, tap <strong>+</strong>, and paste your topic name.
                </p>
              </div>

              {/* Email + SMS Quick Add */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-bold text-white text-xs">
                      <Mail size={14} className="text-amber-400" />
                      Email Alerts ({prefs.channels.email.recipients.length})
                    </span>
                    <span className={`text-[10px] font-bold ${prefs.channels.email.enabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {prefs.channels.email.enabled ? 'ENABLED' : 'OFF'}
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="email"
                      value={emailDraft}
                      onChange={(e) => setEmailDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddEmail())}
                      placeholder="you@domain.com"
                      className="flex-1 p-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={handleAddEmail}
                      className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add</span>
                    </button>
                  </div>
                  {prefs.channels.email.recipients.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {prefs.channels.email.recipients.map((addr) => (
                        <span key={addr} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-100 text-[10px]">
                          <span>{addr}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = prefs.channels.email.recipients.filter((r) => r !== addr);
                              alertDispatchEngine.updateChannel('email', { recipients: next, ...(next.length === 0 ? { enabled: false } : {}) });
                            }}
                            className="cursor-pointer hover:text-white"
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  {emailMsg && <div className={`text-[10px] font-bold ${emailMsg.kind === 'ok' ? 'text-emerald-400' : 'text-rose-400'}`}>{emailMsg.msg}</div>}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-bold text-white text-xs">
                      <MessageSquare size={14} className="text-rose-400" />
                      SMS via Textbelt ({prefs.channels.sms.recipients.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updateChannel('sms', { provider: 'textbelt', textbeltApiKey: 'textbelt', enabled: true })
                      }
                      className="px-2 py-0.5 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-[10px] font-bold cursor-pointer"
                    >
                      Free Key (textbelt)
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="tel"
                      value={smsDraft}
                      onChange={(e) => setSmsDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSms())}
                      placeholder="7755551234 or +17755551234"
                      className="flex-1 p-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-rose-400"
                    />
                    <button
                      type="button"
                      onClick={handleAddSms}
                      className="px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add</span>
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="password"
                      value={tbKeyDraft}
                      onChange={(e) => {
                        setTbKeyDraft(e.target.value);
                        alertDispatchEngine.updateChannel('sms', { provider: 'textbelt', textbeltApiKey: e.target.value });
                      }}
                      placeholder="Optional prepaid Textbelt key"
                      className="flex-1 p-1.5 rounded bg-slate-900 border border-slate-700 text-white text-[10px] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const q = await alertDispatchEngine.checkTextbeltQuota();
                        setTbCreditMsg(q.ok ? `${q.quotaRemaining ?? '?'} credits left` : q.error || 'Unavailable');
                      }}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[10px] cursor-pointer"
                    >
                      Credits
                    </button>
                  </div>
                  {prefs.channels.sms.recipients.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {prefs.channels.sms.recipients.map((num) => (
                        <span key={num} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-950/60 border border-rose-500/40 text-rose-100 text-[10px]">
                          <span>{num}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = prefs.channels.sms.recipients.filter((r) => r !== num);
                              alertDispatchEngine.updateChannel('sms', { recipients: next, ...(next.length === 0 ? { enabled: false } : {}) });
                            }}
                            className="cursor-pointer hover:text-white"
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  {smsMsg && <div className={`text-[10px] font-bold ${smsMsg.kind === 'ok' ? 'text-emerald-400' : 'text-rose-400'}`}>{smsMsg.msg}</div>}
                  {tbCreditMsg && <div className="text-[10px] text-cyan-300 font-bold">{tbCreditMsg}</div>}
                </div>
              </div>

              {/* Browser Push + Test Row */}
              <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const p = await alertDispatchEngine.requestBrowserNotificationPermission();
                      setBrowserPerm(p);
                      if (p === 'granted') alertDispatchEngine.updateChannel('browser', { enabled: true });
                    }}
                    className="px-3 py-1.5 rounded bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-[11px] cursor-pointer"
                  >
                    {browserPerm === 'granted' ? '✓ Browser Push Enabled' : 'Enable Browser / PWA Push'}
                  </button>
                  <button
                    type="button"
                    disabled={testContactBusy}
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      flushPendingContactDrafts();
                      setTestContactBusy(true);
                      setTestContactMsg(null);
                      setTestContactReceipts([]);
                      try {
                        const rec = await alertDispatchEngine.dispatchAlert(
                          {
                            id: `setup_test_${Date.now()}`,
                            category: 'system_tactical',
                            title: 'SPHINX Setup Verification Alert',
                            description: 'Your alert delivery channels are calibrated cleanly.',
                            severity: 'high',
                            distanceMeters: 0,
                            targetCoords: homeConfigured
                              ? { lat: settings.home_location.lat, lng: settings.home_location.lon }
                              : undefined,
                          },
                          { forceTest: true, bypassCooldown: true }
                        );
                        const receipts = rec?.receipts || [];
                        const delivered = receipts.filter((r) => r.status === 'delivered').length;
                        setTestContactReceipts(receipts);
                        setTestContactMsg(
                          rec
                            ? `Dispatched test alert • ${delivered}/${receipts.length} channel(s) delivered.`
                            : 'Test alert suppressed (Sentinel is paused — enable in Step 4 or click Test All in Alerts).'
                        );
                      } catch (err: any) {
                        setTestContactMsg(err?.message || 'Unable to dispatch test alert right now.');
                      } finally {
                        setTestContactBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Send size={12} />
                    <span>{testContactBusy ? 'Testing...' : 'Send Test Alert'}</span>
                  </button>
                </div>
                {onOpenAlertCenter && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAlertCenter('channels');
                    }}
                    className="text-[11px] text-cyan-300 hover:text-cyan-200 underline font-bold cursor-pointer"
                  >
                    Discord, Slack, Telegram &amp; Pushover →
                  </button>
                )}
              </div>
              {testContactMsg && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-emerald-400">{testContactMsg}</div>
                  {testContactReceipts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {testContactReceipts.map((r) => {
                        const symbol = r.status === 'delivered' ? '✓' : r.status === 'unconfigured' ? '⚠' : r.status === 'failed' ? '✗' : '•';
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
                            className={`px-2 py-0.5 rounded border text-[10px] font-mono ${cls}`}
                            title={r.message || r.status}
                          >
                            {symbol} {r.channel.replace(/_/g, ' ')}{r.message ? `: ${r.message}` : ''}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeStep === 'rules' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-white text-xs">
                  <div className="flex items-center gap-2">
                    <Shield size={14} className="text-cyan-400" />
                    <span>1. Choose Your Recommended Alert Coverage Preset</span>
                  </div>
                  <span
                    data-testid="active-alert-preset-badge"
                    className="px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/50 text-cyan-200 text-[10px] font-bold"
                  >
                    {armedRuleCount}/{allRuleKeys.length} ARMED • {activePresetLabel}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'balanced' as const,
                        title: 'Balanced Daily (Recommended)',
                        desc: 'Sun Window, UV, Severe Weather, Quakes, Wildfires, Disasters, Lightning & Roads',
                        activeCls:
                          'bg-cyan-950/90 border-cyan-300 ring-2 ring-cyan-400/70 shadow-[0_0_20px_rgba(6,182,212,0.35)]',
                        idleCls: 'bg-slate-900/75 hover:bg-cyan-950/40 border-slate-800 hover:border-cyan-500/50',
                        badgeCls: 'bg-cyan-400 text-black',
                        titleCls: 'text-cyan-200',
                      },
                      {
                        id: 'solar_weather' as const,
                        title: 'Sun & Weather Focus',
                        desc: 'Optimal Sun Window, Sunrise/Sunset Circadian cues, UV, Wind & Storms',
                        activeCls:
                          'bg-amber-950/85 border-amber-300 ring-2 ring-amber-400/70 shadow-[0_0_20px_rgba(245,158,11,0.35)]',
                        idleCls: 'bg-slate-900/75 hover:bg-amber-950/35 border-slate-800 hover:border-amber-500/50',
                        badgeCls: 'bg-amber-400 text-black',
                        titleCls: 'text-amber-200',
                      },
                      {
                        id: 'full' as const,
                        title: `Full Sentinel (All ${allRuleKeys.length || 21} Live Rules)`,
                        desc: 'Adds Airspace/Planes, Drones, Maritime, Geofence & Field Reports (static waypoints stay on-demand)',
                        activeCls:
                          'bg-indigo-950/85 border-indigo-300 ring-2 ring-indigo-400/70 shadow-[0_0_20px_rgba(99,102,241,0.35)]',
                        idleCls: 'bg-slate-900/75 hover:bg-indigo-950/35 border-slate-800 hover:border-indigo-500/50',
                        badgeCls: 'bg-indigo-400 text-black',
                        titleCls: 'text-indigo-200',
                      },
                    ]
                  ).map((presetOpt) => {
                    const isSelected = activePreset === presetOpt.id;
                    return (
                      <button
                        key={presetOpt.id}
                        type="button"
                        aria-pressed={isSelected}
                        data-testid={`btn-alert-preset-${presetOpt.id}`}
                        onClick={() => handleApplyPreset(presetOpt.id)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          isSelected ? presetOpt.activeCls : presetOpt.idleCls
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className={`font-bold text-xs ${isSelected ? 'text-white' : presetOpt.titleCls}`}>
                            {presetOpt.title}
                          </div>
                          {isSelected && (
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black tracking-wide ${presetOpt.badgeCls}`}
                            >
                              ✓ ACTIVE
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] mt-1 ${isSelected ? 'text-slate-200' : 'text-slate-400'}`}>
                          {presetOpt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {presetMsg && <div className="text-[11px] font-bold text-emerald-400">{presetMsg}</div>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">2. Quiet Hours</span>
                    <button
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updatePreferences({
                          quietHours: { ...prefs.quietHours, enabled: !prefs.quietHours.enabled },
                        })
                      }
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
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
                  <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefs.quietHours.criticalOverridesQuietHours}
                      onChange={(e) =>
                        alertDispatchEngine.updatePreferences({
                          quietHours: { ...prefs.quietHours, criticalOverridesQuietHours: e.target.checked },
                        })
                      }
                    />
                    <span>Critical alerts still break through quiet hours</span>
                  </label>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-white text-xs mb-1">3. Alert Monitoring Anchor</div>
                    <div className="flex gap-2">
                      {(['home', 'viewport'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => alertDispatchEngine.updatePreferences({ referenceMode: m })}
                          className={`flex-1 py-1.5 rounded border font-bold text-[10px] uppercase cursor-pointer ${
                            prefs.referenceMode === m ? 'bg-cyan-950 border-cyan-400 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {m === 'home' ? 'Home Sector' : 'Map Center'}
                        </button>
                      ))}
                    </div>
                  </div>
                  {onOpenAlertCenter && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAlertCenter('rules');
                      }}
                      className="text-left text-[11px] text-cyan-300 hover:text-cyan-200 underline font-bold cursor-pointer"
                    >
                      Fine-Tune All {allRuleKeys.length || 21} Live Rules &amp; Radii →
                    </button>
                  )}
                </div>
              </div>

              {/* Weather Voice Briefings Setup Card */}
              <div className="p-3.5 rounded-xl bg-sky-950/25 border border-sky-500/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-white text-xs">4. Proactive Weather Updates &amp; Maya Voice Briefings</div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    Spoken weather outlook + automatic approaching rain/snow and pressure/temp shift alerts.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'morning_evening', label: 'AM + PM' },
                      { id: 'daily_morning', label: 'Morning' },
                      { id: 'every_3h', label: 'Every 3h' },
                      { id: 'off', label: 'Events Only' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updatePreferences({
                          weatherBriefing: { ...prefs.weatherBriefing, enabled: true, scheduleMode: opt.id },
                        })
                      }
                      className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                        prefs.weatherBriefing?.scheduleMode === opt.id
                          ? 'bg-sky-500 text-black border-sky-300'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.updatePreferences({
                        weatherBriefing: {
                          ...prefs.weatherBriefing,
                          voiceEnabled: !(prefs.weatherBriefing?.voiceEnabled !== false),
                        },
                      })
                    }
                    className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                      prefs.weatherBriefing?.voiceEnabled !== false
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Voice: {prefs.weatherBriefing?.voiceEnabled !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeStep === 'cloud' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-950/40 via-slate-950 to-indigo-950/40 border border-cyan-500/45 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-bold text-white text-xs">
                      <Cloud size={15} className="text-cyan-400" />
                      <span>24/7 Cloud Watch (Runs When Browser Is Closed)</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Syncs your Home Sector, contacts, and rules so SPHINX evaluates Sun Window, Quakes, NWS, Wildfires, and Wind every 5 minutes.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={async () => {
                      if (!homeConfigured) {
                        setCloudMsg({ kind: 'err', msg: 'Please set your real Home Location in Step 1 first.' });
                        setActiveStep('home');
                        return;
                      }
                      setCloudBusy(true);
                      setCloudMsg(null);
                      const nextBg = !syncState.backgroundMonitoringEnabled;
                      const res = await alertDispatchEngine.setCloudSyncOptions({
                        cloudSyncEnabled: nextBg ? true : syncState.cloudSyncEnabled,
                        backgroundMonitoringEnabled: nextBg,
                        homeLocation: settings.home_location,
                      });
                      setCloudBusy(false);
                      setCloudMsg(
                        res.ok
                          ? { kind: 'ok', msg: nextBg ? `24/7 Cloud Watch ARMED (${res.storageBackend || 'server'}) ✓` : '24/7 Cloud Watch paused.' }
                          : { kind: 'err', msg: res.error || 'Unable to reach server sync endpoint.' }
                      );
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold text-[11px] border cursor-pointer disabled:opacity-50 ${
                      syncState.backgroundMonitoringEnabled
                        ? 'bg-emerald-500 text-black border-emerald-300'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-black border-cyan-300'
                    }`}
                  >
                    {syncState.backgroundMonitoringEnabled ? '24/7 Watch ON ✓' : 'Arm 24/7 Cloud Watch'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(alertDispatchEngine.getPairingCode());
                      setCopiedPairing(true);
                      setTimeout(() => setCopiedPairing(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    {copiedPairing ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedPairing ? 'Pairing Code Copied' : 'Copy Device Pairing Code'}</span>
                  </button>
                  <div className="flex flex-1 min-w-[200px] gap-1.5">
                    <input
                      type="text"
                      value={pairingDraft}
                      onChange={(e) => setPairingDraft(e.target.value)}
                      placeholder="Paste sphinx-sync:... to sync from another device"
                      className="flex-1 p-1.5 rounded bg-black border border-slate-700 text-cyan-200 text-[11px] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        setCloudBusy(true);
                        const r = await alertDispatchEngine.applyPairingCode(pairingDraft);
                        setCloudBusy(false);
                        setCloudMsg(r.ok ? { kind: 'ok', msg: 'Device linked and synced ✓' } : { kind: 'err', msg: r.error || 'Invalid pairing code' });
                        if (r.ok) setPairingDraft('');
                      }}
                      className="px-2.5 py-1 rounded bg-cyan-950 border border-cyan-500/60 text-cyan-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Link2 size={11} />
                      <span>Link</span>
                    </button>
                  </div>
                </div>
                {cloudMsg && <div className={`text-[11px] font-bold ${cloudMsg.kind === 'ok' ? 'text-emerald-400' : 'text-amber-300'}`}>{cloudMsg.msg}</div>}
              </div>

              {/* Maya Voice Calibration */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-bold text-white text-xs">
                    <Sparkles size={15} className="text-indigo-400" />
                    <span>Maya 3D Co-Pilot Neural Voice</span>
                    <span
                      data-testid="setup-voice-provider-badge"
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                        voiceProvider === 'neural'
                          ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                          : 'bg-indigo-950/70 border-indigo-400/50 text-indigo-200'
                      }`}
                    >
                      {voiceProvider === 'neural'
                        ? 'NEURAL HD'
                        : browserVoiceName
                          ? `BROWSER VOICE • ${browserVoiceName}`
                          : 'BROWSER VOICE'}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="btn-setup-test-voice"
                    onClick={() => {
                      if (voiceSpeaking) {
                        mayaVoiceController.stop();
                        return;
                      }
                      const activeOpt = MAYA_VOICE_OPTIONS.find((v) => v.id === selectedVoice);
                      const personaName = activeOpt ? activeOpt.label.split(' ')[0] : 'Maya';
                      mayaVoiceController.speak(
                        homeConfigured
                          ? `${personaName} online. SPHINX systems calibrated for ${settings.home_location_name || 'your home sector'}. Standing by.`
                          : `${personaName} online. Finish setting your Home Location in Step 1 to activate local alerts.`
                      );
                    }}
                    className={`px-2.5 py-1 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
                      voiceSpeaking
                        ? 'bg-rose-500 hover:bg-rose-400 text-white'
                        : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                    }`}
                  >
                    <Volume2 size={12} />
                    <span>{voiceSpeaking ? 'Stop Speaking' : 'Test Voice'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {MAYA_VOICE_OPTIONS.map((v) => {
                    const isSelected = selectedVoice === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        aria-pressed={isSelected}
                        data-testid={`btn-voice-option-${v.id}`}
                        onClick={() => {
                          mayaVoiceController.setVoice(v.id);
                          setSelectedVoice(v.id);
                        }}
                        className={`p-2 rounded-lg border text-left text-[11px] cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-950/90 border-indigo-400 ring-1 ring-indigo-400/70 text-white font-bold shadow-[0_0_12px_rgba(99,102,241,0.3)]'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate">{v.label}</span>
                          {isSelected && (
                            <span className="shrink-0 px-1 py-0.2 rounded bg-indigo-400 text-black text-[9px] font-black">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className={`text-[10px] mt-0.5 font-normal ${isSelected ? 'text-indigo-200' : 'text-slate-500'}`}>
                          {v.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeStep === 'playbook' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-cyan-300 text-xs">
                    <Globe size={14} />
                    <span>1. Map, Layers &amp; Custom Pins</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                    <li>Use <strong>▼ DATA</strong> under SPHINX OS to toggle wildfires, earthquakes, flights, weather radar, springs, and Elevation Heatmap.</li>
                    <li>Switch Street / Dark / HD Satellite anytime in the top command bar.</li>
                    <li>Use <strong>📍 Pin</strong> (top bar) to save rally points, caches, or safe houses.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-indigo-300 text-xs">
                    <Radio size={14} />
                    <span>2. Ask Maya 3D Co-Pilot Commands</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                    <li>Open via <strong>Ask Maya</strong> (beside SPHINX OS) or press <code>Ctrl+J</code>.</li>
                    <li>Try: <em>&ldquo;Full sitrep&rdquo;</em>, <em>&ldquo;10-day weather&rdquo;</em>, <em>&ldquo;Optimal sun window&rdquo;</em>, <em>&ldquo;Got my sun&rdquo;</em>, <em>&ldquo;Emergency protocol&rdquo;</em>, or <em>&ldquo;Fly to Tahoe&rdquo;</em>.</li>
                    <li>Turn on <strong>DEEP</strong> for expanded research &amp; multi-source synthesis.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-amber-300 text-xs">
                    <Bell size={14} />
                    <span>3. Alerts, Sun Window &amp; Traveling</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                    <li>Whenever you travel or relocate, update your Home Location in Step 1 or click <strong>Set Home to Current View</strong> in Settings.</li>
                    <li>Click <strong>Got My Sun Today</strong> on any Sun Window alert to silence repeats until tomorrow.</li>
                    <li>Open <strong>ALERTS → 24/7 Sync &amp; Server</strong> to test SMS credits, check relay status, or back up JSON settings.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-300 text-xs">
                    <Shield size={14} />
                    <span>4. Tactical Defense &amp; Quick Jumps</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Open <strong>🛠️ Tactical</strong> in the top bar for Solar &amp; Photobiology HUD, Multi-Modal Bug-Out Routing, Wind &amp; RF, SDR Spectrum, and Offline Field Manuals.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {onOpenSolarHud && (
                      <button
                        type="button"
                        onClick={() => { onClose(); onOpenSolarHud(); }}
                        className="px-2 py-1 rounded bg-amber-950/70 border border-amber-500/60 text-amber-200 text-[10px] font-bold cursor-pointer"
                      >
                        ☀️ Open Solar HUD
                      </button>
                    )}
                    {onOpenMaya && (
                      <button
                        type="button"
                        onClick={() => { onClose(); onOpenMaya(); }}
                        className="px-2 py-1 rounded bg-indigo-950/70 border border-indigo-500/60 text-indigo-200 text-[10px] font-bold cursor-pointer"
                      >
                        💠 Open Ask Maya
                      </button>
                    )}
                    {onOpenAlertCenter && (
                      <button
                        type="button"
                        onClick={() => { onClose(); onOpenAlertCenter('feed'); }}
                        className="px-2 py-1 rounded bg-cyan-950/70 border border-cyan-500/60 text-cyan-200 text-[10px] font-bold cursor-pointer"
                      >
                        🔔 Open Alerts
                      </button>
                    )}
                    {onOpenSettings && (
                      <button
                        type="button"
                        onClick={() => { onClose(); onOpenSettings(); }}
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                      >
                        ⚙️ Settings
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-black/80 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {canGoPrev && (
              <button
                type="button"
                onClick={() => setActiveStep(STEPS[stepIndex - 1].id)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft size={13} />
                <span>Back</span>
              </button>
            )}
            {canGoNext && (
              <button
                type="button"
                onClick={() => setActiveStep(STEPS[stepIndex + 1].id)}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <span>Next: {STEPS[stepIndex + 1].title}</span>
                <ChevronRight size={13} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-[11px] cursor-pointer"
          >
            {homeConfigured ? 'Done' : 'Skip for Now'}
          </button>
        </div>
      </div>
    </div>
  );
};
