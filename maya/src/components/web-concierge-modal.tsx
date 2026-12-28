'use client';

import React, { useState } from 'react';
import { Globe, Copy, Check, Sparkles, X, MessageSquare, Send, Calendar, ShieldCheck, Code2, ExternalLink, RotateCcw, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AVATAR_PRESET_OPTIONS, getProfessionalAvatarPresets } from '@/lib/avatar-presets';
import {
  DEFAULT_LAUNCHER_CONFIG,
  LAUNCHER_POSITIONS,
  SENTAIENT_APP_LAUNCHER_DEFAULTS,
  getAppLauncherDefaults,
  getLauncherPositionMeta,
  normalizeLauncherConfig,
  resolveMinimizedDockEdge,
  type LauncherPosition,
  type MayaLauncherConfig,
} from '@/lib/maya-launcher-config';
import {
  DEFAULT_CONCIERGE_CONFIG,
  CONCIERGE_FEATURE_METADATA,
  CONCIERGE_ROLE_PRESETS,
  buildEmbedPreviewUrl,
  generateEmbedSnippet,
  queryConciergeKnowledge,
  captureConciergeLead,
  type ConciergeConfig,
  type ConciergeFeatureFlags,
} from '@/lib/web-concierge';

interface WebConciergeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WebConciergeModal({ isOpen, onClose }: WebConciergeModalProps) {
  const [config, setConfig] = useState<ConciergeConfig>(DEFAULT_CONCIERGE_CONFIG);
  const [copied, setCopied] = useState(false);
  const [testMessage, setTestMessage] = useState('');
  const [chatLog, setChatLog] = useState<{ sender: 'visitor' | 'concierge'; text: string }[]>([
    { sender: 'concierge', text: config.welcomeGreeting },
  ]);
  const [leadEmail, setLeadEmail] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [previewTab, setPreviewTab] = useState<'launcher' | 'live3d' | 'kb'>('launcher');
  const [previewMinimized, setPreviewMinimized] = useState(false);

  const ECOSYSTEM_APP_IDS = Object.keys(SENTAIENT_APP_LAUNCHER_DEFAULTS);
  const GRID_SLOTS: Array<Array<LauncherPosition | null>> = [
    ['top-left', 'top-center', 'top-right'],
    ['middle-left', null, 'middle-right'],
    ['bottom-left', 'bottom-center', 'bottom-right'],
  ];

  if (!isOpen) return null;

  const launcherCfg: MayaLauncherConfig = normalizeLauncherConfig(
    {
      ...(config.launcher || {}),
      position: config.launcher?.position || config.position,
    },
    DEFAULT_LAUNCHER_CONFIG
  );

  const patchLauncher = (partial: Partial<MayaLauncherConfig>) => {
    const next = normalizeLauncherConfig({ ...launcherCfg, ...partial }, DEFAULT_LAUNCHER_CONFIG);
    setConfig((prev) => ({
      ...prev,
      position: next.position,
      launcher: next,
    }));
    if (partial.defaultState) {
      setPreviewMinimized(partial.defaultState === 'minimized');
    }
  };

  const embedCode = generateEmbedSnippet(config);
  const previewUrl = buildEmbedPreviewUrl(config);
  const professionalAvatars = getProfessionalAvatarPresets();
  const lifestyleAvatars = AVATAR_PRESET_OPTIONS.filter((av) => av.styleCategory === 'lifestyle');
  const standardAvatars = AVATAR_PRESET_OPTIONS.filter(
    (av) => !av.isProfessional && !av.enterpriseRecommended && av.styleCategory !== 'lifestyle'
  );

