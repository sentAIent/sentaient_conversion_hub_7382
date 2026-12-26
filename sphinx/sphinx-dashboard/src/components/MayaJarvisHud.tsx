"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Maximize2,
  Minimize2,
  Radio,
  Sparkles,
  Bell,
  X,
  Compass,
  SlidersHorizontal,
  Play,
  Globe,
  BarChart3,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';
import {
  MAYA_VOICE_OPTIONS,
  MayaContext,
  MayaHudAction,
  MayaState,
  MayaVoiceId,
  mayaVoiceController,
  processMayaCommand,
} from '../lib/maya/mayaJarvisEngine';
import {
  sphinxChatbotAnalytics,
  SphinxChatbotAnalyticsSnapshot,
  SphinxChatbotId,
} from '../lib/analytics/sphinxChatbotAnalytics';
import { alertDispatchEngine, DispatchedAlertRecord } from '../lib/alerts/alertDispatchEngine';
import {
  MayaAvatar3DStage,
  MayaAvatarModelId,
  MayaAvatarPose,
  MayaAvatarRenderStyle,
} from './MayaAvatar3DStage';

interface MayaJarvisHudProps {
  isExpanded: boolean;
  onToggleExpand: (expanded: boolean) => void;
  context: MayaContext;
  onExecuteAction: (action: MayaHudAction) => void;
  incomingQuery?: string | null;
  onClearIncomingQuery?: () => void;
  hasElevationHeatmap?: boolean;
}

interface MayaMessage {
  id: string;
  sender: 'user' | 'maya';
  text: string;
  spokenText?: string;
  actions?: MayaHudAction[];
  sources?: string[];
  quickFollowups?: string[];
  timestamp: string;
}

interface MayaAvatarPrefs {
  avatarModel: MayaAvatarModelId;
  renderStyle: MayaAvatarRenderStyle;
  pose: MayaAvatarPose;
  outfitColor: string;
  hairColor: string;
  showGlasses: boolean;
}

const AVATAR_PREFS_KEY = 'sphinx_maya_avatar_prefs_v1';

const DEFAULT_AVATAR_PREFS: MayaAvatarPrefs = {
  avatarModel: 'maya',
  renderStyle: 'realistic',
  pose: 'relaxed',
  outfitColor: '#0ea5e9',
  hairColor: '#2b1b12',
  showGlasses: false,
};

const OUTFIT_SWATCHES = ['#0ea5e9', '#6366f1', '#10b981', '#e11d48', '#f59e0b', '#1e293b'];
const HAIR_SWATCHES = ['#2b1b12', '#111827', '#854d0e', '#b91c1c', '#d6d3d1', '#6366f1'];

const STATE_RING_COLORS: Record<MayaState, { primary: string; glow: string; label: string }> = {
  standby: { primary: '#22d3ee', glow: 'rgba(34, 211, 238, 0.45)', label: 'STANDBY' },
  listening: { primary: '#10b981', glow: 'rgba(16, 185, 129, 0.65)', label: 'LISTENING' },
  thinking: { primary: '#f59e0b', glow: 'rgba(245, 158, 11, 0.6)', label: 'ANALYZING' },
  speaking: { primary: '#818cf8', glow: 'rgba(129, 140, 248, 0.65)', label: 'SPEAKING' },
  alert: { primary: '#ef4444', glow: 'rgba(239, 68, 68, 0.75)', label: 'ALERT' },
};

const QUICK_COMMANDS = [
  'Full sitrep',
  '10-day weather',
  'Optimal sun window',
  'Emergency protocol',
  'Airspace watch',
  'Open alerts',
];

