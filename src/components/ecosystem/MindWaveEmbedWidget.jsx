import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Minus,
  Maximize2,
  Minimize2,
  ExternalLink,
  Code2,
  Check,
  Copy,
  Volume2,
  VolumeX,
  Headphones,
  Sparkles,
  Timer,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import {
  MINDWAVE_AUDIO_MODES,
  MINDWAVE_TIMER_OPTIONS,
  MINDWAVE_TOP_PRESETS,
  MINDWAVE_TOP_SOUNDSCAPES,
  MINDWAVE_TOP_VISUALS,
  formatSessionClock,
  generateMindWaveEmbedSnippet,
  getBrainwaveBandLabel,
  getMindWavePresetById,
  getMindWaveVisualById,
  resolveMindWaveEmbedConfig,
  sanitizeWindowMode,
} from '../../mindwave/embedPresets';
import { MindWaveEmbedAudioEngine } from '../../mindwave/embedAudioEngine';
import {
  createMindWaveVisualState,
  renderMindWaveVisualFrame,
} from '../../mindwave/embedVisualEngine';

function hexToRgba(hex, alpha) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(45, 212, 191, ${alpha})`;
  const n = parseInt(clean, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/**
 * Floating minimized MindWave Logo launcher (counterpart to MayaLauncherButton).
 * Audio stays running uninterrupted while minimized down to the MindWave logo.
 */
export function MindWaveLauncherButton({
  windowMode = 'minimized',
  isPlaying = false,
  activePreset = null,
  accentColor = '#2dd4bf',
  position = 'bottom-left',
  bottomOffset = 20,
  onClick,
  onTogglePlay,
  className = '',
  style = null,
}) {
  if (windowMode !== 'minimized') return null;

  const preset = activePreset || MINDWAVE_TOP_PRESETS[0];
  const color = accentColor || preset.accent || '#2dd4bf';
  const sideStyle = position === 'bottom-right' ? { right: '16px' } : { left: '16px' };

  return (
    <div
      style={{
        bottom: `${bottomOffset}px`,
        ...sideStyle,
        ...(style || {}),
      }}
      className={`fixed z-[94] max-w-[calc(100vw-24px)] flex items-center gap-1.5 ${className}`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label="Open MindWave Binaural Window"
        title="Open MindWave Binaural Player"
        style={{
          background: 'linear-gradient(135deg, rgba(7, 13, 27, 0.96), rgba(15, 32, 53, 0.94))',
          borderColor: hexToRgba(color, isPlaying ? 0.85 : 0.65),
          boxShadow: `0 10px 30px ${hexToRgba(color, isPlaying ? 0.38 : 0.25)}, 0 4px 16px rgba(2, 6, 23, 0.5)`,
        }}
        className="group flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full border backdrop-blur-xl text-white transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
      >
        <div className="relative w-10 h-10 shrink-0">
          <div
            style={{ borderColor: hexToRgba(color, 0.78) }}
            className="w-full h-full rounded-full overflow-hidden border bg-slate-950/90 shadow-inner flex items-center justify-center p-1"
          >
            <img
              src="/mindwave-logo-clean.png"
              alt="MindWave"
              className={`w-full h-full object-contain transition-transform duration-300 ${
                isPlaying ? 'scale-105' : 'group-hover:scale-105'
              }`}
            />
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
            {isPlaying && (
              <span
                style={{ backgroundColor: color }}
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              />
            )}
            <span
              style={{
                backgroundColor: isPlaying ? color : '#64748b',
                boxShadow: isPlaying ? `0 0 8px ${color}` : 'none',
              }}
              className="relative inline-flex rounded-full h-2.5 w-2.5 border border-[#070d1b]"
            />
          </span>
        </div>

        <div className="text-left leading-tight">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold tracking-tight">
            <span>MindWave</span>
            <Sparkles className="w-3 h-3 shrink-0" style={{ color }} />
          </div>
          <div
            style={{ color: hexToRgba(color, 0.92) }}
            className="text-[10px] font-mono whitespace-nowrap"
          >
            {isPlaying ? `${preset.beatHz} Hz • Playing` : 'Binaural • Soundscapes'}
          </div>
        </div>
      </button>

      {isPlaying && typeof onTogglePlay === 'function' && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
          aria-label="Pause MindWave audio"
          title="Pause audio"
          style={{
            borderColor: hexToRgba(color, 0.6),
            color,
          }}
          className="w-8 h-8 rounded-full bg-slate-950/90 border backdrop-blur-xl flex items-center justify-center shadow-lg hover:bg-slate-900 active:scale-95 transition-all cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/**
 * Interactive Embeddable MindWave Binaural Window.
 * Supports 3 window states: minimized (logo), compact (chatbot-sized), fullscreen.
 * Keeps the Web Audio engine mounted across all 3 states so audio never drops.
 */
export function MindWaveEmbedWindow({
  windowMode = 'compact',
  onWindowModeChange = null,
  embedded = false,
  initialConfig = null,
  position = 'bottom-left',
  bottomOffset = 20,
  onStateChange = null,
  onEmitBridgeEvent = null,
  commandRef = null,
}) {
  const cfg = useMemo(() => resolveMindWaveEmbedConfig(initialConfig || {}), [initialConfig]);
  const initialPreset = useMemo(() => getMindWavePresetById(cfg.presetId), [cfg.presetId]);

  const [activePresetId, setActivePresetId] = useState(initialPreset.id);
  const [visualId, setVisualId] = useState(cfg.visualId || initialPreset.visual);
  const [audioMode, setAudioMode] = useState(cfg.audioMode || initialPreset.audioMode);
  const [baseHz, setBaseHz] = useState(initialPreset.baseHz);
  const [beatHz, setBeatHz] = useState(initialPreset.beatHz);
  const [soundscapes, setSoundscapes] = useState(() => [...initialPreset.soundscapes]);
  const [masterVolume, setMasterVolume] = useState(0.72);
  const [beatsVolume, setBeatsVolume] = useState(initialPreset.beatsVolume ?? 0.4);
  const [atmosVolume, setAtmosVolume] = useState(initialPreset.atmosVolume ?? 0.55);
  const [beatSync, setBeatSync] = useState(cfg.beatSync !== false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showEmbedCode, setShowEmbedCode] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);

  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const visualStateRef = useRef(null);
  const preMuteVolumeRef = useRef(0.72);
  const onEmitRef = useRef(onEmitBridgeEvent);
  const onStateRef = useRef(onStateChange);
  const onModeChangeRef = useRef(onWindowModeChange);

  onEmitRef.current = onEmitBridgeEvent;
  onStateRef.current = onStateChange;
  onModeChangeRef.current = onWindowModeChange;

  const activePreset = useMemo(() => getMindWavePresetById(activePresetId), [activePresetId]);
  const accentColor = activePreset.accent || cfg.accentColor || '#2dd4bf';
  const bandLabel = useMemo(() => getBrainwaveBandLabel(beatHz), [beatHz]);
  const isFullscreen = windowMode === 'fullscreen';
  const isMinimized = windowMode === 'minimized';

  const embedSnippet = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://sentaient.com';
    return generateMindWaveEmbedSnippet(origin, {
      preset: activePresetId,
      visual: visualId,
      mode: 'minimized',
      position,
      accentColor,
    });
  }, [activePresetId, visualId, position, accentColor]);

  // Mount persistent Web Audio engine once
  useEffect(() => {
    const engine = new MindWaveEmbedAudioEngine({
      presetId: initialPreset.id,
      baseHz: initialPreset.baseHz,
      beatHz: initialPreset.beatHz,
      audioMode: cfg.audioMode || initialPreset.audioMode,
      soundscapes: initialPreset.soundscapes,
      masterVolume: 0.72,
      beatsVolume: initialPreset.beatsVolume ?? 0.4,
      atmosVolume: initialPreset.atmosVolume ?? 0.55,
      onExternalStop: () => {
        setIsPlaying(false);
      },
    });
    engineRef.current = engine;
    visualStateRef.current = createMindWaveVisualState();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Broadcast state changes upward (for launcher badge & host postMessage bridge)
  useEffect(() => {
    const snapshot = {
      isPlaying,
      presetId: activePresetId,
      presetLabel: activePreset.label,
      visualId,
      beatHz,
      baseHz,
      band: bandLabel,
      audioMode,
      soundscapes,
      masterVolume,
      windowMode,
    };
    onStateRef.current?.(snapshot);
    onEmitRef.current?.('mindwave:state', snapshot);
  }, [
    isPlaying,
    activePresetId,
    activePreset.label,
    visualId,
    beatHz,
    baseHz,
    bandLabel,
    audioMode,
    soundscapes,
    masterVolume,
    windowMode,
  ]);

  // Session clock & auto-stop timer
  useEffect(() => {
    if (!isPlaying) return undefined;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (timerMinutes > 0 && next >= timerMinutes * 60) {
          engineRef.current?.stop();
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, timerMinutes]);

  // High-DPI Canvas2D loop (pauses completely when minimized to save CPU)
  useEffect(() => {
    if (isMinimized) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let startTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(parent.clientWidth));
      const h = Math.max(1, Math.floor(parent.clientHeight));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

    const frame = (now) => {
      const width = canvas.clientWidth || 380;
      const height = canvas.clientHeight || 200;
      const timeSec = (now - startTime) / 1000;
      const level = engineRef.current ? engineRef.current.getLevel() : 0;
      renderMindWaveVisualFrame(ctx, width, height, {
        visualId,
        time: isPlaying ? timeSec : timeSec * 0.35,
        level: isPlaying ? level : 0.14,
        beatSync,
        accentColor,
        visualState: visualStateRef.current,
      });
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
    };
  }, [isMinimized, visualId, isPlaying, beatSync, accentColor, isFullscreen]);

  // Escape exits fullscreen gracefully back to compact window
  useEffect(() => {
    if (!isFullscreen) return undefined;
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape') {
        setHudHidden(false);
        onModeChangeRef.current?.('compact');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const setMode = useCallback((nextMode) => {
    const clean = sanitizeWindowMode(nextMode, 'compact');
    if (clean !== 'fullscreen') setHudHidden(false);
    setShowEmbedCode(false);
    onModeChangeRef.current?.(clean);
    onEmitRef.current?.('mindwave:mode-change', { mode: clean });
  }, []);

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
    } else {
      const started = engine.start();
      if (started) setIsPlaying(true);
    }
  }, [isPlaying]);

  const applyPreset = useCallback((presetId, autoStart = true) => {
    const preset = getMindWavePresetById(presetId);
    setActivePresetId(preset.id);
    setVisualId(preset.visual);
    setAudioMode(preset.audioMode);
    setBaseHz(preset.baseHz);
    setBeatHz(preset.beatHz);
    setSoundscapes([...preset.soundscapes]);
    setBeatsVolume(preset.beatsVolume ?? 0.4);
    setAtmosVolume(preset.atmosVolume ?? 0.55);

    const engine = engineRef.current;
    if (engine) {
      engine.setPreset(preset);
      if (autoStart) {
        const started = engine.start();
        if (started) setIsPlaying(true);
      }
    }
  }, []);

  const handleToggleSoundscape = useCallback((soundscapeId) => {
    setSoundscapes((prev) => {
      const exists = prev.includes(soundscapeId);
      const next = exists ? prev.filter((id) => id !== soundscapeId) : [...prev, soundscapeId];
      engineRef.current?.setSoundscapes(next);
      return next;
    });
  }, []);

  const handleAudioModeChange = useCallback((mode) => {
    setAudioMode(mode);
    engineRef.current?.setAudioMode(mode);
  }, []);

  const handleBeatHzChange = useCallback((nextBeat) => {
    const val = Number(nextBeat);
    setBeatHz(val);
    engineRef.current?.setFrequencies(undefined, val);
  }, []);

  const handleMasterVolumeChange = useCallback((nextVol) => {
    const val = Number(nextVol);
    setMasterVolume(val);
    setIsMuted(val <= 0.001);
    if (val > 0.001) preMuteVolumeRef.current = val;
    engineRef.current?.setMasterVolume(val);
  }, []);

  const handleToggleMute = useCallback(() => {
    if (isMuted || masterVolume <= 0.001) {
      const restored = preMuteVolumeRef.current > 0.05 ? preMuteVolumeRef.current : 0.72;
      handleMasterVolumeChange(restored);
    } else {
      preMuteVolumeRef.current = masterVolume;
      handleMasterVolumeChange(0);
    }
  }, [isMuted, masterVolume, handleMasterVolumeChange]);

  const handleBeatsVolumeChange = useCallback((nextVol) => {
    const val = Number(nextVol);
    setBeatsVolume(val);
    engineRef.current?.setBeatsVolume(val);
  }, []);

  const handleAtmosVolumeChange = useCallback((nextVol) => {
    const val = Number(nextVol);
    setAtmosVolume(val);
    engineRef.current?.setAtmosVolume(val);
  }, []);

  const handleCopySnippet = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      setCopiedSnippet(false);
    }
  }, [embedSnippet]);

  // Expose imperative API for postMessage bridge & parent React hosts
  useEffect(() => {
    if (!commandRef) return;
    commandRef.current = {
      togglePlay,
      applyPreset,
      setVisual: (id) => setVisualId(getMindWaveVisualById(id).id),
      setMasterVolume: handleMasterVolumeChange,
      setMode,
    };
  }, [commandRef, togglePlay, applyPreset, handleMasterVolumeChange, setMode]);

  const isHiddenInNativeMode = isMinimized && !embedded;

  const timerLabel =
    timerMinutes > 0
      ? `${formatSessionClock(Math.max(0, timerMinutes * 60 - elapsedSeconds))}`
      : formatSessionClock(elapsedSeconds);

  const wrapperClass = embedded
    ? 'relative w-full h-full flex flex-col overflow-hidden bg-[#060b16] text-white'
    : isFullscreen
    ? 'fixed inset-0 z-[130] w-screen h-[100dvh] flex flex-col overflow-hidden bg-[#060b16] text-white'
    : `fixed z-[125] flex flex-col overflow-hidden rounded-2xl border backdrop-blur-2xl bg-[#070d1b]/95 text-white shadow-[0_24px_70px_rgba(2,6,23,0.72)] w-[min(404px,calc(100vw-24px))] h-[min(590px,calc(100dvh-36px))]`;

  const wrapperStyle = isHiddenInNativeMode
    ? { display: 'none' }
    : embedded || isFullscreen
    ? undefined
    : {
        bottom: `${bottomOffset}px`,
        ...(position === 'bottom-right' ? { right: '16px' } : { left: '16px' }),
        borderColor: hexToRgba(accentColor, 0.45),
      };

  return (
    <div
      data-testid="mindwave-embed-window"
      data-window-mode={windowMode}
      aria-hidden={isHiddenInNativeMode || undefined}
      style={wrapperStyle}
      className={wrapperClass}
    >
      {/* Top Window Chrome */}
      {!(isFullscreen && hudHidden) && (
        <header
          style={{
            background: `linear-gradient(180deg, ${hexToRgba(accentColor, 0.16)}, rgba(7, 13, 27, 0.92))`,
            borderColor: 'rgba(255, 255, 255, 0.08)',
          }}
          className="shrink-0 z-20 flex items-center justify-between gap-2 px-3 py-2 border-b backdrop-blur-xl"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              style={{ borderColor: hexToRgba(accentColor, 0.7) }}
              className="w-7 h-7 rounded-full border bg-slate-950/90 flex items-center justify-center p-1 shrink-0"
            >
              <img
                src="/mindwave-logo-clean.png"
                alt="MindWave"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold tracking-tight text-white truncate">
                  MindWave
                </span>
                <span
                  style={{
                    backgroundColor: hexToRgba(accentColor, 0.18),
                    color: accentColor,
                    borderColor: hexToRgba(accentColor, 0.4),
                  }}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] font-mono font-bold whitespace-nowrap"
                >
                  <span
                    style={{ backgroundColor: isPlaying ? accentColor : '#64748b' }}
                    className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'animate-pulse' : ''}`}
                  />
                  {beatHz} Hz {bandLabel}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {activePreset.label} • {baseHz} Hz carrier
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowEmbedCode((v) => !v)}
              title="Copy embed code"
              aria-label="Copy MindWave embed code"
              className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                showEmbedCode
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>
            <a
              href="/mindwave"
              target="_blank"
              rel="noopener noreferrer"
              title="Open full MindWave Studio"
              aria-label="Open full MindWave Studio"
              className="p-1.5 rounded-lg border bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setMode('minimized')}
              title="Minimize to MindWave logo (audio keeps playing)"
              aria-label="Minimize MindWave window"
              className="p-1.5 rounded-lg border bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMode(isFullscreen ? 'compact' : 'fullscreen')}
              title={isFullscreen ? 'Restore compact window' : 'Maximize to full screen'}
              aria-label={isFullscreen ? 'Restore MindWave window' : 'Maximize MindWave to full screen'}
              className="p-1.5 rounded-lg border bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* Optional Embed Snippet Popover */}
      {showEmbedCode && (
        <div className="shrink-0 z-20 px-3 py-2.5 bg-slate-950/95 border-b border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-bold">
              Embed on Any Website
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopySnippet}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[10px] font-semibold cursor-pointer"
              >
                {copiedSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedSnippet ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => setShowEmbedCode(false)}
                aria-label="Close embed code"
                className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <pre className="p-2 rounded-lg bg-black/60 border border-white/10 text-[10px] font-mono text-slate-200 overflow-x-auto whitespace-pre">
            {embedSnippet}
          </pre>
        </div>
      )}

      {/* Visual Canvas Stage */}
      <div
        className={`relative overflow-hidden ${
          isFullscreen ? 'flex-1 min-h-0' : 'shrink-0 h-[196px]'
        }`}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060b16]/85 via-transparent to-[#060b16]/45" />

        {/* Fullscreen Show-HUD Toggle (only floats when HUD is hidden) */}
        {isFullscreen && hudHidden && (
          <button
            type="button"
            onClick={() => setHudHidden(false)}
            aria-label="Show controls"
            title="Show controls"
            className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/75 border border-white/15 text-[11px] font-medium text-slate-200 hover:bg-slate-900/90 backdrop-blur-md cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Show HUD</span>
          </button>
        )}

        {/* Top Visual Selector Pills */}
        {!(isFullscreen && hudHidden) && (
          <div className="absolute top-2 left-2 right-2 z-10 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {MINDWAVE_TOP_VISUALS.map((vis) => {
              const active = visualId === vis.id;
              return (
                <button
                  key={vis.id}
                  type="button"
                  onClick={() => setVisualId(vis.id)}
                  style={
                    active
                      ? {
                          backgroundColor: hexToRgba(accentColor, 0.28),
                          borderColor: hexToRgba(accentColor, 0.78),
                          color: '#ffffff',
                        }
                      : undefined
                  }
                  className={`shrink-0 px-2 py-1 rounded-full border text-[10px] font-semibold backdrop-blur-md transition-all cursor-pointer ${
                    active
                      ? ''
                      : 'bg-slate-950/55 border-white/15 text-slate-300 hover:text-white hover:bg-slate-900/75'
                  }`}
                >
                  {vis.shortLabel}
                </button>
              );
            })}
            <div className="shrink-0 ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setBeatSync((v) => !v)}
                title="Toggle beat-synchronized visuals"
                className={`shrink-0 px-2 py-1 rounded-full border text-[10px] font-mono backdrop-blur-md transition-all cursor-pointer ${
                  beatSync
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-slate-950/55 border-white/15 text-slate-400'
                }`}
              >
                Sync {beatSync ? 'ON' : 'OFF'}
              </button>
              {isFullscreen && (
                <button
                  type="button"
                  onClick={() => setHudHidden(true)}
                  aria-label="Hide controls"
                  title="Pure immersion (hide controls)"
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/70 border border-white/15 text-[10px] font-medium text-slate-200 hover:bg-slate-900/90 backdrop-blur-md cursor-pointer"
                >
                  <EyeOff className="w-3 h-3" />
                  <span>Immerse</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Center Play Orb & Live Timer */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 pointer-events-none">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause binaural audio' : 'Play binaural audio'}
            style={{
              backgroundColor: hexToRgba(accentColor, isPlaying ? 0.28 : 0.18),
              borderColor: hexToRgba(accentColor, 0.85),
              boxShadow: `0 0 ${isPlaying ? '34px' : '20px'} ${hexToRgba(accentColor, isPlaying ? 0.55 : 0.3)}`,
            }}
            className="pointer-events-auto w-14 h-14 rounded-full border-2 backdrop-blur-md flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-6 h-6" />
            ) : (
              <Play className="w-6 h-6 ml-0.5" />
            )}
          </button>
          <div className="flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-950/65 border border-white/10 backdrop-blur-md text-[10px] font-mono text-slate-200">
            <Timer className="w-3 h-3" style={{ color: accentColor }} />
            <span>{timerLabel}</span>
            <span className="text-slate-500">•</span>
            <Headphones className="w-3 h-3 text-slate-400" />
            <span>{audioMode === 'binaural' ? 'Stereo' : audioMode === 'isochronic' ? 'Speaker' : 'Mono'}</span>
          </div>
        </div>
      </div>

      {/* Control Deck (Compact Scrollable Tray / Fullscreen Glass Dock) */}
      {!(isFullscreen && hudHidden) && (
        <div
          className={`z-20 border-t border-white/10 bg-[#070d1b]/92 backdrop-blur-xl ${
            isFullscreen
              ? 'shrink-0 px-4 sm:px-6 py-3 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start max-h-[42vh] overflow-y-auto'
              : 'flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-3'
          }`}
        >
          {/* 1. Top Curated Presets */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Top Presets
              </h3>
              <span className="text-[9px] text-slate-500">One-tap play</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {MINDWAVE_TOP_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id, true)}
                    style={
                      active
                        ? {
                            backgroundColor: hexToRgba(preset.accent, 0.2),
                            borderColor: hexToRgba(preset.accent, 0.72),
                          }
                        : undefined
                    }
                    className={`text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'text-white shadow-sm'
                        : 'bg-white/[0.03] border-white/10 text-slate-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold truncate">{preset.label}</span>
                      <span
                        style={{ color: preset.accent }}
                        className="text-[9px] font-mono font-bold shrink-0"
                      >
                        {preset.beatHz}Hz
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">{preset.description}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Mixable Ambient Soundscapes */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Ambient Soundscapes
              </h3>
              <span className="text-[9px] text-slate-500">{soundscapes.length} active</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {MINDWAVE_TOP_SOUNDSCAPES.map((sc) => {
                const active = soundscapes.includes(sc.id);
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleToggleSoundscape(sc.id)}
                    style={
                      active
                        ? {
                            backgroundColor: hexToRgba(accentColor, 0.22),
                            borderColor: hexToRgba(accentColor, 0.7),
                            color: '#ffffff',
                          }
                        : undefined
                    }
                    className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold transition-all cursor-pointer truncate ${
                      active
                        ? ''
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    {sc.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Audio Mode Toggle */}
            <div className="flex items-center gap-1 pt-1">
              {MINDWAVE_AUDIO_MODES.map((m) => {
                const active = audioMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleAudioModeChange(m.id)}
                    className={`flex-1 py-1 rounded-lg border text-[10px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-white/15 border-white/35 text-white'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Mix Sliders & Session Timer */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  className="p-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                >
                  {isMuted || masterVolume <= 0.001 ? (
                    <VolumeX className="w-3 h-3 text-rose-300" />
                  ) : (
                    <Volume2 className="w-3 h-3" style={{ color: accentColor }} />
                  )}
                </button>
                <span>Master {Math.round(masterVolume * 100)}%</span>
              </div>
              <div className="flex items-center gap-1">
                {MINDWAVE_TIMER_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setTimerMinutes(mins);
                      setElapsedSeconds(0);
                    }}
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-mono cursor-pointer ${
                      timerMinutes === mins
                        ? 'bg-white/15 border-white/35 text-white'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {mins === 0 ? '∞' : `${mins}m`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="w-14 shrink-0">Master</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={masterVolume}
                  onChange={(e) => handleMasterVolumeChange(e.target.value)}
                  className="flex-1 accent-cyan-400 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="w-14 shrink-0">Beat Hz</span>
                <input
                  type="range"
                  min="1"
                  max="40"
                  step="0.5"
                  value={beatHz}
                  onChange={(e) => handleBeatHzChange(e.target.value)}
                  className="flex-1 accent-teal-400 cursor-pointer"
                />
                <span className="w-10 text-right font-mono text-slate-200">{beatHz}Hz</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span className="shrink-0">Beats</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={beatsVolume}
                    onChange={(e) => handleBeatsVolumeChange(e.target.value)}
                    className="w-full accent-indigo-400 cursor-pointer"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span className="shrink-0">Atmos</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={atmosVolume}
                    onChange={(e) => handleAtmosVolumeChange(e.target.value)}
                    className="w-full accent-purple-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/**
 * Reusable Drop-in React Mount for the Embeddable MindWave Binaural Window
 * (direct counterpart to SentaientMayaEmbed).
 */
export default function SentaientMindWaveEmbed({
  defaultMode = 'minimized',
  preset = 'deep-focus',
  visual = null,
  position = 'bottom-left',
  bottomOffset = 20,
  accentColor = null,
  onModeChange = null,
  onStateChange = null,
}) {
  const [windowMode, setWindowMode] = useState(() => sanitizeWindowMode(defaultMode, 'minimized'));
  const [playerState, setPlayerState] = useState({
    isPlaying: false,
    presetId: preset,
    beatHz: getMindWavePresetById(preset).beatHz,
  });
  const commandRef = useRef(null);

  const initialConfig = useMemo(
    () => ({
      preset,
      visual: visual || undefined,
      mode: windowMode,
      position,
      bottomOffset,
      accentColor: accentColor || undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preset, visual, position, bottomOffset, accentColor]
  );

  const handleModeChange = useCallback(
    (nextMode) => {
      const clean = sanitizeWindowMode(nextMode, 'minimized');
      setWindowMode(clean);
      onModeChange?.(clean);
    },
    [onModeChange]
  );

  const handleStateChange = useCallback(
    (snapshot) => {
      setPlayerState(snapshot);
      onStateChange?.(snapshot);
    },
    [onStateChange]
  );

  return (
    <>
      <MindWaveLauncherButton
        windowMode={windowMode}
        isPlaying={playerState.isPlaying}
        activePreset={getMindWavePresetById(playerState.presetId)}
        accentColor={accentColor || getMindWavePresetById(playerState.presetId).accent}
        position={position}
        bottomOffset={bottomOffset}
        onClick={() => handleModeChange('compact')}
        onTogglePlay={() => commandRef.current?.togglePlay?.()}
      />
      <MindWaveEmbedWindow
        windowMode={windowMode}
        onWindowModeChange={handleModeChange}
        embedded={false}
        initialConfig={initialConfig}
        position={position}
        bottomOffset={bottomOffset}
        onStateChange={handleStateChange}
        commandRef={commandRef}
      />
    </>
  );
}
