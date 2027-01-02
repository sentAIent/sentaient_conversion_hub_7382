'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  BookOpen,
  Check,
  Clapperboard,
  Copy,
  ExternalLink,
  Flame,
  Lock,
  Mic,
  Newspaper,
  Radio,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Tv,
  Users,
} from 'lucide-react';
import { useSubscription } from '@/components/SubscriptionContext';
import {
  buildMayaSportsNetworkCatalog,
  FICTIONAL_CAST_DISCLOSURE,
  type BanterHeatLevel,
  type BroadcastFormatId,
  type MayaBroadcastProduction,
  type MayaSportsAnalystId,
} from '@/lib/maya/mayaSportsNetworkEngine';
import type {
  AnalysisTargetMode,
  ScoringFormatKey,
} from '@/lib/maya/onDemandTargetAnalyzer';
import type {
  ScheduledBroadcastEpisode,
  ScheduledMayaBroadcastFeed,
} from '@/lib/maya/scheduledBroadcastFeedStore';
import { MayaBroadcastStage } from './MayaBroadcastStage';
import { MayaVisualRenderer } from './MayaVisualRenderer';
import { DefenseInjuryAuditModal } from '@/components/analytics/DefenseInjuryAuditView';
import { GameScriptModal } from '@/components/analytics/GameScriptBoardView';
import { AnalyticalPerspectivesMenu } from '@/components/analytics/AnalyticalPerspectivesMenu';
import { useAnalyticalPerspectives } from '@/hooks/useAnalyticalPerspectives';
import {
  ContentRatingTriggerButton,
  ParentalControlsModal,
} from '@/components/compliance/ParentalControlsPanel';
import { useParentalControls } from '@/hooks/useParentalControls';

const FORMAT_ICONS: Record<BroadcastFormatId, React.ReactNode> = {
  PODCAST: <Mic className="w-4 h-4" />,
  STUDIO_PANEL: <Tv className="w-4 h-4" />,
  PLAY_BY_PLAY_BOOTH: <Radio className="w-4 h-4" />,
  SIDELINE_COURTSIDE: <Sparkles className="w-4 h-4" />,
  SPORTS_PUBLICATION: <Newspaper className="w-4 h-4" />,
  CLIP_STUDIO_HANDOFF: <Clapperboard className="w-4 h-4" />,
};

const TOPIC_CHIPS = [
  'Week 17 RBs: Bijan, Swift, Blake Corum (Vita Vea IR) vs Chase Brown (Perine 166-yd W16)',
  'QB Showdown: Jameis Winston (Nabers + Malachi Fields + Likely) vs Cam Ward & Shedeur',
  'Pat Bryant + Parker Washington vs Rashee Rice for Week 17 Championship WRs',
  'TNF BAL @ CIN: Hamilton/Humphrey/Awuzie OUT & Roquan Smith IDP tackle funnel',
];

type StudioTab = 'all_in_one' | 'stage' | 'visuals' | 'publication' | 'handoff';

const SCORING_OPTIONS: Array<{ id: ScoringFormatKey; label: string }> = [
  { id: 'PPR', label: 'PPR' },
  { id: 'HALF_PPR', label: 'Half-PPR' },
  { id: 'STD', label: 'Standard' },
  { id: 'TEP', label: 'TE Premium' },
  { id: 'PASS_6PT', label: '6pt Pass TD' },
];