export const MayaJarvisHud: React.FC<MayaJarvisHudProps> = ({
  isExpanded,
  onToggleExpand,
  context,
  onExecuteAction,
  incomingQuery,
  onClearIncomingQuery,
  hasElevationHeatmap = false,
}) => {
  const [mayaState, setMayaState] = useState<MayaState>('standby');
  const [inputText, setInputText] = useState('');
  const [liveCaption, setLiveCaption] = useState<string | null>(null);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<MayaVoiceId>(() => mayaVoiceController.getVoice());
  const [ttsProviderLabel, setTtsProviderLabel] = useState<'neural' | 'browser'>(() =>
    mayaVoiceController.getActiveProvider()
  );
  const [audioBars, setAudioBars] = useState<number[]>([0.15, 0.25, 0.35, 0.25, 0.15]);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [showAnalyticsPanel, setShowAnalyticsPanel] = useState(false);
  const [analyticsSnapshot, setAnalyticsSnapshot] = useState<SphinxChatbotAnalyticsSnapshot>(() =>
    sphinxChatbotAnalytics.getSnapshot()
  );
  const [copiedReport, setCopiedReport] = useState(false);
  const [deepResearchEnabled, setDeepResearchEnabled] = useState(false);
  const [isWideConsole, setIsWideConsole] = useState(false);
  const [avatarPrefs, setAvatarPrefs] = useState<MayaAvatarPrefs>(() => {
    if (typeof window === 'undefined') return DEFAULT_AVATAR_PREFS;
    try {
      const raw = window.localStorage.getItem(AVATAR_PREFS_KEY);
      if (raw) return { ...DEFAULT_AVATAR_PREFS, ...JSON.parse(raw) };
    } catch {}
    return DEFAULT_AVATAR_PREFS;
  });

  const [messages, setMessages] = useState<MayaMessage[]>([
    {
      id: 'maya-init',
      sender: 'maya',
      text: 'Maya 3D Autonomous Co-Pilot online with neural voice & deep intelligence. Say **"Hey Maya"**, hold **Mic**, or ask *"10-day weather"*, *"Optimal sun window"*, *"Emergency protocol"*, or any research question.',
      spokenText: 'Maya co-pilot online. Ask me about sector intel, forecasts, sun windows, or autonomous protocols.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const wakeRecognitionRef = useRef<any>(null);
  const contextRef = useRef(context);
  const wasExpandedRef = useRef(false);
  const captionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sphinxChatbotAnalytics.init({ appId: 'sphinx' });
    sphinxChatbotAnalytics.attachMayaConciergeBridge();
    setAnalyticsSnapshot(sphinxChatbotAnalytics.getSnapshot());
    return sphinxChatbotAnalytics.subscribe((snap) => setAnalyticsSnapshot(snap));
  }, []);

  useEffect(() => {
    if (isExpanded && !wasExpandedRef.current) {
      sphinxChatbotAnalytics.trackOpen('maya_3d_copilot', {
        city: contextRef.current.city || null,
        unreadAlerts: contextRef.current.unreadAlerts,
      });
    } else if (!isExpanded && wasExpandedRef.current) {
      sphinxChatbotAnalytics.trackClose('maya_3d_copilot');
    }
    wasExpandedRef.current = isExpanded;
  }, [isExpanded]);

  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setSpeechSupported(Boolean(SR));
    }
  }, []);

  useEffect(() => {
    const unsubStatus = mayaVoiceController.subscribeStatus(() => {
      setSelectedVoice(mayaVoiceController.getVoice());
      setTtsProviderLabel(mayaVoiceController.getActiveProvider());
    });
    const unsubLevel = mayaVoiceController.subscribeAudioLevel((lvl) => {
      setAudioBars([
        Math.max(0.15, Math.min(1, lvl * 0.7)),
        Math.max(0.15, Math.min(1, lvl * 1.1)),
        Math.max(0.15, Math.min(1, lvl * 1.35)),
        Math.max(0.15, Math.min(1, lvl * 1.05)),
        Math.max(0.15, Math.min(1, lvl * 0.75)),
      ]);
    });
    return () => {
      unsubStatus();
      unsubLevel();
    };
  }, []);

  const updateAvatarPrefs = (patch: Partial<MayaAvatarPrefs>) => {
    setAvatarPrefs((prev) => {
      const next = { ...prev, ...patch };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(AVATAR_PREFS_KEY, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  };

  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isExpanded]);

  const showTempCaption = useCallback((text: string, durationMs = 6500) => {
    setLiveCaption(text);
    if (captionTimerRef.current) clearTimeout(captionTimerRef.current);
    captionTimerRef.current = setTimeout(() => {
      setLiveCaption(null);
    }, durationMs);
  }, []);

  const executeTrackedAction = useCallback(
    (act: MayaHudAction) => {
      try {
        onExecuteAction(act);
        sphinxChatbotAnalytics.trackActionExecuted('maya_3d_copilot', {
          actionType: act.type,
          ok: true,
        });
      } catch (err: any) {
        sphinxChatbotAnalytics.trackActionExecuted('maya_3d_copilot', {
          actionType: act.type,
          ok: false,
          error: err?.message || 'Action failed',
        });
      }
    },
    [onExecuteAction]
  );

  const submitCommand = useCallback(
    async (rawCmd: string, inputMethod: 'text' | 'voice' | 'quick_prompt' | 'incoming' = 'text') => {
      const clean = rawCmd.trim();
      if (!clean) return;

      const userMsg: MayaMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: clean,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev.slice(-30), userMsg]);
      setMayaState('thinking');

      sphinxChatbotAnalytics.trackQuery('maya_3d_copilot', {
        query: clean,
        mode: deepResearchEnabled ? 'deep_research' : 'standard',
        deepResearch: deepResearchEnabled,
        inputMethod,
      });
      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

      try {
        const resp = await processMayaCommand(clean, contextRef.current, {
          deepResearch: deepResearchEnabled,
        });
        const elapsedMs = Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt));
        const mayaMsg: MayaMessage = {
          id: `m-${Date.now()}`,
          sender: 'maya',
          text: resp.text,
          spokenText: resp.spokenText,
          actions: resp.actions,
          sources: resp.sources,
          quickFollowups: resp.quickFollowups,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev.slice(-30), mayaMsg]);

        resp.actions.forEach((act) => executeTrackedAction(act));

        sphinxChatbotAnalytics.trackTurnCompleted('maya_3d_copilot', {
          latencyMs: elapsedMs,
          success: true,
          mode: resp.isDeepIntel ? 'deep_research' : 'standard',
          modelUsed: resp.isDeepIntel ? 'sphinx-deep-intel' : 'maya-jarvis-engine',
          sourcesCount: resp.sources?.length || 0,
          actionsCount: resp.actions?.length || 0,
          actionTypes: resp.actions.map((a) => a.type),
          voiceSpoken: !isVoiceMuted,
          deepResearch: Boolean(resp.isDeepIntel || deepResearchEnabled),
        });

        showTempCaption(resp.spokenText, 8000);
        if (!isVoiceMuted) {
          mayaVoiceController.speak(resp.spokenText, {
            onStart: () => {
              setMayaState('speaking');
              sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'tts_start', { voice: selectedVoice });
            },
            onEnd: () => {
              setMayaState('standby');
              sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'tts_end', { voice: selectedVoice });
            },
          });
        } else {
          setMayaState('standby');
        }
      } catch (err: any) {
        const elapsedMs = Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt));
        const errText = `Command fault: ${err?.message || 'Unable to execute tactical query.'}`;
        sphinxChatbotAnalytics.trackTurnCompleted('maya_3d_copilot', {
          latencyMs: elapsedMs,
          success: false,
          mode: deepResearchEnabled ? 'deep_research' : 'standard',
        });
        sphinxChatbotAnalytics.trackError('maya_3d_copilot', {
          type: 'maya_command_fault',
          message: err?.message || 'Unable to execute tactical query.',
          stage: 'submitCommand',
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `m-err-${Date.now()}`,
            sender: 'maya',
            text: errText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        showTempCaption(errText, 5000);
        setMayaState('standby');
      }
    },
    [deepResearchEnabled, isVoiceMuted, executeTrackedAction, showTempCaption, selectedVoice]
  );

  // Incoming contextual prompt (e.g. "Ask Maya" clicked on alert banner)
  useEffect(() => {
    if (incomingQuery && incomingQuery.trim()) {
      const q = incomingQuery;
      onClearIncomingQuery?.();
      onToggleExpand(true);
      submitCommand(q, 'incoming');
    }
  }, [incomingQuery, onClearIncomingQuery, onToggleExpand, submitCommand]);

  // Ctrl+J / Cmd+J global HUD shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        onToggleExpand(!isExpanded);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded, onToggleExpand]);

  // Subscribe to Maya Voice Alert dispatches for automatic autonomous briefings
  useEffect(() => {
    return alertDispatchEngine.subscribeMayaVoice((record: DispatchedAlertRecord) => {
      const distText =
        record.distanceMeters >= 1000
          ? `${(record.distanceMeters / 1000).toFixed(1)} kilometers`
          : `${Math.round(record.distanceMeters)} meters`;
      const isWeatherUpdate = record.category === 'weather_update';
      const isSunWindow = record.category === 'optimal_sun_window';
      const prefix = isWeatherUpdate
        ? 'Weather update.'
        : isSunWindow
          ? 'Solar reminder.'
          : record.severity === 'critical'
            ? 'Critical perimeter alert.'
            : 'Tactical advisory.';
      const chatIcon = isWeatherUpdate ? '🌤️' : isSunWindow ? '☀️' : '🚨';
      const spoken = `${prefix} ${record.title}. ${record.distanceMeters > 0 ? `${distText} away. ` : ''}${record.description}`;

      setMayaState(isWeatherUpdate || isSunWindow ? 'speaking' : 'alert');
      showTempCaption(`${isWeatherUpdate ? 'WEATHER' : isSunWindow ? 'SOLAR' : 'ALERT'}: ${record.title}`, 9000);
      setMessages((prev) => [
        ...prev.slice(-30),
        {
          id: `maya-alert-${record.id}-${Date.now()}`,
          sender: 'maya',
          text: `${chatIcon} **${record.title}** (${record.severity.toUpperCase()}): ${record.description}`,
          spokenText: spoken,
          actions: record.targetCoords
            ? [
                {
                  type: 'FLY_TO',
                  payload: { lat: record.targetCoords.lat, lon: record.targetCoords.lng, zoom: 14, label: record.title },
                },
              ]
            : undefined,
          timestamp: new Date(record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      if (!isVoiceMuted) {
        mayaVoiceController.speak(spoken, {
          priority: !isWeatherUpdate,
          onStart: () => setMayaState(isWeatherUpdate || isSunWindow ? 'speaking' : 'alert'),
          onEnd: () => setMayaState('standby'),
        });
      } else {
        setTimeout(() => setMayaState('standby'), 4000);
      }
    });
  }, [isVoiceMuted, showTempCaption]);

  // Single-shot Push-to-Talk microphone
  const togglePushToTalk = () => {
    if (typeof window === 'undefined') return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      showTempCaption('Voice recognition unavailable in this browser. Use text input.', 4000);
      return;
    }

    if (mayaState === 'listening' && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setMayaState('standby');
      return;
    }

    mayaVoiceController.stop();
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    setMayaState('listening');
    sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'mic_start');
    showTempCaption('Listening...', 10000);

    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join(' ')
        .trim();
      if (transcript) showTempCaption(`"${transcript}"`, 4000);
      if (event.results[event.results.length - 1]?.isFinal && transcript) {
        sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'mic_transcript', { length: transcript.length });
        submitCommand(transcript, 'voice');
      }
    };
    rec.onerror = () => setMayaState('standby');
    rec.onend = () => {
      setMayaState((prev) => (prev === 'listening' ? 'standby' : prev));
    };
    try {
      rec.start();
    } catch {
      setMayaState('standby');
    }
  };

  // Optional Hands-Free Wake Word ("Hey Maya") listener
  useEffect(() => {
    if (!wakeWordEnabled || typeof window === 'undefined') {
      if (wakeRecognitionRef.current) {
        try {
          wakeRecognitionRef.current.stop();
        } catch {}
        wakeRecognitionRef.current = null;
      }
      return;
    }

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setWakeWordEnabled(false);
      return;
    }

    let cancelled = false;
    const rec = new SR();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = false;
    wakeRecognitionRef.current = rec;

    rec.onresult = (event: any) => {
      const last = event.results[event.results.length - 1];
      if (!last?.isFinal) return;
      const transcript = String(last[0]?.transcript || '').trim();
      const wakeMatch = transcript.match(/\b(?:hey\s+maya|maya)\b[,:\s]*(.*)/i);
      if (wakeMatch) {
        const commandPart = (wakeMatch[1] || '').trim() || 'Full sitrep';
        sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'wake_word');
        submitCommand(commandPart, 'voice');
      }
    };
    rec.onend = () => {
      if (!cancelled && wakeWordEnabled) {
        try {
          setTimeout(() => !cancelled && rec.start(), 400);
        } catch {}
      }
    };

    try {
      rec.start();
    } catch {}

    return () => {
      cancelled = true;
      try {
        rec.stop();
      } catch {}
    };
  }, [wakeWordEnabled, submitCommand]);

  const handleToggleMute = () => {
    const next = !isVoiceMuted;
    setIsVoiceMuted(next);
    mayaVoiceController.setMuted(next);
    sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'mute_toggle', { muted: next });
  };

  const ringStyle = STATE_RING_COLORS[mayaState];
  const armedCount = Object.values(alertDispatchEngine.getPreferences().channels).filter((c) => c.enabled).length;

  if (!isExpanded && !liveCaption) {
    return null;
  }

  return (
    <div
      data-testid="maya-jarvis-hud"
      className={`fixed ${
        hasElevationHeatmap ? 'bottom-[132px] sm:bottom-[136px]' : 'bottom-16'
      } right-3 sm:right-5 z-[65] flex flex-col items-end gap-2 pointer-events-none font-mono`}
    >
      {/* Floating Maya Live Subtitle Caption */}
      {liveCaption && (
        <div
          className="pointer-events-auto max-w-[min(430px,calc(100vw-24px))] px-3.5 py-2 rounded-xl bg-black/88 border backdrop-blur-xl text-xs shadow-2xl"
          style={{ borderColor: ringStyle.primary, boxShadow: `0 0 22px ${ringStyle.glow}` }}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: ringStyle.primary }}>
              MAYA // {ringStyle.label}
            </span>
            <button
              type="button"
              onClick={() => setLiveCaption(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X size={11} />
            </button>
          </div>
          <p className="text-slate-100 leading-snug">{liveCaption}</p>
        </div>
      )}

      {/* Expanded Embedded 3D Maya Avatar Chatbot */}
      {isExpanded && (
        <div
          className={`pointer-events-auto ${
            isWideConsole ? 'w-[min(580px,calc(100vw-24px))]' : 'w-[min(450px,calc(100vw-24px))]'
          } h-[min(640px,calc(100vh-160px))] bg-[#040914]/95 border rounded-2xl backdrop-blur-2xl shadow-2xl flex flex-col overflow-hidden text-xs transition-all duration-200`}
          style={{ borderColor: ringStyle.primary, boxShadow: `0 0 40px ${ringStyle.glow}` }}
        >
          {/* Header */}
          <div className="px-3.5 py-2.5 bg-gradient-to-r from-cyan-950/75 via-[#050a18] to-indigo-950/75 border-b border-cyan-800/50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles size={15} style={{ color: ringStyle.primary }} />
              <div>
                <div className="font-bold text-white tracking-wider flex items-center gap-2">
                  <span>MAYA 3D CO-PILOT</span>
                  <span
                    className="text-[9px] px-1.5 py-0.2 rounded border uppercase font-bold"
                    style={{ color: ringStyle.primary, borderColor: ringStyle.primary }}
                  >
                    {ringStyle.label}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                  <span>{ttsProviderLabel === 'neural' ? 'Neural HD Voice' : 'Browser Voice'}</span>
                  <span>•</span>
                  <span>Ctrl+J</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDeepResearchEnabled((v) => !v)}
                className={`px-2 py-1 rounded-lg border cursor-pointer transition-colors text-[10px] font-bold flex items-center gap-1 ${
                  deepResearchEnabled
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300'
                }`}
                title="Toggle Deep Research & Live Citation Synthesis"
              >
                <Globe size={11} />
                <span>DEEP</span>
              </button>
              <button
                type="button"
                onClick={() => setIsWideConsole((v) => !v)}
                className="hidden sm:inline-flex p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                title={isWideConsole ? 'Compact Console Width' : 'Wide Console Width'}
              >
                {isWideConsole ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAnalyticsPanel((v) => !v);
                  setShowCustomize(false);
                  setAnalyticsSnapshot(sphinxChatbotAnalytics.getSnapshot());
                }}
                data-testid="maya-btn-analytics"
                className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                  showAnalyticsPanel
                    ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                    : 'bg-white/5 border-transparent hover:bg-white/10 text-slate-300'
                }`}
                title="View Embedded Chatbot Analytics"
              >
                <BarChart3 size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCustomize((v) => !v);
                  setShowAnalyticsPanel(false);
                }}
                className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                  showCustomize
                    ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                    : 'bg-white/5 border-transparent hover:bg-white/10 text-slate-300'
                }`}
                title="Customize Maya Avatar, Voice, Pose & Outfit"
              >
                <SlidersHorizontal size={14} />
              </button>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() => setWakeWordEnabled((v) => !v)}
                  className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                    wakeWordEnabled
                      ? 'bg-indigo-600 border-indigo-400 text-white animate-pulse'
                      : 'bg-white/5 border-transparent hover:bg-white/10 text-slate-300'
                  }`}
                  title={wakeWordEnabled ? 'Hands-Free "Hey Maya" ACTIVE' : 'Arm Hands-Free "Hey Maya"'}
                >
                  <Radio size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleMute}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                title={isVoiceMuted ? 'Unmute Maya Voice' : 'Mute Maya Voice'}
              >
                {isVoiceMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <button
                type="button"
                onClick={() => onToggleExpand(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                title="Dock Maya"
              >
                <Minimize2 size={14} />
              </button>
            </div>
          </div>

          {/* Interactive 3D Maya Avatar Viewport */}
          <div className="relative h-[205px] w-full shrink-0 bg-[radial-gradient(ellipse_at_center,rgba(14,165,233,0.22),rgba(4,9,20,0.98)_72%)] border-b border-cyan-900/50 overflow-hidden">
            <MayaAvatar3DStage
              mayaState={mayaState}
              avatarModel={avatarPrefs.avatarModel}
              renderStyle={avatarPrefs.renderStyle}
              pose={avatarPrefs.pose}
              outfitColor={avatarPrefs.outfitColor}
              hairColor={avatarPrefs.hairColor}
              showGlasses={avatarPrefs.showGlasses}
            />

            {/* Voice Selector + Audio Level Pill Overlay */}
            <div className="absolute top-2 left-2.5 flex items-center gap-1.5 bg-black/70 border border-white/10 rounded-lg px-2 py-1 backdrop-blur-md">
              <select
                value={selectedVoice}
                onChange={(e) => {
                  const nextVoice = e.target.value as MayaVoiceId;
                  mayaVoiceController.setVoice(nextVoice);
                  sphinxChatbotAnalytics.trackVoiceEvent('maya_3d_copilot', 'voice_changed', { voice: nextVoice });
                }}
                className="bg-transparent text-[10px] font-bold text-cyan-200 outline-none cursor-pointer"
                title="Select Maya Neural Voice"
              >
                {MAYA_VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Live Vocal Equalizer & Style Quick Pill */}
            <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
              <div className="flex items-end gap-0.5 h-4 px-2 py-1 rounded bg-black/65 border border-white/10">
                {audioBars.map((bar, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full transition-all duration-75"
                    style={{
                      height: `${Math.round(bar * 12)}px`,
                      backgroundColor: ringStyle.primary,
                    }}
                  />
                ))}
              </div>
              <div className="pointer-events-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateAvatarPrefs({
                      renderStyle: avatarPrefs.renderStyle === 'realistic' ? 'hologram' : 'realistic',
                    })
                  }
                  className="px-2 py-0.5 rounded bg-black/70 hover:bg-cyan-950/90 border border-white/15 text-[9px] font-bold text-cyan-200 cursor-pointer"
                >
                  {avatarPrefs.renderStyle === 'realistic' ? '3D HUMAN' : 'HOLOGRAM'}
                </button>
              </div>
            </div>
          </div>

          {/* Inline Live Embedded Chatbot Analytics Panel */}
          {showAnalyticsPanel && (
            <div
              data-testid="maya-analytics-panel"
              className="p-3 bg-slate-950/95 border-b border-emerald-500/40 space-y-2 text-[10px] shrink-0 max-h-[270px] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <BarChart3 size={12} />
                  <span>Embedded Chatbot Analytics</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        navigator.clipboard?.writeText(sphinxChatbotAnalytics.exportReport());
                        setCopiedReport(true);
                        setTimeout(() => setCopiedReport(false), 1500);
                      } catch {}
                    }}
                    className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-bold flex items-center gap-1 cursor-pointer"
                    title="Copy JSON Analytics Report"
                  >
                    {copiedReport ? <Check size={10} className="text-emerald-300" /> : <Copy size={10} />}
                    <span>{copiedReport ? 'Copied' : 'JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sphinxChatbotAnalytics.reset();
                      setAnalyticsSnapshot(sphinxChatbotAnalytics.getSnapshot());
                    }}
                    className="px-1.5 py-0.5 rounded bg-red-950/70 hover:bg-red-900 border border-red-500/40 text-red-200 font-bold flex items-center gap-1 cursor-pointer"
                    title="Reset Local Analytics Stats"
                  >
                    <RotateCcw size={10} />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">OPENS</div>
                  <div className="text-sm font-bold text-white">{analyticsSnapshot.totals.opens}</div>
                </div>
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">QUERIES</div>
                  <div className="text-sm font-bold text-cyan-300">{analyticsSnapshot.totals.queries}</div>
                </div>
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">AVG LAT</div>
                  <div className="text-sm font-bold text-amber-300">{analyticsSnapshot.totals.avgLatencyMs}ms</div>
                </div>
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">DWELL</div>
                  <div className="text-sm font-bold text-emerald-300">{analyticsSnapshot.totals.totalDwellSeconds}s</div>
                </div>
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">TURNS</div>
                  <div className="text-sm font-bold text-white">{analyticsSnapshot.totals.completedTurns}</div>
                </div>
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">VOICE</div>
                  <div className="text-sm font-bold text-indigo-300">{analyticsSnapshot.totals.ttsSpokenCount}</div>
                </div>
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">ACTIONS</div>
                  <div className="text-sm font-bold text-sky-300">{analyticsSnapshot.totals.actionsExecuted}</div>
                </div>
                <div className="p-1.5 rounded bg-white/5 border border-white/10">
                  <div className="text-[8px] text-slate-400">ERRORS</div>
                  <div className={`text-sm font-bold ${analyticsSnapshot.totals.errors > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {analyticsSnapshot.totals.errors}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: 'maya_concierge_embed', label: 'Maya Concierge Embed' },
                  { id: 'maya_3d_copilot', label: 'Maya 3D Co-Pilot' },
                  { id: 'sphinx_tactical_ai', label: 'SPHINX Tactical AI' },
                  { id: 'sphinx_embed_widget', label: 'SPHINX Embed Widget' },
                ] as Array<{ id: SphinxChatbotId; label: string }>).map((entry) => {
                  const b = analyticsSnapshot.bots[entry.id];
                  return (
                    <div key={entry.id} className="p-1.5 rounded bg-black/50 border border-slate-800 space-y-0.5">
                      <div className="font-bold text-slate-200 truncate text-[9px]">{entry.label}</div>
                      <div className="text-[9px] text-slate-400 flex justify-between">
                        <span>{b.queries}q / {b.completedTurns}t</span>
                        <span>{b.actionsExecuted}act • {b.totalDwellSeconds}s</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {analyticsSnapshot.recentEvents.length > 0 && (
                <div className="pt-1 border-t border-slate-800 space-y-0.5">
                  <div className="text-[8px] uppercase text-slate-400 font-bold">Recent Tracked Events</div>
                  {analyticsSnapshot.recentEvents.slice(0, 4).map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between gap-2 text-[9px] text-slate-300">
                      <span className="truncate">
                        <strong className="text-cyan-300">{ev.eventName}</strong> • {ev.botId.replace(/_/g, ' ')}
                      </span>
                      <span className="text-slate-500 shrink-0">
                        {ev.latencyMs !== undefined ? `${ev.latencyMs}ms` : new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Inline Avatar & Voice Customizer (ZERO Sliders) */}
          {showCustomize && (
            <div className="p-3 bg-slate-950/95 border-b border-cyan-800/50 space-y-2 text-[10px] shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-400 font-bold uppercase">Avatar:</span>
                <div className="flex gap-1">
                  {([
                    { id: 'maya', label: 'Maya' },
                    { id: 'michelle', label: 'Michelle' },
                    { id: 'marcus', label: 'Marcus' },
                  ] as const).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateAvatarPrefs({ avatarModel: m.id })}
                      className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                        avatarPrefs.avatarModel === m.id
                          ? 'bg-cyan-500 text-black border-cyan-300'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-400 font-bold uppercase">Pose:</span>
                <div className="flex gap-1">
                  {(['relaxed', 'briefing', 'confident', 'wave'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updateAvatarPrefs({ pose: p })}
                      className={`px-2 py-0.5 rounded border font-bold capitalize cursor-pointer ${
                        avatarPrefs.pose === p
                          ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 font-bold uppercase">Outfit:</span>
                <div className="flex items-center gap-1.5">
                  {OUTFIT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateAvatarPrefs({ outfitColor: hex })}
                      style={{ backgroundColor: hex }}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        avatarPrefs.outfitColor === hex ? 'ring-2 ring-white scale-110' : 'border-slate-600'
                      }`}
                    />
                  ))}
                  <span className="text-slate-600 mx-1">|</span>
                  <span className="text-slate-400 font-bold uppercase">Hair:</span>
                  {HAIR_SWATCHES.slice(0, 4).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateAvatarPrefs({ hairColor: hex })}
                      style={{ backgroundColor: hex }}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        avatarPrefs.hairColor === hex ? 'ring-2 ring-white scale-110' : 'border-slate-600'
                      }`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => updateAvatarPrefs({ showGlasses: !avatarPrefs.showGlasses })}
                    className={`ml-1 px-1.5 py-0.5 rounded border font-bold cursor-pointer ${
                      avatarPrefs.showGlasses
                        ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Glasses
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Live HUD Telemetry Strip */}
          <div className="px-3.5 py-1.5 bg-black/60 border-b border-slate-800/80 grid grid-cols-3 gap-2 text-[10px] shrink-0">
            <div>
              <span className="text-slate-500 block">SECTOR</span>
              <span className="text-cyan-300 font-bold truncate block">
                {context.city || `${context.center.lat.toFixed(2)}, ${context.center.lon.toFixed(2)}`}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">TRACKS</span>
              <span className="text-white font-bold">
                {context.layerCounts.aircraft} AIR / {context.layerCounts.wildfires} FIRE
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">SENTINEL</span>
              <span className={context.unreadAlerts > 0 ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
                {context.unreadAlerts} UNREAD ({armedCount} CH)
              </span>
            </div>
          </div>

          {/* Quick Command Chips */}
          <div className="px-3 py-1.5 border-b border-slate-800/70 flex flex-wrap gap-1 bg-slate-950/60 shrink-0">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => {
                  sphinxChatbotAnalytics.trackPromptSelected('maya_3d_copilot', {
                    label: cmd,
                    query: cmd,
                    isDeepResearch: deepResearchEnabled,
                  });
                  submitCommand(cmd, 'quick_prompt');
                }}
                className="px-2 py-0.5 rounded bg-cyan-950/50 hover:bg-cyan-900/70 border border-cyan-700/50 text-cyan-200 text-[10px] font-bold cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Conversation Transcript */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-0">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[92%] rounded-xl px-3 py-2 leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-cyan-600/25 border border-cyan-500/40 text-white'
                      : 'bg-slate-900/90 border border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="text-[9px] text-slate-400 mb-0.5 flex items-center justify-between gap-3">
                    <span>{m.sender === 'user' ? 'OPERATOR' : 'MAYA'}</span>
                    <div className="flex items-center gap-1.5">
                      {m.sender === 'maya' && (m.spokenText || m.text) && (
                        <button
                          type="button"
                          onClick={() =>
                            mayaVoiceController.speak(m.spokenText || m.text, {
                              onStart: () => setMayaState('speaking'),
                              onEnd: () => setMayaState('standby'),
                            })
                          }
                          className="text-cyan-400 hover:text-cyan-200 cursor-pointer flex items-center gap-0.5"
                          title="Play Neural Voice Reply"
                        >
                          <Play size={9} />
                        </button>
                      )}
                      <span>{m.timestamp}</span>
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap break-words text-[11px]">{m.text}</div>

                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2 pt-1.5 border-t border-slate-800">
                      {m.actions.map((act, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => executeTrackedAction(act)}
                          className="px-2 py-0.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Compass size={10} />
                          <span>{act.type.replace(/_/g, ' ')}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5 pt-1 border-t border-slate-800/70">
                      {m.sources.map((src, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700/80 text-slate-400 text-[9px]"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {m.sender === 'maya' && m.quickFollowups && m.quickFollowups.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {m.quickFollowups.map((follow) => (
                        <button
                          key={follow}
                          type="button"
                          onClick={() => {
                            sphinxChatbotAnalytics.trackPromptSelected('maya_3d_copilot', {
                              label: follow,
                              query: follow,
                              isDeepResearch: deepResearchEnabled,
                            });
                            submitCommand(follow, 'quick_prompt');
                          }}
                          className="px-2 py-0.5 rounded-full bg-indigo-950/60 hover:bg-indigo-900/70 border border-indigo-500/40 text-indigo-200 text-[10px] font-medium cursor-pointer transition-colors"
                        >
                          {follow}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inputText.trim()) return;
              const q = inputText;
              setInputText('');
              submitCommand(q);
            }}
            className="p-2.5 bg-black/80 border-t border-cyan-900/50 flex items-center gap-1.5 shrink-0"
          >
            {speechSupported && (
              <button
                type="button"
                onClick={togglePushToTalk}
                className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                  mayaState === 'listening'
                    ? 'bg-emerald-600 text-white border-emerald-400 animate-pulse'
                    : 'bg-slate-900 text-cyan-300 border-slate-700 hover:border-cyan-500'
                }`}
                title="Push-to-Talk Voice Command"
              >
                {mayaState === 'listening' ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
            )}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder='Ask Maya (e.g. "Optimal sun window", "Fly to LA")...'
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="p-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold cursor-pointer"
              title="Send Command"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