  const handleRoleChange = (roleId: string) => {
    const tpl = CONCIERGE_ROLE_PRESETS.find((r) => r.id === roleId) || CONCIERGE_ROLE_PRESETS[0];
    setConfig((prev) => ({
      ...prev,
      specializedRole: tpl.id,
      roleTitle: tpl.roleTitle,
      roleInstructions: tpl.instructions,
      avatarPresetId: tpl.defaultAvatarUrl,
      welcomeGreeting: tpl.defaultGreeting,
      features: {
        ...prev.features,
        languageLearning: tpl.enableLanguageLearning,
      },
    }));
  };

  const toggleFeature = (key: keyof ConciergeFeatureFlags) => {
    setConfig((prev) => ({
      ...prev,
      features: {
        ...prev.features,
        [key]: !prev.features[key],
      },
    }));
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com';
      const domain = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : 'sentaient.com';
      const path = typeof window !== 'undefined' ? window.location.pathname : '/';
      const payload = {
        eventName: 'maya_snippet_copied',
        embedSource: 'standalone_studio',
        appId: 'external',
        siteName: config.siteName || 'Web Concierge',
        hostOrigin: origin,
        hostDomain: domain,
        hostPath: path,
        launcherPosition: launcherCfg.position,
        launcherState: launcherCfg.defaultState,
        timestamp: new Date().toISOString(),
        detail: 'maya_studio_modal',
      };
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem('sentaient_maya_embed_events_v1');
        const list = raw ? JSON.parse(raw) : [];
        const next = [payload, ...(Array.isArray(list) ? list : [])].slice(0, 500);
        localStorage.setItem('sentaient_maya_embed_events_v1', JSON.stringify(next));
      }
      if (typeof fetch === 'function') {
        fetch(`${origin.replace(/\/+$/, '')}/.netlify/functions/analytics-ingest`, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'maya_embed_event', payload }),
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // ignore analytics errors in studio modal
    }
  };

  const handleSendMessage = () => {
    if (!testMessage.trim()) return;
    const userText = testMessage.trim();
    const newLog = [...chatLog, { sender: 'visitor' as const, text: userText }];
    setChatLog(newLog);
    setTestMessage('');

    setTimeout(() => {
      const match = queryConciergeKnowledge(userText, config.knowledgeBase);
      setChatLog((prev) => [...prev, { sender: 'concierge', text: match.answer }]);
    }, 400);
  };

  const handleCaptureLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadEmail.trim()) return;
    const res = captureConciergeLead({ email: leadEmail, name: 'Web Visitor' });
    if (res.success) {
      setLeadSubmitted(true);
      setTimeout(() => setLeadSubmitted(false), 3000);
      setLeadEmail('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-5xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Embeddable 3D Web Concierge</h2>
              <p className="text-xs text-zinc-400">1-line JavaScript widget with real-time 3D avatar & lead capture</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
          {/* Settings & Config Column */}
          <div className="lg:col-span-6 p-6 border-b lg:border-b-0 lg:border-r border-zinc-800 space-y-6 overflow-y-auto">
            {/* Target Mode: External Client Website vs sentAIent 14-App Ecosystem */}
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                  Embed Target
                </span>
                <div className="inline-flex rounded-lg bg-zinc-900 border border-zinc-800 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        ecosystemAppId: '',
                        launcher: { ...DEFAULT_LAUNCHER_CONFIG, ...prev.launcher },
                      }))
                    }
                    className={cn(
                      'px-2.5 py-0.5 rounded-md font-medium cursor-pointer transition',
                      !config.ecosystemAppId ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                    )}
                  >
                    Client Website
                  </button>
                  <button
                    type="button"
                    data-testid="web-concierge-ecosystem-mode-btn"
                    onClick={() => {
                      const app = config.ecosystemAppId || 'sphinx';
                      const appDefaults = getAppLauncherDefaults(app);
                      setConfig((prev) => ({
                        ...prev,
                        ecosystemAppId: app,
                        position: appDefaults.position,
                        launcher: appDefaults,
                      }));
                    }}
                    className={cn(
                      'px-2.5 py-0.5 rounded-md font-medium cursor-pointer transition',
                      config.ecosystemAppId ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-zinc-400 hover:text-white'
                    )}
                  >
                    sentAIent 14-App Ecosystem
                  </button>
                </div>
              </div>
              {config.ecosystemAppId && (
                <select
                  data-testid="web-concierge-app-select"
                  value={config.ecosystemAppId}
                  onChange={(e) => {
                    const nextApp = e.target.value;
                    const appDefaults = getAppLauncherDefaults(nextApp);
                    setConfig((prev) => ({
                      ...prev,
                      ecosystemAppId: nextApp,
                      position: appDefaults.position,
                      launcher: appDefaults,
                    }));
                    setPreviewMinimized(appDefaults.defaultState === 'minimized');
                  }}
                  className="w-full px-3 py-1.5 bg-zinc-900 border border-cyan-500/40 rounded-lg text-cyan-100 text-xs capitalize"
                >
                  {ECOSYSTEM_APP_IDS.map((id) => (
                    <option key={id} value={id}>
                      {id === 'sentaient' ? 'sentAIent Ecosystem Hub' : id}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Website Name</label>
              <input
                type="text"
                value={config.siteName}
                onChange={(e) => setConfig({ ...config, siteName: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                  Specialized Client Role
                </label>
                <select
                  value={config.specializedRole}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                >
                  {CONCIERGE_ROLE_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                  3D Avatar Model
                </label>
                <select
                  value={config.avatarPresetId}
                  onChange={(e) => setConfig({ ...config, avatarPresetId: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                >
                  <optgroup label="Professional & Enterprise Suite">
                    {professionalAvatars.map((av) => (
                      <option key={av.id} value={av.id}>
                        {av.name} ({av.enterpriseDomain})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Everyday, Sports & Lifestyle Humans (20)">
                    {lifestyleAvatars.map((av) => (
                      <option key={av.id} value={av.id}>
                        {av.name} — {av.subtitle}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Standard & Creative Avatars">
                    {standardAvatars.map((av) => (
                      <option key={av.id} value={av.id}>
                        {av.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                  Initial Camera Framing
                </label>
                <select
                  value={config.framing || 'face'}
                  onChange={(e) => setConfig({ ...config, framing: e.target.value as 'face' | 'portrait' | 'full' })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="face">Face (Conversational Close-Up)</option>
                  <option value="portrait">Portrait (Upper Torso)</option>
                  <option value="full">Full Body (Interactive Limb Posing)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                  Display Role Title
                </label>
                <input
                  type="text"
                  value={config.roleTitle}
                  onChange={(e) => setConfig({ ...config, roleTitle: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
                  Custom Role Instructions
                </label>
                <input
                  type="text"
                  value={config.roleInstructions}
                  onChange={(e) => setConfig({ ...config, roleInstructions: e.target.value })}
                  placeholder="Instructions tailored for this website..."
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Welcome Greeting</label>
              <textarea
                value={config.welcomeGreeting}
                onChange={(e) => setConfig({ ...config, welcomeGreeting: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Brand Accent Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.brandPrimaryColor}
                    onChange={(e) => setConfig({ ...config, brandPrimaryColor: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <input
                    type="text"
                    value={config.brandPrimaryColor}
                    onChange={(e) => setConfig({ ...config, brandPrimaryColor: e.target.value })}
                    className="flex-1 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-xs font-mono"
                  />
                </div>
              </div>

              {/* Advanced Button Placement & Minimize-to-Lotus Studio */}
              <div
                data-testid="web-concierge-placement-studio"
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Button Placement &amp; Lotus Minimize
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const reset = config.ecosystemAppId
                        ? getAppLauncherDefaults(config.ecosystemAppId)
                        : { ...DEFAULT_LAUNCHER_CONFIG };
                      setConfig((prev) => ({ ...prev, position: reset.position, launcher: reset }));
                      setPreviewMinimized(reset.defaultState === 'minimized');
                    }}
                    className="text-[10px] text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                  <div className="sm:col-span-5">
                    <div className="text-[10px] text-zinc-400 mb-1.5">8-Point Webpage Anchor</div>
                    <div className="grid grid-cols-3 gap-1 p-1.5 rounded-lg border border-zinc-800 bg-zinc-950">
                      {GRID_SLOTS.flat().map((slot, idx) =>
                        slot ? (
                          <button
                            key={slot}
                            type="button"
                            data-testid={`concierge-pos-${slot}`}
                            onClick={() => patchLauncher({ position: slot })}
                            title={slot}
                            className={cn(
                              'py-1.5 rounded text-[10px] font-mono border transition cursor-pointer',
                              launcherCfg.position === slot
                                ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
                            )}
                          >
                            {getLauncherPositionMeta(slot).shortLabel}
                          </button>
                        ) : (
                          <div
                            key={`mid-${idx}`}
                            className="flex items-center justify-center rounded border border-dashed border-zinc-800 text-[9px] text-zinc-600 font-mono"
                          >
                            SITE
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-7 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">Default State</label>
                      <select
                        value={launcherCfg.defaultState}
                        onChange={(e) => patchLauncher({ defaultState: e.target.value as 'expanded' | 'minimized' })}
                        className="w-full px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-white text-[11px]"
                      >
                        <option value="expanded">Expanded Pill</option>
                        <option value="minimized">Minimized Side Lotus</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">Lotus Dock Edge</label>
                      <select
                        value={launcherCfg.minimizedEdge}
                        onChange={(e) => patchLauncher({ minimizedEdge: e.target.value as 'auto' | 'left' | 'right' })}
                        className="w-full px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-white text-[11px]"
                      >
                        <option value="auto">Auto</option>
                        <option value="right">Right Edge</option>
                        <option value="left">Left Edge</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">Offset X ({launcherCfg.offsetX}px)</label>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        value={launcherCfg.offsetX}
                        onChange={(e) => patchLauncher({ offsetX: Number(e.target.value) })}
                        className="w-full accent-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">Offset Y ({launcherCfg.offsetY}px)</label>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        value={launcherCfg.offsetY}
                        onChange={(e) => patchLauncher({ offsetY: Number(e.target.value) })}
                        className="w-full accent-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">Button Size</label>
                      <select
                        value={launcherCfg.size}
                        onChange={(e) => patchLauncher({ size: e.target.value as 'sm' | 'md' | 'lg' })}
                        className="w-full px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-white text-[11px]"
                      >
                        <option value="sm">Compact (SM)</option>
                        <option value="md">Standard (MD)</option>
                        <option value="lg">Large (LG)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-1">Auto-Minimize</label>
                      <select
                        value={launcherCfg.autoMinimizeSeconds}
                        onChange={(e) => patchLauncher({ autoMinimizeSeconds: Number(e.target.value) })}
                        className="w-full px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-white text-[11px]"
                      >
                        <option value={0}>Off</option>
                        <option value={10}>After 10s</option>
                        <option value={20}>After 20s</option>
                        <option value={30}>After 30s</option>
                        <option value={60}>After 60s</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-zinc-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={launcherCfg.allowMinimize}
                      onChange={(e) => patchLauncher({ allowMinimize: e.target.checked })}
                      className="accent-cyan-400"
                    />
                    Allow Minimize to Lotus
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={launcherCfg.draggable}
                      onChange={(e) => patchLauncher({ draggable: e.target.checked })}
                      className="accent-cyan-400"
                    />
                    Draggable Edge-Snap
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={launcherCfg.showSubtitle}
                      onChange={(e) => patchLauncher({ showSubtitle: e.target.checked })}
                      className="accent-cyan-400"
                    />
                    Show Subtitle
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={launcherCfg.hideOnMobile}
                      onChange={(e) => patchLauncher({ hideOnMobile: e.target.checked })}
                      className="accent-cyan-400"
                    />
                    Hide on Mobile
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={launcherCfg.persistUserState}
                      onChange={(e) => patchLauncher({ persistUserState: e.target.checked })}
                      className="accent-cyan-400"
                    />
                    Remember Choice
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-zinc-800/80 text-xs">
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Button Label</label>
                    <input
                      type="text"
                      value={launcherCfg.label}
                      onChange={(e) => patchLauncher({ label: e.target.value })}
                      className="w-full px-2.5 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Mobile Position</label>
                    <select
                      value={launcherCfg.mobilePosition}
                      onChange={(e) => patchLauncher({ mobilePosition: e.target.value as any })}
                      className="w-full px-2.5 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-[11px]"
                    >
                      <option value="inherit">Same as Desktop</option>
                      {LAUNCHER_POSITIONS.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Hide on Routes</label>
                    <input
                      type="text"
                      value={launcherCfg.hideOnRoutes.join(', ')}
                      onChange={(e) =>
                        patchLauncher({
                          hideOnRoutes: e.target.value.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      placeholder="/checkout, /auth/*"
                      className="w-full px-2.5 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-[11px] font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Inline Anchor Selector</label>
                    <input
                      type="text"
                      value={launcherCfg.anchorSelector}
                      onChange={(e) => patchLauncher({ anchorSelector: e.target.value })}
                      placeholder="#maya-slot"
                      className="w-full px-2.5 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-[11px] font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Calendly Demo URL (Optional)</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={config.calendlyUrl || ''}
                  onChange={(e) => setConfig({ ...config, calendlyUrl: e.target.value })}
                  placeholder="https://calendly.com/your-team/demo"
                  className="w-full pl-9 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Domain Lock — Allowed Origins (Optional)
              </label>
              <input
                type="text"
                value={Array.isArray(config.allowedOrigins) ? config.allowedOrigins.join(', ') : ''}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    allowedOrigins: e.target.value
                      .split(/[\s,]+/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="https://clientdomain.com, https://*.clientdomain.com (empty = any HTTPS domain)"
                className="w-full px-3 py-2 bg-zinc-900 border border-emerald-500/30 rounded-xl text-emerald-100 placeholder-zinc-500 text-xs font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Website Feature Optionality
                </label>
                <span className="text-[10px] font-mono text-emerald-400">
                  Translation: {config.features.translation ? 'ON' : 'OFF'} • Learning: {config.features.languageLearning ? 'ON' : 'OFF'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto p-2 rounded-xl bg-zinc-900/70 border border-zinc-800">
                {CONCIERGE_FEATURE_METADATA.map((item) => {
                  const enabled = Boolean(config.features[item.key]);
                  return (
                    <label
                      key={item.key}
                      title={item.description}
                      className={cn(
                        'flex items-center gap-2 px-2 py-1.5 rounded-lg border text-[11px] cursor-pointer transition select-none',
                        enabled
                          ? 'bg-indigo-500/15 border-indigo-400/50 text-white'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => toggleFeature(item.key)}
                        className="accent-indigo-500 cursor-pointer shrink-0"
                      />
                      <span className="truncate font-medium">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Embed Code Snippet */}
            <div>
              <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-indigo-400" /> Embed Code
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-cyan-300 rounded-lg transition"
                  >
                    <ExternalLink className="w-3 h-3" /> Preview Live 3D Embed
                  </a>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy Script Tag'}
                  </button>
                </div>
              </div>
              <pre className="p-3 bg-zinc-900/90 border border-zinc-800/80 rounded-xl text-[11px] font-mono text-zinc-300 overflow-x-auto whitespace-pre-wrap">
                {embedCode}
              </pre>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-6 p-6 bg-zinc-950 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Live Widget Preview</span>
                  <div className="inline-flex rounded-lg bg-zinc-900 border border-zinc-800 p-0.5 text-[11px]">
                    <button
                      type="button"
                      data-testid="concierge-preview-tab-launcher"
                      onClick={() => setPreviewTab('launcher')}
                      className={cn(
                        'px-2 py-0.5 rounded-md font-medium transition cursor-pointer',
                        previewTab === 'launcher' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-zinc-400 hover:text-white'
                      )}
                    >
                      Launcher Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('live3d')}
                      className={cn(
                        'px-2 py-0.5 rounded-md font-medium transition cursor-pointer',
                        previewTab === 'live3d' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                      )}
                    >
                      Live 3D Embed
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('kb')}
                      className={cn(
                        'px-2 py-0.5 rounded-md font-medium transition cursor-pointer',
                        previewTab === 'kb' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                      )}
                    >
                      KB Quick Test
                    </button>
                  </div>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Ready
                </span>
              </div>

              {previewTab === 'launcher' ? (() => {
                const posMeta = getLauncherPositionMeta(launcherCfg.position);
                const dockEdge = resolveMinimizedDockEdge(launcherCfg, false);
                const previewStyle: React.CSSProperties = { position: 'absolute' };
                const padX = Math.min(48, Math.round(launcherCfg.offsetX * 0.4));
                const padY = Math.min(48, Math.round(launcherCfg.offsetY * 0.4));
                if (previewMinimized && launcherCfg.allowMinimize) {
                  previewStyle[dockEdge] = 0;
                  if (posMeta.vertical === 'top') previewStyle.top = padY;
                  else if (posMeta.vertical === 'middle') { previewStyle.top = '50%'; previewStyle.transform = 'translateY(-50%)'; }
                  else previewStyle.bottom = padY;
                } else {
                  if (posMeta.vertical === 'top') previewStyle.top = padY;
                  else if (posMeta.vertical === 'middle') previewStyle.top = '50%';
                  else previewStyle.bottom = padY;
                  if (posMeta.horizontal === 'left') {
                    previewStyle.left = padX;
                    if (posMeta.vertical === 'middle') previewStyle.transform = 'translateY(-50%)';
                  } else if (posMeta.horizontal === 'center') {
                    previewStyle.left = '50%';
                    previewStyle.transform = posMeta.vertical === 'middle' ? 'translate(-50%, -50%)' : 'translateX(-50%)';
                  } else {
                    previewStyle.right = padX;
                    if (posMeta.vertical === 'middle') previewStyle.transform = 'translateY(-50%)';
                  }
                }
                return (
                  <div
                    data-testid="concierge-launcher-preview-stage"
                    className="relative h-[420px] rounded-xl border border-zinc-800 bg-gradient-to-br from-slate-900 via-zinc-950 to-indigo-950/60 overflow-hidden p-4"
                  >
                    <div className="space-y-3 opacity-35 pointer-events-none">
                      <div className="flex items-center justify-between">
                        <div className="h-3.5 w-28 rounded bg-zinc-700" />
                        <div className="flex gap-2">
                          <div className="h-3 w-12 rounded bg-zinc-800" />
                          <div className="h-3 w-12 rounded bg-zinc-800" />
                        </div>
                      </div>
                      <div className="h-24 rounded-xl border border-zinc-800 bg-zinc-900/70" />
                      <div className="grid grid-cols-3 gap-2">
                        <div className="h-20 rounded-lg bg-zinc-900/60" />
                        <div className="h-20 rounded-lg bg-zinc-900/60" />
                        <div className="h-20 rounded-lg bg-zinc-900/60" />
                      </div>
                      <div className="h-20 rounded-xl bg-zinc-900/40" />
                    </div>
                    <div className="absolute inset-x-0 bottom-2 text-center pointer-events-none">
                      <span className="text-[10px] font-mono text-zinc-500">
                        Interactive preview • {launcherCfg.position} ({launcherCfg.offsetX}px, {launcherCfg.offsetY}px) • Click ‹ / › to test Lotus Minimize
                      </span>
                    </div>

                    {previewMinimized && launcherCfg.allowMinimize ? (
                      <div
                        data-testid="concierge-preview-minimized-lotus"
                        style={{
                          ...previewStyle,
                          paddingRight: dockEdge === 'right' ? 6 : 0,
                          paddingLeft: dockEdge === 'left' ? 6 : 0,
                        }}
                        className="flex items-center bg-transparent border-0 shadow-none"
                      >
                        <div
                          className="relative w-11 h-11 rounded-full transition-transform duration-200"
                          style={{
                            background: 'radial-gradient(circle at 50% 42%, #1e1b4b, #0b132b)',
                            boxShadow: `0 0 16px ${config.brandPrimaryColor}55, 0 6px 18px rgba(2, 6, 23, 0.55)`,
                          }}
                        >
                          <svg
                            viewBox="0 0 48 48"
                            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                            aria-hidden="true"
                          >
                            <path
                              d={
                                dockEdge === 'right'
                                  ? 'M 4.1 15.9 A 21.5 21.5 0 1 1 4.1 32.1'
                                  : 'M 43.9 32.1 A 21.5 21.5 0 1 1 43.9 15.9'
                              }
                              fill="none"
                              stroke={config.brandPrimaryColor}
                              strokeWidth="1.75"
                              strokeOpacity="0.9"
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute inset-0 rounded-full flex items-center justify-center pointer-events-none">
                            <img
                              src="/maya/maya_logo_final.png"
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = '/maya_logo_final.png'; }
                              }}
                              alt="Maya Lotus"
                              className="w-6 h-6 object-contain"
                              style={{ transform: dockEdge === 'right' ? 'translateX(1px)' : 'translateX(-1px)' }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setPreviewMinimized(false)}
                            aria-label="Expand preview launcher"
                            className={cn(
                              'absolute top-1/2 -translate-y-1/2 z-20 w-4 h-7 bg-transparent border-0 p-0 flex items-center justify-center cursor-pointer',
                              dockEdge === 'right' ? '-left-[1px]' : '-right-[1px]'
                            )}
                          >
                            <svg
                              viewBox="0 0 12 18"
                              className="w-2.5 h-4 overflow-visible"
                              aria-hidden="true"
                            >
                              <path
                                d={dockEdge === 'right' ? 'M 8.4 3.4 L 2.8 9 L 8.4 14.6' : 'M 3.6 3.4 L 9.2 9 L 3.6 14.6'}
                                fill="none"
                                stroke="#f5d0fe"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{
                                  filter: `drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 11px ${config.brandPrimaryColor})`,
                                }}
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        data-testid="concierge-preview-expanded-pill"
                        style={{ ...previewStyle, borderColor: config.brandPrimaryColor }}
                        className={cn(
                          'flex items-stretch overflow-hidden rounded-full border bg-gradient-to-br from-[#0b132b] to-[#131d42] text-white shadow-2xl transition-all duration-200',
                          dockEdge === 'left' ? 'flex-row-reverse' : 'flex-row'
                        )}
                      >
                        <div
                          className={cn(
                            'flex items-center gap-2',
                            launcherCfg.size === 'sm' ? 'px-2 py-1' : launcherCfg.size === 'lg' ? 'px-3 py-2' : 'px-2.5 py-1.5'
                          )}
                        >
                          <div className="w-7 h-7 rounded-full border border-white/20 bg-indigo-950/90 p-1 flex items-center justify-center">
                            <img
                              src="/maya/maya_logo_final.png"
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = '/maya_logo_final.png'; }
                              }}
                              alt="Maya Lotus"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="leading-tight pr-1">
                            <div className="flex items-center gap-1 text-xs font-bold whitespace-nowrap">
                              <span>{launcherCfg.label}</span>
                              <Sparkles className="w-3 h-3" style={{ color: config.brandPrimaryColor }} />
                            </div>
                            {launcherCfg.showSubtitle && launcherCfg.subtitle && (
                              <div className="text-[9px] font-mono text-slate-300 whitespace-nowrap">{launcherCfg.subtitle}</div>
                            )}
                          </div>
                        </div>
                        {launcherCfg.allowMinimize && (
                          <button
                            type="button"
                            data-testid="concierge-preview-minimize-btn"
                            onClick={() => setPreviewMinimized(true)}
                            aria-label="Minimize preview launcher"
                            style={{
                              background: 'linear-gradient(180deg, rgba(192,132,252,0.16), rgba(99,102,241,0.12))',
                            }}
                            className={cn(
                              'w-6 self-stretch flex items-center justify-center text-[#f3e8ff] hover:bg-white/10 transition-colors cursor-pointer',
                              dockEdge === 'left' ? 'border-r border-white/15' : 'border-l border-white/15'
                            )}
                          >
                            {dockEdge === 'left' ? (
                              <ChevronLeft
                                className="w-3.5 h-3.5"
                                style={{ filter: `drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 10px ${config.brandPrimaryColor})` }}
                              />
                            ) : (
                              <ChevronRight
                                className="w-3.5 h-3.5"
                                style={{ filter: `drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 10px ${config.brandPrimaryColor})` }}
                              />
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })() : previewTab === 'live3d' ? (
                <iframe
                  key={previewUrl}
                  src={previewUrl}
                  title="Live 3D Maya Embed Preview"
                  allow="microphone; camera; autoplay; clipboard-write; fullscreen"
                  className="w-full h-[420px] rounded-xl border border-zinc-800 bg-[#070d1b]"
                />
              ) : (
              /* Simulated Website Frame */
              <div className="relative h-[340px] bg-zinc-900 rounded-xl border border-zinc-800 p-4 overflow-hidden flex flex-col justify-between">
                <div className="space-y-2 opacity-50">
                  <div className="h-4 w-32 bg-zinc-800 rounded" />
                  <div className="h-2 w-48 bg-zinc-800/60 rounded" />
                  <div className="h-24 w-full bg-zinc-800/30 rounded-lg border border-zinc-800/50" />
                </div>

                {/* Floating Concierge Chat Window */}
                <div
                  className={cn(
                    'absolute bottom-3 w-80 bg-zinc-950/95 border border-zinc-800 rounded-2xl shadow-2xl p-3 flex flex-col gap-2 backdrop-blur-md',
                    config.position === 'bottom-right' ? 'right-3' : 'left-3'
                  )}
                >
                  <div className="flex items-center gap-2 pb-2 border-b border-zinc-800/80">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: config.brandPrimaryColor }}
                    >
                      M
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">{config.siteName} Concierge</h4>
                      <p className="text-[10px] text-zinc-400">Powered by Maya AI</p>
                    </div>
                  </div>

                  {/* Chat Area */}
                  <div className="h-28 overflow-y-auto space-y-1.5 pr-1 text-xs">
                    {chatLog.map((c, i) => (
                      <div
                        key={i}
                        className={cn(
                          'p-2 rounded-xl max-w-[85%]',
                          c.sender === 'concierge'
                            ? 'bg-zinc-900 text-zinc-200 border border-zinc-800'
                            : 'ml-auto bg-indigo-600 text-white'
                        )}
                      >
                        {c.text}
                      </div>
                    ))}
                  </div>

                  {/* Input Box */}
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="Ask a question..."
                      value={testMessage}
                      onChange={(e) => setTestMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      className="flex-1 px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none"
                    />
                    <button
                      onClick={handleSendMessage}
                      className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              )}
            </div>

            {/* Quick Lead Capture Test */}
            <div className="mt-4 pt-4 border-t border-zinc-800/80">
              <form onSubmit={handleCaptureLead} className="flex items-center gap-2">
                <input
                  type="email"
                  placeholder="Test visitor lead capture (email)..."
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-xl transition flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {leadSubmitted ? 'Lead Captured!' : 'Capture Lead'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
