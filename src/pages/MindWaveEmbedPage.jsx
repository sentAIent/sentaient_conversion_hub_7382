import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Maximize2, Minimize2, Minus, Radio, Sparkles } from 'lucide-react';
import {
  MindWaveEmbedWindow,
  MindWaveLauncherButton,
} from '../components/ecosystem/MindWaveEmbedWidget';
import {
  MINDWAVE_TOP_PRESETS,
  MINDWAVE_TOP_VISUALS,
  generateMindWaveEmbedSnippet,
  getMindWavePresetById,
  resolveMindWaveEmbedConfig,
  sanitizeWindowMode,
} from '../mindwave/embedPresets';
import { isOriginAllowed } from '../utils/securityGuard';
import { createMindWaveAnalyticsTracker } from '../mindwave/embedAnalytics';

function extractReferrerOrigin() {
  if (typeof document === 'undefined' || !document.referrer) return '';
  try {
    return new URL(document.referrer).origin.toLowerCase();
  } catch {
    return '';
  }
}

function parseMindWaveLocationConfig() {
  if (typeof window === 'undefined') {
    return {
      config: resolveMindWaveEmbedConfig({ mode: 'compact' }),
      channelToken: '',
      parentOrigin: '',
      hasExplicitMode: false,
    };
  }

  const params = new URLSearchParams(window.location.search || '');
  const channelToken = String(params.get('channelToken') || '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  const explicitParent = String(params.get('parentOrigin') || '');
  const refOrigin = extractReferrerOrigin();
  const parentOrigin = isOriginAllowed(explicitParent, []) ? explicitParent : refOrigin;
  const hasExplicitMode = params.has('mode');
  const hostPath = String(params.get('hostPath') || '/').slice(0, 240);
  const rawEmbedSource = String(params.get('embedSource') || '').trim().toLowerCase();
  const embedSource = ['sentaient_site', 'standalone_studio', 'first_party_embed', 'external_embed'].includes(rawEmbedSource)
    ? rawEmbedSource
    : '';

  const config = resolveMindWaveEmbedConfig({
    preset: params.get('preset') || undefined,
    visual: params.get('visual') || undefined,
    mode: params.get('mode') || 'compact',
    position: params.get('position') || undefined,
    accentColor: params.get('color') || undefined,
    audioMode: params.get('audioMode') || undefined,
    allowedOrigins: params.get('allowedOrigins') || undefined,
    beatSync: params.has('beatSync') ? (params.get('beatSync') === '1' || params.get('beatSync') === 'true') : false,
    bottomOffset: params.get('bottomOffset') || undefined,
  });

  return {
    config,
    channelToken,
    parentOrigin,
    hasExplicitMode,
    hostPath,
    embedSource,
  };
}

export default function MindWaveEmbedPage() {
  const initial = useMemo(() => parseMindWaveLocationConfig(), []);
  const isFramed = typeof window !== 'undefined' && window.parent && window.parent !== window;
  const refOrigin = useMemo(() => extractReferrerOrigin(), []);

  const [windowMode, setWindowMode] = useState(() =>
    isFramed
      ? initial.config.mode === 'fullscreen'
        ? 'fullscreen'
        : 'compact'
      : sanitizeWindowMode(initial.config.mode, 'compact')
  );
  const [playerState, setPlayerState] = useState(() => ({
    isPlaying: false,
    presetId: initial.config.presetId,
    visualId: initial.config.visualId,
    beatHz: getMindWavePresetById(initial.config.presetId).beatHz,
  }));
  const [snippetPosition, setSnippetPosition] = useState(initial.config.position);
  const [snippetDefaultMode, setSnippetDefaultMode] = useState('minimized');
  const [copied, setCopied] = useState(false);

  const commandRef = useRef(null);
  const studioTrackerRef = useRef(null);

  const targetOriginForPost = useMemo(() => {
    const candidate = initial.parentOrigin || refOrigin || '';
    if (candidate && /^https?:\/\//i.test(candidate)) {
      try {
        return new URL(candidate).origin;
      } catch {
        return '';
      }
    }
    return '';
  }, [initial.parentOrigin, refOrigin]);

  const isOriginBlocked = useMemo(() => {
    const allowlist = initial.config.allowedOrigins;
    if (!Array.isArray(allowlist) || allowlist.length === 0) return false;
    const originToCheck = isFramed
      ? refOrigin || initial.parentOrigin
      : refOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
    return !originToCheck || !isOriginAllowed(originToCheck, allowlist);
  }, [initial.config.allowedOrigins, initial.parentOrigin, isFramed, refOrigin]);

  const emitBridgeEvent = useCallback(
    (type, payload = {}) => {
      if (typeof window === 'undefined' || !isFramed || !targetOriginForPost) return;
      try {
        window.parent.postMessage(
          { type, channelToken: initial.channelToken, ...payload },
          targetOriginForPost
        );
      } catch {
        // Ignore cross-origin post failures
      }
    },
    [isFramed, targetOriginForPost, initial.channelToken]
  );

  const handleWindowModeChange = useCallback((nextMode) => {
    const clean = sanitizeWindowMode(nextMode, 'compact');
    setWindowMode(clean);
  }, []);

  useEffect(() => {
    if (!isOriginBlocked) {
      emitBridgeEvent('mindwave:ready', {
        presetId: initial.config.presetId,
        visualId: initial.config.visualId,
        mode: initial.config.mode,
      });
    }
  }, [
    isOriginBlocked,
    emitBridgeEvent,
    initial.config.presetId,
    initial.config.visualId,
    initial.config.mode,
  ]);

  useEffect(() => {
    const onMessage = (ev) => {
      if (isOriginBlocked) return;
      if (!ev || !ev.origin || ev.origin === 'null') return;
      if (isFramed && ev.source !== window.parent) return;

      const allowlist = initial.config.allowedOrigins;
      if (Array.isArray(allowlist) && allowlist.length > 0 && !isOriginAllowed(ev.origin, allowlist)) {
        return;
      }
      if (initial.parentOrigin && ev.origin.toLowerCase() !== initial.parentOrigin.toLowerCase()) {
        return;
      }

      const payload = ev.data;
      if (!payload || typeof payload !== 'object') return;
      if (initial.channelToken && payload.channelToken !== initial.channelToken) return;

      if (payload.type === 'mindwave:set-mode' && payload.mode) {
        const nextMode = sanitizeWindowMode(payload.mode, 'compact');
        setWindowMode(nextMode);
      } else if (payload.type === 'mindwave:set-preset' && payload.presetId) {
        commandRef.current?.applyPreset?.(payload.presetId, payload.autoStart !== false);
      } else if (payload.type === 'mindwave:set-visual' && payload.visualId) {
        commandRef.current?.setVisual?.(payload.visualId);
      } else if (payload.type === 'mindwave:toggle-play') {
        commandRef.current?.togglePlay?.();
      } else if (payload.type === 'mindwave:set-volume' && payload.volume !== undefined) {
        commandRef.current?.setMasterVolume?.(payload.volume);
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [
    isOriginBlocked,
    isFramed,
    initial.config.allowedOrigins,
    initial.parentOrigin,
    initial.channelToken,
  ]);

  const activePreset = useMemo(
    () => getMindWavePresetById(playerState.presetId || initial.config.presetId),
    [playerState.presetId, initial.config.presetId]
  );

  const snippetOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://sentaient.com';

  const snippetCode = useMemo(
    () =>
      generateMindWaveEmbedSnippet(snippetOrigin, {
        preset: playerState.presetId || initial.config.presetId,
        visual: playerState.visualId || initial.config.visualId,
        mode: snippetDefaultMode,
        position: snippetPosition,
        accentColor: activePreset.accent,
      }),
    [
      snippetOrigin,
      playerState.presetId,
      playerState.visualId,
      initial.config.presetId,
      initial.config.visualId,
      snippetDefaultMode,
      snippetPosition,
      activePreset.accent,
    ]
  );

  const analyticsContext = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://sentaient.com';
    if (isFramed) {
      return {
        embedSource: initial.embedSource || 'external_embed',
        hostOrigin: initial.parentOrigin || refOrigin || 'unknown',
        hostPath: initial.hostPath || '/',
        analyticsOrigin: origin,
      };
    }
    return {
      embedSource: 'standalone_studio',
      hostOrigin: origin,
      hostPath: '/embed/mindwave',
      analyticsOrigin: origin,
    };
  }, [isFramed, initial.embedSource, initial.parentOrigin, initial.hostPath, refOrigin]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(snippetCode);
      setCopied(true);
      if (!studioTrackerRef.current) {
        studioTrackerRef.current = createMindWaveAnalyticsTracker(analyticsContext);
      }
      studioTrackerRef.current.track('mindwave_snippet_copied', {
        source: 'embed_studio_page',
        presetId: playerState.presetId || initial.config.presetId,
        visualId: playerState.visualId || initial.config.visualId,
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [snippetCode, analyticsContext, playerState.presetId, playerState.visualId, initial.config.presetId, initial.config.visualId]);

  if (isOriginBlocked) {
    return (
      <div
        data-testid="mindwave-embed-origin-blocked"
        className="w-screen h-screen flex items-center justify-center bg-slate-950 text-white p-6"
      >
        <div className="max-w-md rounded-2xl border border-rose-500/40 bg-slate-900/90 p-5 text-center space-y-2 shadow-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-rose-400 font-bold">
            Domain Lock Active • Origin Blocked
          </div>
          <h2 className="text-base font-bold text-white">Unauthorized Embed Domain</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            This embedded MindWave player is security-locked to authorized host domains and cannot be loaded from an unapproved origin.
          </p>
        </div>
      </div>
    );
  }

  // Framed iframe mode (controlled by public/mindwave-embed.js)
  if (isFramed) {
    return (
      <div className="w-screen h-screen overflow-hidden bg-[#060b16]">
        <MindWaveEmbedWindow
          windowMode={windowMode}
          onWindowModeChange={handleWindowModeChange}
          embedded={true}
          initialConfig={initial.config}
          position={initial.config.position}
          bottomOffset={initial.config.bottomOffset}
          onStateChange={setPlayerState}
          onEmitBridgeEvent={emitBridgeEvent}
          commandRef={commandRef}
          analyticsContext={analyticsContext}
        />
      </div>
    );
  }

  // Direct standalone preview stage (/embed/mindwave)
  return (
    <div className="min-h-screen w-full bg-[#050914] text-white relative overflow-hidden">
      {/* Subtle ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(34,211,238,0.18), transparent 45%), radial-gradient(circle at 80% 75%, rgba(168,85,247,0.16), transparent 45%)',
        }}
      />

      <main className="relative z-10 max-w-5xl mx-auto px-5 py-10 sm:py-14 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl border border-cyan-400/40 bg-slate-950/80 p-1.5 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.2)]">
              <img
                src="/mindwave-logo-clean.png"
                alt="MindWave"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                <Sparkles className="w-3 h-3" />
                Embeddable Binaural Player
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                MindWave Embed Studio
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleWindowModeChange('minimized')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                windowMode === 'minimized'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Minus className="w-3.5 h-3.5" />
              Logo
            </button>
            <button
              type="button"
              onClick={() => handleWindowModeChange('compact')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                windowMode === 'compact'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Compact
            </button>
            <button
              type="button"
              onClick={() => handleWindowModeChange('fullscreen')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                windowMode === 'fullscreen'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Fullscreen
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 lg:col-start-6 space-y-5">
            <section className="rounded-2xl border border-white/10 bg-slate-950/70 backdrop-blur-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-teal-400" />
                  <h2 className="text-sm font-bold text-white">Drop-In Embed Snippet</h2>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold cursor-pointer transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Script'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Start Mode</span>
                  <select
                    value={snippetDefaultMode}
                    onChange={(e) => setSnippetDefaultMode(e.target.value)}
                    className="w-full rounded-lg bg-slate-900 border border-white/15 px-2 py-1.5 text-slate-100"
                  >
                    <option value="minimized">Logo (Minimized)</option>
                    <option value="compact">Compact Window</option>
                    <option value="fullscreen">Fullscreen</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Corner</span>
                  <select
                    value={snippetPosition}
                    onChange={(e) => setSnippetPosition(e.target.value)}
                    className="w-full rounded-lg bg-slate-900 border border-white/15 px-2 py-1.5 text-slate-100"
                  >
                    <option value="bottom-left">Bottom Left</option>
                    <option value="bottom-right">Bottom Right</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Preset</span>
                  <select
                    value={playerState.presetId || initial.config.presetId}
                    onChange={(e) => commandRef.current?.applyPreset?.(e.target.value, false)}
                    className="w-full rounded-lg bg-slate-900 border border-white/15 px-2 py-1.5 text-slate-100"
                  >
                    {MINDWAVE_TOP_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Visual</span>
                  <select
                    value={playerState.visualId || initial.config.visualId}
                    onChange={(e) => commandRef.current?.setVisual?.(e.target.value)}
                    className="w-full rounded-lg bg-slate-900 border border-white/15 px-2 py-1.5 text-slate-100"
                  >
                    {MINDWAVE_TOP_VISUALS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <pre className="p-3.5 rounded-xl bg-black/70 border border-white/10 text-xs font-mono text-cyan-100 overflow-x-auto whitespace-pre">
                {snippetCode}
              </pre>

              <p className="text-xs text-slate-400 leading-relaxed">
                Audio runs seamlessly via pure Web Audio API with zero external MP3 dependencies and zero WebGL context conflicts. Minimize down to the MindWave logo, float as a compact window, or maximize to full-screen pure immersion without interrupting playback.
              </p>
            </section>
          </div>
        </div>
      </main>

      {/* Live interactive MindWave widget (audio engine stays mounted across all 3 states) */}
      <MindWaveLauncherButton
        windowMode={windowMode}
        isPlaying={playerState.isPlaying}
        activePreset={activePreset}
        accentColor={activePreset.accent}
        position={snippetPosition}
        bottomOffset={20}
        onClick={() => handleWindowModeChange('compact')}
        onTogglePlay={() => commandRef.current?.togglePlay?.()}
      />
      <MindWaveEmbedWindow
        windowMode={windowMode}
        onWindowModeChange={handleWindowModeChange}
        embedded={false}
        initialConfig={initial.config}
        position={snippetPosition}
        bottomOffset={20}
        onStateChange={setPlayerState}
        commandRef={commandRef}
        analyticsContext={analyticsContext}
      />
    </div>
  );
}