export default function MayaSportsNetworkStudio() {
  const { tier } = useSubscription();
  const catalog = buildMayaSportsNetworkCatalog();
  const targetDir = catalog.targetDirectory;

  const [serverTier, setServerTier] = useState<'basic' | 'premium' | 'admin' | null>(null);
  const [format, setFormat] = useState<BroadcastFormatId>('STUDIO_PANEL');
  const [banterHeat, setBanterHeat] = useState<BanterHeatLevel>('SPICY_DEBATE');
  const [selectedIds, setSelectedIds] = useState<MayaSportsAnalystId[]>([
    'camille_hart',
    'darius_knox',
    'maya_vance',
    'viktor_kaine',
  ]);
  const [topicPrompt, setTopicPrompt] = useState(TOPIC_CHIPS[0]);
  const [analysisMode, setAnalysisMode] = useState<AnalysisTargetMode>('PLAYER_SET');
  const [scoringFormat, setScoringFormat] = useState<ScoringFormatKey>('PPR');
  const [selectedGameId, setSelectedGameId] = useState<string>(
    targetDir.games[0]?.gameId || '2026_17_NYG_DAL'
  );
  const [selectedPlayerNames, setSelectedPlayerNames] = useState<string[]>([
    'Rashee Rice',
    'Brevyn Spann-Ford',
    'Chase Brown',
    'Jonah Coleman',
  ]);
  const [playerQuery, setPlayerQuery] = useState('');
  const [production, setProduction] = useState<MayaBroadcastProduction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab>('all_in_one');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [scheduledFeed, setScheduledFeed] = useState<ScheduledMayaBroadcastFeed | null>(null);
  const [feedSyncing, setFeedSyncing] = useState(false);
  const [irAuditOpen, setIrAuditOpen] = useState(false);
  const [scriptsOpen, setScriptsOpen] = useState(false);
  const [parentalOpen, setParentalOpen] = useState(false);
  const perspectives = useAnalyticalPerspectives();
  const parental = useParentalControls();

  const loadScheduledFeed = async () => {
    setFeedSyncing(true);
    try {
      const res = await fetch('/api/maya/sports-network/feed', { cache: 'no-store' });
      const json = (await res.json()) as ScheduledMayaBroadcastFeed & { ok?: boolean };
      if (res.ok && json?.ok && Array.isArray(json.scheduledProductions)) {
        setScheduledFeed(json);
      }
    } catch {
      // Non-blocking fallback
    } finally {
      setFeedSyncing(false);
    }
  };

  useEffect(() => {
    void loadScheduledFeed();
  }, []);

  const loadScheduledEpisodeIntoStage = (ep: ScheduledBroadcastEpisode) => {
    const castIds = ep.cast.map((c) => c.id);
    setFormat(ep.format);
    if (castIds.length >= 2) setSelectedIds(castIds);
    setTopicPrompt(`${ep.categoryLabel}: ${ep.title}`);
    void produceBroadcast({
      format: ep.format,
      analystIds: castIds.length >= 2 ? castIds : selectedIds,
      topicPrompt: `${ep.categoryLabel}: ${ep.title}`,
      banterHeat: ep.category === 'REALTIME_INJURY_WIRE' ? 'PLAYOFF_HYPE' : 'SPICY_DEBATE',
    });
  };

  const isEntitled =
    serverTier === 'admin' ||
    serverTier === 'premium' ||
    tier === 'Pro' ||
    tier === 'Max';

  useEffect(() => {
    let active = true;
    fetch(`/api/maya/sports-network?clientTier=${encodeURIComponent(tier)}`, {
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((json: { ok?: boolean; accessTier?: 'basic' | 'premium' | 'admin' }) => {
        if (active && json?.ok && json.accessTier) {
          setServerTier(json.accessTier);
        }
      })
      .catch(() => {
        // Fallback to SubscriptionContext
      });
    return () => {
      active = false;
    };
  }, [tier]);

  const addPlayerName = (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    if (analysisMode === 'PLAYER') {
      setSelectedPlayerNames([clean]);
    } else {
      setSelectedPlayerNames((prev) =>
        prev.some((x) => x.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean].slice(0, 8)
      );
    }
    setPlayerQuery('');
  };

  const removePlayerName = (name: string) => {
    setSelectedPlayerNames((prev) => prev.filter((x) => x !== name));
  };

  const matchingDirectoryPlayers = targetDir.players
    .filter((p) => {
      if (!playerQuery.trim()) return p.hasAuditedProjection;
      const q = playerQuery.toLowerCase();
      return (
        p.playerName.toLowerCase().includes(q) ||
        p.team.toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q)
      );
    })
    .slice(0, 12);

  const produceBroadcast = async (overrides?: {
    format?: BroadcastFormatId;
    analystIds?: MayaSportsAnalystId[];
    banterHeat?: BanterHeatLevel;
    topicPrompt?: string;
    analysisMode?: AnalysisTargetMode;
    gameId?: string;
    playerNames?: string[];
    scoringFormat?: ScoringFormatKey;
  }) => {
    setLoading(true);
    setError(null);
    const nextFormat = overrides?.format ?? format;
    const nextCast = overrides?.analystIds ?? selectedIds;
    const nextHeat = overrides?.banterHeat ?? banterHeat;
    const nextTopic = overrides?.topicPrompt ?? topicPrompt;
    const nextMode = overrides?.analysisMode ?? analysisMode;
    const nextGameId = overrides?.gameId ?? selectedGameId;
    const nextPlayers = overrides?.playerNames ?? selectedPlayerNames;
    const nextScoring = overrides?.scoringFormat ?? scoringFormat;

    try {
      const res = await fetch('/api/maya/sports-network', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: nextFormat,
          analystIds: nextCast,
          banterHeat: nextHeat,
          topicPrompt: nextTopic,
          analysisMode: nextMode,
          gameId: nextMode === 'GAME' ? nextGameId : undefined,
          playerNames: nextMode === 'PLAYER' || nextMode === 'PLAYER_SET' ? nextPlayers : undefined,
          scoringFormat: nextScoring,
          perspectives: perspectives.config,
          lockerRoomMode: parental.lockerRoomActive,
          adultAgeVerified: parental.state.ageVerifiedAdult,
          parentalLockEnabled: parental.state.parentalLockEnabled,
          sportFocus: 'NFL',
          clientTier: tier,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        production?: MayaBroadcastProduction;
      };
      if (!res.ok || !json.ok || !json.production) {
        setError(json.error || 'Could not generate broadcast.');
        return;
      }
      setProduction(json.production);
      if (nextFormat === 'SPORTS_PUBLICATION') setActiveTab('publication');
      else if (nextFormat === 'CLIP_STUDIO_HANDOFF') setActiveTab('handoff');
      else setActiveTab('all_in_one');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error generating broadcast.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isEntitled && !production && !loading) {
      void produceBroadcast();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEntitled]);

  const toggleAnalyst = (id: MayaSportsAnalystId) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev;
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 5) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const copyText = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  if (!isEntitled) {
    return (
      <div className="max-w-4xl mx-auto p-6 lg:p-10">
        <div className="rounded-3xl border border-cyan-500/30 bg-slate-900 p-10 text-center space-y-4">
          <Lock className="w-10 h-10 text-cyan-400 mx-auto" />
          <h1 className="text-3xl font-extrabold text-white">
            Maya Sports Broadcast Network
          </h1>
          <p className="text-sm text-slate-300 max-w-xl mx-auto">
            Assemble up to 5 of our 12 sports media personas — former All-Pro players, data
            quants, primetime play-by-play announcers, sideline insiders, Vegas sharps, and
            columnists — across Podcasts, Studio Debate Panels, Broadcast Booths, Sports
            Publications, and SentAIent Maya Clip Studio.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/pricing"
              className="rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400"
            >
              Upgrade to Pro / Max
            </Link>
            <Link
              href="/audio-briefing"
              className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Open Free Audio Briefing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-5 lg:p-8 space-y-8">
      {/* Hero Header */}
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-cyan-950/30 p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-300">
              Connected to SentAIent Maya Ecosystem
            </span>
            <span className="rounded-full bg-orange-500/15 border border-orange-500/30 px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-orange-300">
              12 Analysts · 6 Archetypes · 6 Formats
            </span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
            Maya Sports Broadcast & Analyst Network
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Pair former pros with data quants, primetime play-by-play announcers, sideline
            reporters, sharp bettors, and magazine editors. Every show is grounded live in
            FantasyQuant&apos;s 7-box audited Week 17 data and synced with SentAIent Maya.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
          <ContentRatingTriggerButton onClick={() => setParentalOpen(true)} compact />
          <Link
            href="/week17-broadcast"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Tv className="w-4 h-4" /> Interactive Week 17 Video
          </Link>
          <button
            type="button"
            onClick={() => void produceBroadcast()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-6 py-3 text-sm font-bold text-slate-950 hover:opacity-95 disabled:opacity-60 shadow-lg shadow-cyan-500/20"
          >
            <Radio className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Producing Show...' : 'Produce Broadcast'}
          </button>
          <a
            href={production?.mayaEcosystemHandoff.studioUrl || 'https://sentaient.com/maya?app=fantasy'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-mono font-semibold text-slate-200 hover:bg-slate-800"
          >
            SentAIent Maya Studio <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* South Park-Style Fictional Characters Disclosure */}
      <div
        data-testid="studio-south-park-disclosure"
        className="rounded-xl border-2 border-white bg-black px-5 py-3.5 text-center space-y-1.5"
      >
        <div className="font-sans text-xs font-black tracking-[0.14em] uppercase text-white">
          {FICTIONAL_CAST_DISCLOSURE.title}
        </div>
        <p className="font-sans text-[11px] font-extrabold uppercase leading-relaxed text-neutral-100 max-w-4xl mx-auto">
          {parental.lockerRoomActive
            ? FICTIONAL_CAST_DISCLOSURE.shortBanner
            : 'ALL CHARACTERS & VOICES ARE ENTIRELY FICTIONAL AND PURELY IMAGINARY — NEVER TAKEN FROM REAL LIFE. RUNNING IN AGE-APPROPRIATE SAFE MODE.'}
        </p>
      </div>
      <ParentalControlsModal open={parentalOpen} onClose={() => setParentalOpen(false)} />

      {/* Scheduled Auto-Productions & Avatar Sync Banner */}
      {scheduledFeed && (
        <div
          data-testid="scheduled-maya-broadcast-banner"
          className="rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {scheduledFeed.avatarKnowledgePack.length}/12 Avatars Live-Synced
                </span>
                <span className="rounded-full bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-0.5 font-mono text-[10px] text-cyan-300">
                  {scheduledFeed.displayWeekLabel} · {scheduledFeed.triggerCategory}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  Last Ingested: {new Date(scheduledFeed.generatedAtIso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </span>
              </div>
              <div className="text-xs text-slate-300">
                Auto-refreshed on every ingest cycle and synced with SentAIent Maya: Week Summary (Mon/Tue), Upcoming Analytics (Tue AM), Daily Deltas (2x/day), and Real-Time Injury Wire (T-90m / T-30m).
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadScheduledFeed()}
              disabled={feedSyncing}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-200 hover:border-cyan-400 disabled:opacity-60"
            >
              {feedSyncing ? 'Syncing...' : 'Sync Latest Feed'}
            </button>
          </div>

          {scheduledFeed.breakingInjuryAlerts.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {scheduledFeed.breakingInjuryAlerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.alertId}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300'
                          : alert.severity === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {alert.severity} · {alert.team}
                    </span>
                    <span className="font-mono text-[9px] text-slate-500">{alert.category}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-white leading-snug">
                    {alert.headline}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-2.5">
            {(['WEEK_SUMMARY', 'UPCOMING_ANALYTICS', 'REALTIME_INJURY_WIRE'] as const).map((cat) => {
              const ep = scheduledFeed.scheduledProductions.find((p) => p.category === cat);
              if (!ep) return null;
              return (
                <button
                  key={ep.productionId}
                  type="button"
                  onClick={() => loadScheduledEpisodeIntoStage(ep)}
                  className="text-left rounded-xl border border-cyan-500/25 bg-slate-950/70 p-3 hover:border-cyan-400 transition"
                >
                  <div className="font-mono text-[9px] font-bold uppercase text-cyan-400">
                    {ep.categoryLabel} · {ep.format.replace(/_/g, ' ')}
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5">{ep.title}</div>
                  <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">{ep.subtitle}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Custom Analysis Builder: Game / Player / Player Set -> Avatars + Text + Tables + Charts */}
      <div
        data-testid="custom-target-analyzer-builder"
        className="rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/30 p-5 lg:p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              On-Demand 7-Box Target Analyzer
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Analyze Any Game, Player, or Player Set
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Delivers talking avatar debates, full written analysis, sortable comparison tables, and interactive charts together.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SCORING_OPTIONS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScoringFormat(sc.id)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                  scoringFormat === sc.id
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'PLAYER_SET', label: 'Player Set (Start/Sit)' },
              { id: 'PLAYER', label: 'Single Player' },
              { id: 'GAME', label: 'Full Game' },
              { id: 'TOPIC', label: 'Custom Topic' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={`analyzer-mode-${m.id.toLowerCase()}`}
              onClick={() => setAnalysisMode(m.id)}
              className={`rounded-xl border py-2 px-3 text-xs font-bold transition ${
                analysisMode === m.id
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Quick-Fill Templates */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="studio-defense-ir-audit-btn"
            onClick={() => setIrAuditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500/25 transition mr-1"
          >
            <ShieldAlert className="w-3 h-3" />
            1-Click Defense IR Audit
          </button>
          <button
            type="button"
            data-testid="studio-game-scripts-btn"
            onClick={() => setScriptsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/50 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/25 transition mr-1"
          >
            <TrendingUp className="w-3 h-3" />
            Vegas Game Scripts
          </button>
          <AnalyticalPerspectivesMenu
            config={perspectives.config}
            activeIds={perspectives.activeIds}
            disabledIds={perspectives.disabledIds}
            soloId={perspectives.soloId}
            summaryLabel={perspectives.summaryLabel}
            onToggle={perspectives.toggle}
            onSolo={perspectives.solo}
            onApplyPreset={perspectives.applyPreset}
            onResetAll={perspectives.resetAll}
            showActivePills
            compact
          />
          <span className="font-mono text-[10px] text-slate-500 mr-1">Quick Load:</span>
          {targetDir.quickSets.map((qs) => (
            <button
              key={qs.id}
              type="button"
              onClick={() => {
                setAnalysisMode(qs.mode);
                setScoringFormat(qs.scoringFormat);
                if (qs.gameId) setSelectedGameId(qs.gameId);
                if (qs.playerNames) setSelectedPlayerNames(qs.playerNames);
                setTopicPrompt(qs.topicPrompt);
                void produceBroadcast({
                  analysisMode: qs.mode,
                  scoringFormat: qs.scoringFormat,
                  gameId: qs.gameId,
                  playerNames: qs.playerNames,
                  topicPrompt: qs.topicPrompt,
                });
              }}
              className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 hover:border-cyan-400 transition"
            >
              {qs.label}
            </button>
          ))}
        </div>

        {/* Mode-Specific Controls */}
        {analysisMode === 'GAME' && (
          <div className="space-y-2">
            <label className="text-[11px] font-mono text-slate-400">
              Select NFL Game (All 16 Week 17 Matchups)
            </label>
            <select
              value={selectedGameId}
              onChange={(e) => setSelectedGameId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              {targetDir.games.map((g) => (
                <option key={g.gameId} value={g.gameId}>
                  {g.label} · O/U {g.vegasTotal} ({g.homeTeam} {g.vegasSpreadHome > 0 ? `+${g.vegasSpreadHome}` : g.vegasSpreadHome}) · {g.weatherBadge}
                </option>
              ))}
            </select>
          </div>
        )}

        {(analysisMode === 'PLAYER' || analysisMode === 'PLAYER_SET') && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {selectedPlayerNames.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-xs font-bold text-cyan-100"
                >
                  {name}
                  <button
                    type="button"
                    onClick={() => removePlayerName(name)}
                    aria-label={`Remove ${name}`}
                    className="text-cyan-300 hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addPlayerName(playerQuery.replace(/,/g, ''));
                  }
                }}
                placeholder={
                  analysisMode === 'PLAYER'
                    ? 'Search or type any player (e.g. Blake Corum)...'
                    : 'Add players (e.g. Rashee Rice, Brevyn Spann-Ford)...'
                }
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addPlayerName(playerQuery)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:border-cyan-400"
              >
                + Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {matchingDirectoryPlayers.map((p) => (
                <button
                  key={`${p.team}-${p.playerName}`}
                  type="button"
                  onClick={() => addPlayerName(p.playerName)}
                  className="rounded-md border border-slate-800 bg-slate-950/80 px-2 py-1 text-[10px] text-slate-300 hover:border-cyan-400 hover:text-white"
                >
                  {p.playerName}{' '}
                  <span className="font-mono text-slate-500">
                    ({p.team} {p.position} · {p.headlinePpr})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="text-[11px] text-slate-400 font-mono">
            Output includes: Talking Avatars + Written Rationale + Multi-Format Tables + Interactive Charts
          </div>
          <button
            type="button"
            data-testid="run-target-analysis-btn"
            onClick={() => void produceBroadcast()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:opacity-95 disabled:opacity-60 shadow-lg shadow-cyan-500/20"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Analyzing...' : 'Analyze & Go Live with Talking Avatars'}
          </button>
        </div>
      </div>

      {/* Quick-Launch Episode Presets */}
      <div className="space-y-2.5">
        <div className="text-xs font-mono uppercase text-slate-400">
          Quick-Launch Week 17 Shows
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {catalog.presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setFormat(p.format);
                setBanterHeat(p.banterHeat);
                setSelectedIds(p.analystIds);
                setTopicPrompt(p.topicPrompt);
                void produceBroadcast({
                  format: p.format,
                  banterHeat: p.banterHeat,
                  analystIds: p.analystIds,
                  topicPrompt: p.topicPrompt,
                });
              }}
              className="text-left rounded-2xl border border-slate-800 bg-slate-900/70 p-4 hover:border-cyan-500/50 transition"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[10px] font-bold uppercase text-cyan-400">
                  {p.format.replace(/_/g, ' ')}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {p.analystIds.length} voices
                </span>
              </div>
              <div className="text-xs font-bold text-white leading-snug">{p.title}</div>
              <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">{p.subtitle}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Controls: 6 Formats + Banter Heat + Topic */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Tv className="w-4 h-4 text-cyan-400" /> Choose Broadcast Format (6 Venues)
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {catalog.formats.map((f) => {
              const selected = format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setFormat(f.id);
                    setSelectedIds(f.defaultCast);
                  }}
                  className={`text-left rounded-xl border p-3 transition ${
                    selected
                      ? 'bg-slate-800 border-cyan-400'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs text-white">
                    <span style={{ color: f.accentColor }}>{FORMAT_ICONS[f.id]}</span>
                    {f.shortLabel}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-snug">{f.tagline}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" /> Tone & Topic Brief
          </h2>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'CALM_EDITORIAL', label: 'Editorial' },
                { id: 'SPICY_DEBATE', label: 'Spicy' },
                { id: 'PLAYOFF_HYPE', label: 'Hype' },
              ] as const
            ).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setBanterHeat(h.id)}
                className={`rounded-lg border py-1.5 text-[11px] font-mono font-bold transition ${
                  banterHeat === h.id
                    ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
          <textarea
            value={topicPrompt}
            onChange={(e) => setTopicPrompt(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            placeholder="Enter matchup, trade, start/sit, or league storyline..."
          />
          <div className="flex flex-wrap gap-1.5">
            {TOPIC_CHIPS.map((chip, idx) => (
              <button
                key={chip}
                type="button"
                onClick={() => setTopicPrompt(chip)}
                className="rounded-md border border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
              >
                Topic {idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 12-Analyst Cast Builder (6 Archetypes x 2 Options Each) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            Build Your Desk (Pick 2–5 Analysts · {selectedIds.length} Selected)
          </h2>
          <span className="font-mono text-[11px] text-slate-400">
            2 distinct character options inside every archetype
          </span>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {catalog.archetypes.map((group) => (
            <div
              key={group.archetype}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2"
            >
              <div className="font-mono text-[10px] font-bold uppercase text-slate-400">
                {group.label}
              </div>
              {group.analysts.map((a) => {
                const active = selectedIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleAnalyst(a.id)}
                    className={`w-full text-left rounded-lg border p-2.5 transition ${
                      active
                        ? 'bg-slate-900'
                        : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                    }`}
                    style={{
                      borderColor: active ? a.accentColor : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {a.name}{' '}
                        <span className="font-mono text-[10px] text-slate-400">
                          &ldquo;{a.nickname}&rdquo;
                        </span>
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold"
                        style={{
                          backgroundColor: active ? `${a.accentColor}30` : '#1e293b',
                          color: active ? a.accentColor : '#94a3b8',
                        }}
                      >
                        {active ? 'ON AIR' : a.badgeText}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{a.title}</div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Produced Output Studio */}
      {production && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
            {(
              [
                { id: 'all_in_one', label: 'Complete Briefing (Avatars + Text + Tables + Charts)', icon: Sparkles },
                { id: 'stage', label: 'Live Broadcast & Script', icon: Radio },
                { id: 'visuals', label: 'Data Charts & Tables', icon: BarChart3 },
                { id: 'publication', label: 'Sports Publication Reader', icon: BookOpen },
                { id: 'handoff', label: 'SentAIent Maya Clip Studio', icon: Clapperboard },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    activeTab === t.id
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'all_in_one' && (
            <div data-testid="complete-briefing-view" className="space-y-6">
              {production.analysisReport && (
                <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        {production.analysisReport.verdictBadge}
                      </span>
                      <span
                        data-testid="briefing-perspectives-badge"
                        className="ml-2 rounded-full bg-purple-500/20 border border-purple-400/40 px-2.5 py-0.5 font-mono text-[10px] font-bold text-purple-200"
                      >
                        {production.analysisReport.perspectivesSummary}
                      </span>
                      <h3 className="text-xl font-extrabold text-white mt-1.5">
                        {production.analysisReport.subjectTitle}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 max-w-4xl">
                        {production.analysisReport.executiveVerdict}
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {production.analysisReport.analyzedPlayers.slice(0, 4).map((p, idx) => (
                      <div
                        key={`${p.team}-${p.playerName}`}
                        className={`rounded-xl border p-3 space-y-1 ${
                          idx === 0
                            ? 'border-emerald-400/60 bg-emerald-950/20'
                            : 'border-slate-800 bg-slate-950/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[9px] font-bold text-emerald-300">
                            #{idx + 1} · {p.verdictLabel}
                          </span>
                          <span className="font-mono text-[9px] text-slate-400">
                            {p.team} {p.position}
                          </span>
                        </div>
                        <div className="text-sm font-extrabold text-white">{p.playerName}</div>
                        <div className="text-lg font-black text-cyan-300">
                          {p.selectedFormatScore}{' '}
                          <span className="text-[10px] font-mono text-slate-400">
                            {production.analysisReport?.scoringFormat}
                          </span>
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          P10–P90: {p.floorP10}–{p.ceilingP90} · Opp #{p.seasonOppRank}→#{p.effectiveOppRank}
                        </div>
                        <div className="font-mono text-[9px] text-sky-300">
                          {p.weather.isDome
                            ? '72°F · Dome (0 mph)'
                            : `${p.weather.tempF}°F · ${p.weather.windSpeedMph} mph ${p.weather.windDirectionCompass} (${p.weather.crossfieldWindMph} x-wind)`}
                        </div>
                      </div>
                    ))}
                  </div>

                  {production.analysisReport.resolvedGame && (
                    <div
                      data-testid="game-weather-wind-panel"
                      className="rounded-xl border border-sky-500/35 bg-sky-950/20 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="font-mono text-[10px] font-bold uppercase text-sky-300">
                          Stadium Weather &amp; Wind Vector · {production.analysisReport.resolvedGame.weather.severity}
                        </div>
                        <div className="text-sm font-bold text-white">
                          {production.analysisReport.resolvedGame.weather.forecastSummary}
                        </div>
                        <div className="text-xs text-slate-300">
                          {production.analysisReport.resolvedGame.weather.tacticalImpactNote}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 font-mono text-[10px] shrink-0">
                        <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-cyan-300">
                          QB {production.analysisReport.resolvedGame.weather.qbPassFactor}x
                        </span>
                        <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-amber-300">
                          WR {production.analysisReport.resolvedGame.weather.wrDeepFactor}x
                        </span>
                        <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-emerald-300">
                          RB {production.analysisReport.resolvedGame.weather.rbRushVolumeFactor}x
                        </span>
                        <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-rose-300">
                          Total Δ {production.analysisReport.resolvedGame.weather.gameTotalDeltaPts}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <MayaBroadcastStage
                production={production}
                onInterject={(prompt) => {
                  setTopicPrompt(prompt);
                  void produceBroadcast({ topicPrompt: prompt });
                }}
              />

              {production.analysisReport && (
                <div className="grid lg:grid-cols-2 gap-4">
                  {production.analysisReport.narrativeSections.map((sec) => (
                    <div
                      key={sec.id}
                      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-extrabold text-white">{sec.heading}</h4>
                        <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan-300">
                          {sec.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{sec.summary}</p>
                      <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-200">
                        {sec.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <MayaVisualRenderer
                  response={production.visualPayload}
                  onAskFollowUp={(p) => {
                    setTopicPrompt(p);
                    void produceBroadcast({ topicPrompt: p });
                  }}
                />
              </div>
            </div>
          )}

          {activeTab === 'stage' && (
            <MayaBroadcastStage
              production={production}
              onInterject={(prompt) => {
                setTopicPrompt(prompt);
                void produceBroadcast({ topicPrompt: prompt });
              }}
            />
          )}

          {activeTab === 'visuals' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
              <MayaVisualRenderer
                response={production.visualPayload}
                onAskFollowUp={(p) => {
                  setTopicPrompt(p);
                  void produceBroadcast({ topicPrompt: p });
                }}
              />
            </div>
          )}

          {activeTab === 'publication' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 lg:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="font-mono text-[10px] font-bold tracking-widest uppercase text-amber-400">
                    {production.publicationArticle.masthead} · {production.publicationArticle.publishedLabel}
                  </div>
                  <h2 className="mt-1 text-2xl font-extrabold text-white leading-tight">
                    {production.publicationArticle.headline}
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    {production.publicationArticle.deck}
                  </p>
                  <div className="mt-2 text-xs text-slate-400">
                    By {production.publicationArticle.byline} · {production.publicationArticle.readTimeLabel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText('md', production.publicationArticle.markdownExport)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-mono text-slate-200 hover:bg-slate-800 shrink-0"
                >
                  {copiedKey === 'md' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'md' ? 'Copied MD' : 'Copy Markdown'}
                </button>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-5">
                  <p className="text-sm leading-relaxed text-slate-200 font-medium">
                    {production.publicationArticle.lead}
                  </p>
                  {production.publicationArticle.sections.map((s) => (
                    <section key={s.heading} className="space-y-1.5 border-t border-slate-800/80 pt-4">
                      <h3 className="text-base font-bold text-white">{s.heading}</h3>
                      <div className="text-[11px] font-mono text-cyan-400">{s.authorByline}</div>
                      <p className="text-sm leading-relaxed text-slate-300">{s.body}</p>
                    </section>
                  ))}
                </div>

                <aside className="space-y-4">
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4 space-y-2">
                    <div className="font-mono text-[10px] font-bold uppercase text-cyan-300">
                      Quant Snapshot Box
                    </div>
                    {production.publicationArticle.quantBox.map((q) => (
                      <div key={q.label} className="border-b border-slate-800/60 pb-1.5 last:border-0">
                        <div className="text-[10px] text-slate-400">{q.label}</div>
                        <div className="text-xs font-bold text-white">{q.value}</div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-2">
                    <div className="font-mono text-[10px] font-bold uppercase text-amber-300">
                      Film Room Sidebar
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                      {production.publicationArticle.filmRoomSidebar.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </aside>
              </div>
            </div>
          )}

          {activeTab === 'handoff' && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase text-purple-400">
                    SentAIent Maya Video Director Handoff ({production.mayaEcosystemHandoff.aspectRatio})
                  </div>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {production.mayaEcosystemHandoff.shotList.length}-Shot Multi-Track Timeline
                  </h3>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'handoff',
                        JSON.stringify(production.mayaEcosystemHandoff, null, 2)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-mono text-slate-200 hover:bg-slate-800"
                  >
                    {copiedKey === 'handoff' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'handoff' ? 'Copied JSON' : 'Copy Shot List JSON'}
                  </button>
                  <a
                    href={production.mayaEcosystemHandoff.studioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-500"
                  >
                    Open in Maya <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {production.mayaEcosystemHandoff.shotList.map((shot) => (
                  <div
                    key={shot.shotNumber}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-purple-300 font-bold">
                        SHOT {shot.shotNumber} · {shot.timestamp}
                      </span>
                      <span className="text-slate-500">{shot.durationSec}s</span>
                    </div>
                    <div className="text-xs font-bold text-white">{shot.speakerName}</div>
                    <div className="text-[10px] font-mono text-cyan-400">
                      {shot.cameraFraming} · {shot.wardrobePreset} · {shot.lightingCue}
                    </div>
                    <p className="text-[11px] text-slate-300 line-clamp-3">
                      {shot.teleprompterLine}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      <DefenseInjuryAuditModal
        open={irAuditOpen}
        onClose={() => setIrAuditOpen(false)}
        initialPlayers={analysisMode === 'PLAYER' || analysisMode === 'PLAYER_SET' ? selectedPlayerNames : []}
      />
      <GameScriptModal
        open={scriptsOpen}
        onClose={() => setScriptsOpen(false)}
      />
    </div>
  );
}
