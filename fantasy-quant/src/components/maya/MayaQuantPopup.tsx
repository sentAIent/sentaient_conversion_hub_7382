'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  EyeOff,
  Lock,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useSubscription } from '@/components/SubscriptionContext';
import {
  AiConsentBanner,
  ReportAiContentButton,
} from '@/components/compliance/AiConsentAndModerationModal';
import {
  getMayaAvatarById,
  MAYA_QUANT_AVATARS,
  MayaAvatarId,
  MayaQuantResponse,
} from '@/lib/quant/mayaQuantBrain';
import { MayaQuantAvatarStage } from './MayaQuantAvatarStage';
import { MayaVisualRenderer } from './MayaVisualRenderer';

import type { PlayerDirectoryEntry } from '@/lib/quant/playerMatchupDossierEngine';

interface MayaChatTurn {
  id: string;
  sender: 'user' | 'maya';
  text: string;
  payload?: MayaQuantResponse;
}

const LAUNCHER_HIDDEN_KEY = 'fq_maya_launcher_hidden';

const QUICK_PROMPTS = [
  { label: 'TNF: McCaffrey', prompt: 'Full Nth-degree matchup dossier on Christian McCaffrey vs LAC' },
  { label: 'TNF: Herbert', prompt: 'Full Nth-degree matchup dossier on Justin Herbert vs SF' },
  { label: 'SNF: Gibbs (Q)', prompt: 'Full Nth-degree matchup dossier on Jahmyr Gibbs vs MIN' },
  { label: 'MNF: Mahomes', prompt: 'Full Nth-degree matchup dossier on Patrick Mahomes vs NE' },
  { label: 'OL YBC & RB YACo', prompt: 'Chart O-Line YBC, PBWR and RB Yards After Contact leaders' },
  { label: 'QB WR/TE/RB CPOE', prompt: 'Compare QB accuracy CPOE splits vs WR, TE and RB targets' },
];

export default function MayaQuantPopup() {
  const { tier } = useSubscription();
  const [serverAccessTier, setServerAccessTier] = useState<'basic' | 'premium' | 'admin' | null>(null);
  const [week15Players, setWeek15Players] = useState<PlayerDirectoryEntry[]>([]);
  const [liveWireSummary, setLiveWireSummary] = useState<{
    displayWeekLabel: string;
    generatedAtIso: string;
    avatarsCount: number;
    topAlertHeadline: string;
    topAlertTeam: string;
  } | null>(null);
  const isEntitled =
    serverAccessTier === 'admin' ||
    serverAccessTier === 'premium' ||
    tier === 'Pro' ||
    tier === 'Max';

  const [isOpen, setIsOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [launcherHidden, setLauncherHidden] = useState(false);
  const [showProactiveBubble, setShowProactiveBubble] = useState(false);

  const [selectedAvatarId, setSelectedAvatarId] = useState<MayaAvatarId>('maya');
  const [councilMode, setCouncilMode] = useState(false);
  const [aiConsentGranted, setAiConsentGranted] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [pendingAskPrompt, setPendingAskPrompt] = useState<string | null>(null);
  const [turns, setTurns] = useState<MayaChatTurn[]>([]);

  const endRef = useRef<HTMLDivElement>(null);
  const activeAvatar = getMayaAvatarById(selectedAvatarId);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LAUNCHER_HIDDEN_KEY);
      if (saved === 'true') {
        setLauncherHidden(true);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/maya/quant-concierge?clientTier=${encodeURIComponent(tier)}`, {
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then(
        (json: {
          ok?: boolean;
          accessTier?: 'basic' | 'premium' | 'admin';
          week15Players?: PlayerDirectoryEntry[];
        }) => {
          if (!active || !json?.ok) return;
          if (json.accessTier) {
            setServerAccessTier(json.accessTier);
          }
          if (Array.isArray(json.week15Players)) {
            setWeek15Players(json.week15Players);
          }
        }
      )
      .catch(() => {
        // Fallback to local SubscriptionContext
      });
    return () => {
      active = false;
    };
  }, [tier]);

  useEffect(() => {
    if (!isEntitled) return;
    let active = true;
    fetch('/api/maya/sports-network/feed?summaryOnly=1', { cache: 'no-store' })
      .then((res) => res.json())
      .then(
        (json: {
          ok?: boolean;
          displayWeekLabel?: string;
          generatedAtIso?: string;
          avatarsCount?: number;
          breakingInjuryAlerts?: Array<{ headline?: string; team?: string }>;
        }) => {
          if (!active || !json?.ok) return;
          const top = json.breakingInjuryAlerts?.[0];
          setLiveWireSummary({
            displayWeekLabel: json.displayWeekLabel || 'Week 17',
            generatedAtIso: json.generatedAtIso || new Date().toISOString(),
            avatarsCount: json.avatarsCount || 12,
            topAlertHeadline: top?.headline || 'Live injury & matchup wire synced.',
            topAlertTeam: top?.team || 'NFL',
          });
        }
      )
      .catch(() => {
        // Non-blocking fallback
      });
    return () => {
      active = false;
    };
  }, [isEntitled]);

  useEffect(() => {
    const onToggle = () => {
      setLauncherHidden(false);
      try {
        window.localStorage.removeItem(LAUNCHER_HIDDEN_KEY);
      } catch {
        // ignore
      }
      setShowProactiveBubble(false);
      setIsOpen((prev) => !prev);
    };
    const onAskMaya = (ev: Event) => {
      const detail = (ev as CustomEvent<{ prompt?: string; avatarId?: MayaAvatarId }>).detail;
      setLauncherHidden(false);
      try {
        window.localStorage.removeItem(LAUNCHER_HIDDEN_KEY);
      } catch {
        // ignore
      }
      setShowProactiveBubble(false);
      setIsOpen(true);
      setExpanded(true);
      if (detail?.avatarId) {
        setSelectedAvatarId(detail.avatarId);
      }
      if (detail?.prompt) {
        setInputText(detail.prompt);
        setPendingAskPrompt(detail.prompt);
      }
    };
    window.addEventListener('fq:toggle-maya', onToggle);
    window.addEventListener('fq:ask-maya', onAskMaya);
    return () => {
      window.removeEventListener('fq:toggle-maya', onToggle);
      window.removeEventListener('fq:ask-maya', onAskMaya);
    };
  }, []);

  useEffect(() => {
    if (!pendingAskPrompt || !aiConsentGranted || !isEntitled || loading) return;
    const toRun = pendingAskPrompt;
    setPendingAskPrompt(null);
    void submitPrompt(toRun);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAskPrompt, aiConsentGranted, isEntitled, loading]);

  useEffect(() => {
    if (!isEntitled || launcherHidden || isOpen) return;
    const t = window.setTimeout(() => {
      setShowProactiveBubble(true);
    }, 4000);
    return () => window.clearTimeout(t);
  }, [isEntitled, launcherHidden, isOpen]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, isOpen, loading]);

  function stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  function speakText(text: string, avatarOverrideId?: string) {
    if (voiceMuted || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const speaker = getMayaAvatarById(avatarOverrideId || selectedAvatarId);
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.pitch = speaker.pitch;
    utter.rate = speaker.rate;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  }

  async function submitPrompt(rawPrompt: string) {
    const prompt = rawPrompt.trim();
    if (!prompt || loading) return;

    if (!aiConsentGranted) {
      setTurns((prev) => [
        ...prev,
        {
          id: `consent-${Date.now()}`,
          sender: 'maya',
          text: 'Please accept the Third-Party AI Data Sharing Consent notice above so Maya can analyze your live telemetry request.',
        },
      ]);
      return;
    }

    const userTurn: MayaChatTurn = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: prompt,
    };
    setTurns((prev) => [...prev, userTurn]);
    setInputText('');
    setLoading(true);

    try {
      const res = await fetch('/api/maya/quant-concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          avatarId: selectedAvatarId,
          councilMode,
          clientTier: tier,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.response) {
        setTurns((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'maya',
            text: json?.error || 'Unable to process request right now.',
          },
        ]);
        return;
      }

      const payload = json.response as MayaQuantResponse;
      setTurns((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          sender: 'maya',
          text: payload.narrative,
          payload,
        },
      ]);
      if (!voiceMuted) {
        speakText(payload.voiceScript, payload.avatar.id);
      }
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `neterr-${Date.now()}`,
          sender: 'maya',
          text: 'Network interruption reaching Maya Quant Brain. Please retry.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleMicToggle() {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setInputText('Show top +EV Week 14 picks and OL YBC leaders');
      return;
    }
    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onerror: () => void;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || '';
      if (spoken) {
        void submitPrompt(spoken);
      }
    };
    rec.start();
  }

  function handleHideLauncher() {
    stopSpeaking();
    setIsOpen(false);
    setShowProactiveBubble(false);
    setLauncherHidden(true);
    try {
      window.localStorage.setItem(LAUNCHER_HIDDEN_KEY, 'true');
    } catch {
      // ignore
    }
  }

  const lastSpokenText = [...turns].reverse().find((t) => t.sender === 'maya' && t.payload)?.payload?.voiceScript || '';

  return (
    <div
      className="fixed bottom-20 md:bottom-6 left-4 md:left-6 z-50 flex flex-col items-start pointer-events-none"
      aria-label="Maya Interactive Quant Popup"
    >
      {/* Expanded Popup Window */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Maya Quant Interactive Concierge"
          style={{
            width: expanded ? 'min(920px, calc(100vw - 32px))' : 'min(440px, calc(100vw - 24px))',
            height: expanded ? 'min(760px, calc(100vh - 110px))' : 'min(660px, calc(100vh - 120px))',
          }}
          className="pointer-events-auto mb-3 flex flex-col overflow-hidden rounded-2xl border border-cyan-500/40 bg-[#070b14]/95 text-slate-100 shadow-[0_24px_70px_rgba(2,6,23,0.85)] backdrop-blur-xl transition-all duration-200"
        >
          {/* Window Title Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="font-mono text-xs font-black tracking-wider text-white">
                MAYA QUANT STUDIO
              </span>
              <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                {serverAccessTier === 'admin'
                  ? 'SUPREME ADMIN'
                  : tier === 'Max'
                    ? 'ENTERPRISE'
                    : tier === 'Pro'
                      ? 'PREMIUM'
                      : 'PREVIEW'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                title={expanded ? 'Compact Popup' : 'Expand Studio'}
                className="rounded-lg border border-slate-700 bg-slate-950 p-1.5 text-slate-300 hover:text-white"
              >
                {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
              <button
                type="button"
                onClick={handleHideLauncher}
                title="Hide Maya Launcher (re-open from top bar)"
                className="rounded-lg border border-slate-700 bg-slate-950 p-1.5 text-slate-400 hover:text-amber-300"
              >
                <EyeOff size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setIsOpen(false);
                }}
                aria-label="Close Maya Popup"
                className="rounded-lg border border-slate-700 bg-slate-950 p-1.5 text-slate-300 hover:text-white"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {!isEntitled ? (
            /* Free Tier Upgrade Showcase */
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-slate-900 to-indigo-950/50 p-5 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
                  <Lock size={22} />
                </div>
                <h3 className="text-lg font-black text-white">
                  Unlock Maya Interactive Quant Avatars
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Exclusively for <strong>Admin</strong>, <strong>Premium (Pro)</strong> &amp; <strong>Enterprise (Max)</strong> members: query 4 specialized holographic avatars for Nth-degree individual player matchup dossiers, 5-axis radar charts, OL YBC, QB WR/TE/RB CPOE splits, and injury cascades.
                </p>
                <Link
                  href="/pricing"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:from-cyan-500 hover:to-indigo-500"
                >
                  <Sparkles size={14} /> Upgrade to Pro / Enterprise
                </Link>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Included Specialized Quant Avatars
                </div>
                {MAYA_QUANT_AVATARS.map((av) => (
                  <div
                    key={av.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white" style={{ color: av.accentColor }}>
                        {av.name} · {av.title}
                      </div>
                      <div className="text-[11px] text-slate-400">{av.specialty}</div>
                    </div>
                    <span className="rounded bg-slate-950 px-2 py-0.5 font-mono text-[9px] text-slate-400">
                      {av.badgeText}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Unlocked Pro / Enterprise Interactive Workspace */
            <>
              {/* Avatar Selector & 4-Voice Council Toggle */}
              <div className="border-b border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {MAYA_QUANT_AVATARS.map((av) => {
                      const active = av.id === selectedAvatarId;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => {
                            stopSpeaking();
                            setSelectedAvatarId(av.id);
                          }}
                          className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                            active
                              ? 'text-slate-950 shadow'
                              : 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                          }`}
                          style={active ? { backgroundColor: av.accentColor } : undefined}
                        >
                          {av.name.split(' ')[0]}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCouncilMode((c) => !c)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                      councilMode
                        ? 'border-indigo-400 bg-indigo-600 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Users size={11} /> 4-Voice Council {councilMode ? 'ON' : 'OFF'}
                  </button>
                </div>

                <MayaQuantAvatarStage
                  avatar={activeAvatar}
                  isSpeaking={isSpeaking}
                  voiceMuted={voiceMuted}
                  onToggleMute={() => {
                    const next = !voiceMuted;
                    if (next) stopSpeaking();
                    setVoiceMuted(next);
                  }}
                  onStopSpeaking={stopSpeaking}
                  hasReplayableText={Boolean(lastSpokenText)}
                  onReplayLast={() => speakText(lastSpokenText)}
                />

                {liveWireSummary && (
                  <div
                    data-testid="maya-popup-live-wire-strip"
                    className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 px-2.5 py-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[9px] font-mono">
                      <span className="font-bold text-emerald-300">
                        ● {liveWireSummary.avatarsCount}/12 Avatars Synced · {liveWireSummary.displayWeekLabel}
                      </span>
                      <span className="text-slate-400">
                        {new Date(liveWireSummary.generatedAtIso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-200 truncate">
                      <span className="font-bold text-rose-300 mr-1">[{liveWireSummary.topAlertTeam}]</span>
                      {liveWireSummary.topAlertHeadline}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => void submitPrompt(`Give me the latest ${liveWireSummary.displayWeekLabel} post-game week summary and top snap-share takeaways.`)}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[9px] text-cyan-300 hover:border-cyan-400"
                      >
                        Week Summary
                      </button>
                      <button
                        type="button"
                        onClick={() => void submitPrompt(`Summarize upcoming ${liveWireSummary.displayWeekLabel} game analytics, effective defense ranks, and top FLEX call.`)}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[9px] text-cyan-300 hover:border-cyan-400"
                      >
                        Upcoming Analytics
                      </button>
                      <button
                        type="button"
                        onClick={() => void submitPrompt(`Give me the real-time ${liveWireSummary.displayWeekLabel} injury wire and who benefits most.`)}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[9px] text-amber-300 hover:border-amber-400"
                      >
                        Injury Wire
                      </button>
                      <Link
                        href="/maya-network"
                        onClick={() => setIsOpen(false)}
                        className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Analyze Game / Players →
                      </Link>
                    </div>
                  </div>
                )}

                {week15Players.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <select
                      defaultValue=""
                      aria-label="Inspect Week 15 Player Matchup Dossier"
                      onChange={(e) => {
                        const player = e.target.value;
                        if (!player) return;
                        setExpanded(true);
                        void submitPrompt(
                          `Full Nth-degree matchup dossier on ${player}`
                        );
                        e.target.value = '';
                      }}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10px] text-cyan-200 focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="">
                        🎯 1-Click Nth-Degree Player Matchup Dossier ({week15Players.length} Wk 15 Players)...
                      </option>
                      {week15Players.map((p) => (
                        <option key={`${p.gameId}_${p.playerName}`} value={p.playerName}>
                          [{p.slot}] {p.playerName} ({p.team} {p.position} vs {p.opponent}) · {p.pprProj} PPR
                        </option>
                      ))}
                    </select>
                    <Link
                      href="/player-matchup-intel"
                      onClick={() => setIsOpen(false)}
                      className="shrink-0 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/25"
                    >
                      Full Lab →
                    </Link>
                  </div>
                )}
              </div>

              <div className="px-3.5 pt-2.5">
                <AiConsentBanner onConsentChange={setAiConsentGranted} />
              </div>

              {/* Conversation & Interactive Visual Stream */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                {turns.length === 0 && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300 space-y-2">
                    <div className="font-bold text-cyan-300">{activeAvatar.name}</div>
                    <p>{activeAvatar.defaultGreeting}</p>
                    <p className="text-[11px] text-slate-400">
                      Pick a quick analysis below or ask about any NFL player, matchup, O-Line YBC metric, injury cascade, or blind replay result to generate interactive charts and sortable CSV tables.
                    </p>
                  </div>
                )}

                {turns.map((turn) => (
                  <div key={turn.id} className="space-y-2">
                    {turn.sender === 'user' ? (
                      <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-none bg-cyan-600 px-3.5 py-2 text-xs font-medium text-white">
                        {turn.text}
                      </div>
                    ) : (
                      <div className="rounded-2xl rounded-tl-none border border-slate-800 bg-slate-900/80 p-3.5 space-y-3 text-xs">
                        {turn.payload && (
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-mono text-[10px] font-bold uppercase"
                              style={{ color: turn.payload.avatar.accentColor }}
                            >
                              {turn.payload.avatar.name} · {turn.payload.title}
                            </span>
                            <ReportAiContentButton contentSnippet={turn.text} />
                          </div>
                        )}
                        <p className="text-slate-100 leading-relaxed">{turn.text}</p>
                        {turn.payload && (
                          <MayaVisualRenderer
                            response={turn.payload}
                            onAskFollowUp={(fp) => void submitPrompt(fp)}
                            onSpeakText={(txt, avId) => speakText(txt, avId)}
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-3.5 py-2.5 font-mono text-[11px] text-cyan-300 animate-pulse">
                    {activeAvatar.name} is querying live quant telemetry, verification gates &amp; generating visuals...
                  </div>
                )}

                <div ref={endRef} />
              </div>

              {/* Quick Prompts & Composer */}
              <div className="border-t border-slate-800 bg-slate-900/75 p-3 space-y-2">
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp.label}
                      type="button"
                      onClick={() => void submitPrompt(qp.prompt)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50 hover:text-white"
                    >
                      <Sparkles size={9} className="text-cyan-400" /> {qp.label}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitPrompt(inputText);
                  }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={handleMicToggle}
                    title="Voice prompt"
                    className={`rounded-xl border p-2 transition ${
                      listening
                        ? 'border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
                    }`}
                  >
                    {listening ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={`Ask ${activeAvatar.name.split(' ')[0]} about any player, OL YBC, +EV line or injury...`}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl bg-cyan-600 p-2 text-white hover:bg-cyan-500 disabled:opacity-50"
                  >
                    <Send size={14} />
                  </button>
                </form>
                <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500">
                    Connected to SentAIent Maya
                  </span>
                  <Link
                    href="/maya-network"
                    onClick={() => setIsOpen(false)}
                    className="text-[10px] font-mono font-bold text-cyan-400 hover:text-cyan-300"
                  >
                    Open Broadcast Studio (12 Analysts · 6 Formats) →
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Proactive Greeting Bubble */}
      {showProactiveBubble && !isOpen && !launcherHidden && isEntitled && (
        <div
          onClick={() => {
            setShowProactiveBubble(false);
            setIsOpen(true);
          }}
          className="pointer-events-auto mb-2 max-w-[260px] cursor-pointer rounded-2xl border border-cyan-500/50 bg-slate-900/95 px-3.5 py-2.5 text-[11px] text-slate-100 shadow-xl"
        >
          <div className="font-bold text-cyan-300 mb-0.5">Maya Quant Concierge</div>
          Ask me for interactive Week 14 +EV charts, OL YBC splits, or 5-pass injury cascades.
        </div>
      )}

      {/* Optional Floating Launcher Button (Opposite JarvisChat) */}
      {!launcherHidden && (
        <button
          type="button"
          onClick={() => {
            setShowProactiveBubble(false);
            setIsOpen((prev) => !prev);
          }}
          aria-label="Toggle Maya Interactive Quant Popup"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-gradient-to-r from-slate-900 via-cyan-950 to-indigo-950 px-4 py-2.5 text-xs font-mono font-bold text-white shadow-[0_0_25px_rgba(6,182,212,0.35)] hover:scale-105 transition-transform"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <span>{isOpen ? 'Close Maya' : 'Ask Maya 3D'}</span>
          <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] text-cyan-300">
            {serverAccessTier === 'admin' ? 'ADM' : isEntitled ? (tier === 'Max' ? 'ENT' : 'PRO') : 'PRO+'}
          </span>
        </button>
      )}
    </div>
  );
}
