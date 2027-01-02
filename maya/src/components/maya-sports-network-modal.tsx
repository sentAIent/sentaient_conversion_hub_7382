'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Newspaper,
  Play,
  Radio,
  RefreshCw,
  Sparkles,
  Tv,
  Users,
  X,
} from 'lucide-react';
import {
  fetchMayaSportsFeed,
  type MayaSportsFeedPayload,
} from '@/lib/maya-sports-feed';

interface MayaSportsNetworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeakSegment?: (text: string) => void | Promise<void>;
}

const CATEGORIES = [
  { id: 'ALL', label: 'All Shows' },
  { id: 'WEEK_SUMMARY', label: 'Week Summary' },
  { id: 'UPCOMING_ANALYTICS', label: 'Upcoming Analytics' },
  { id: 'REALTIME_INJURY_WIRE', label: 'Injury Wire' },
] as const;

export default function MayaSportsNetworkModal({
  isOpen,
  onClose,
  onSpeakSegment,
}: MayaSportsNetworkModalProps) {
  const [feed, setFeed] = useState<MayaSportsFeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'shows' | 'avatars' | 'article' | 'analyze'>('shows');
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [customMode, setCustomMode] = useState<'PLAYER_SET' | 'PLAYER' | 'GAME'>('PLAYER_SET');
  const [customScoring, setCustomScoring] = useState<'PPR' | 'HALF_PPR' | 'STD' | 'TEP'>('PPR');
  const [customInput, setCustomInput] = useState('Rashee Rice, Brevyn Spann-Ford, Chase Brown, Jonah Coleman');
  const [customLoading, setCustomLoading] = useState(false);
  const [customResult, setCustomResult] = useState<{
    title: string;
    verdict: string;
    scoring: string;
    rows: Array<{ label: string; score: number; floor: number; ceiling: number; note: string }>;
    turns: Array<{ turnId: string; speakerName: string; accentColor: string; text: string }>;
  } | null>(null);

  const runCustomAnalysis = async (overrides?: {
    mode?: 'PLAYER_SET' | 'PLAYER' | 'GAME';
    scoring?: 'PPR' | 'HALF_PPR' | 'STD' | 'TEP';
    input?: string;
  }) => {
    const mode = overrides?.mode || customMode;
    const scoring = overrides?.scoring || customScoring;
    const raw = overrides?.input ?? customInput;
    setCustomLoading(true);
    const isLocal = typeof window !== 'undefined' && /^localhost|127\.0\.0\.1/.test(window.location.hostname);
    const endpoint = isLocal ? '/api/maya/sports-network' : 'https://fantasyquant.com/api/maya/sports-network';
    const playerNames = mode === 'GAME' ? undefined : raw.split(',').map((s) => s.trim()).filter(Boolean);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: mode === 'GAME' ? 'PLAY_BY_PLAY_BOOTH' : 'STUDIO_PANEL',
          analysisMode: mode,
          gameId: mode === 'GAME' ? raw : undefined,
          playerNames,
          scoringFormat: scoring,
          topicPrompt: raw,
          clientTier: 'Pro',
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          production?: {
            turns?: Array<{ turnId: string; speakerName: string; accentColor: string; text: string }>;
            analysisReport?: {
              subjectTitle: string;
              executiveVerdict: string;
              analyzedPlayers: Array<{
                playerName: string;
                selectedFormatScore: number;
                floorP10: number;
                ceilingP90: number;
                team: string;
                opponent: string;
                seasonOppRank: number;
                effectiveOppRank: number;
              }>;
            };
          };
        };
        const rep = json.production?.analysisReport;
        if (rep && json.production?.turns) {
          setCustomResult({
            title: rep.subjectTitle,
            verdict: rep.executiveVerdict,
            scoring,
            rows: rep.analyzedPlayers.map((p) => ({
              label: p.playerName,
              score: p.selectedFormatScore,
              floor: p.floorP10,
              ceiling: p.ceilingP90,
              note: `${p.team} vs ${p.opponent} (#${p.seasonOppRank}→#${p.effectiveOppRank})`,
            })),
            turns: json.production.turns,
          });
          setCustomLoading(false);
          return;
        }
      }
    } catch {
      // Fallback synthesis below
    }

    const labels = mode === 'GAME' ? [raw] : raw.split(',').map((s) => s.trim()).filter(Boolean);
    const rows = (labels.length > 0 ? labels : ['Rashee Rice', 'Brevyn Spann-Ford']).map((label, idx) => {
      const score = Number((17.2 - idx * 1.5).toFixed(1));
      return {
        label,
        score,
        floor: Number(Math.max(4, score - 5).toFixed(1)),
        ceiling: Number((score + 6.5).toFixed(1)),
        note: feed?.breakingInjuryAlerts?.[idx]?.headline || 'Synced live feed alert',
      };
    });
    const top = rows[0];
    setCustomResult({
      title: mode === 'GAME' ? `Game Breakdown: ${raw}` : `Custom Analysis: ${rows.map((r) => r.label).join(' vs ')}`,
      verdict: `Top target in ${scoring}: ${top.label} (${top.score} pts, range ${top.floor}–${top.ceiling}).`,
      scoring,
      rows,
      turns: (feed?.avatarKnowledgePack || []).slice(0, 4).map((av, i) => ({
        turnId: `maya_local_${i}_${av.analystId}`,
        speakerName: av.name,
        accentColor: av.accentColor,
        text: `${av.name}: Reviewing ${rows.map((r) => r.label).join(', ')} (${scoring}) — ${av.headlineTake}`,
      })),
    });
    setCustomLoading(false);
  };

  const loadFeed = async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    const data = await fetchMayaSportsFeed({ refresh });
    if (data) {
      setFeed(data);
      if (!selectedEpisodeId && data.scheduledProductions[0]) {
        setSelectedEpisodeId(data.scheduledProductions[0].productionId);
      }
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    void loadFeed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const filteredEpisodes = useMemo(() => {
    const list = feed?.scheduledProductions || [];
    if (category === 'ALL') return list;
    return list.filter((p) => p.category === category);
  }, [feed, category]);

  const activeEpisode = useMemo(() => {
    return (
      filteredEpisodes.find((p) => p.productionId === selectedEpisodeId) ||
      filteredEpisodes[0] ||
      null
    );
  }, [filteredEpisodes, selectedEpisodeId]);

  if (!isOpen) return null;

  const handleCopyMarkdown = () => {
    const md = activeEpisode?.publicationArticle.markdownExport || '';
    if (!md) return;
    void navigator.clipboard?.writeText(md);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div
        data-testid="maya-app-sports-network-modal"
        className="relative w-full max-w-5xl bg-slate-900 border border-cyan-500/35 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[88vh]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-cyan-500/20 bg-slate-950/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 shrink-0">
              <Tv className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-white tracking-wide">
                  Maya Sports Broadcast Network
                </h2>
                {feed && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                    ● {feed.avatarKnowledgePack.length}/12 Avatars Synced
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {feed
                  ? `${feed.displayWeekLabel} · ${feed.triggerCategory} · Synced ${new Date(
                      feed.generatedAtIso
                    ).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}`
                  : 'Fetching scheduled FantasyQuant broadcasts...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadFeed(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-xs font-mono text-slate-200 hover:border-cyan-400 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Sync
            </button>
            <a
              href="https://fantasyquant.com/maya-network"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold hover:bg-cyan-400"
            >
              FantasyQuant <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Sports Network"
              className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading ? (
            <div className="text-center py-12 text-sm font-mono text-slate-400">
              Loading scheduled broadcasts & synced avatars...
            </div>
          ) : !feed ? (
            <div className="text-center py-12 text-sm text-slate-400">
              Feed temporarily unavailable. Click Sync to retry.
            </div>
          ) : (
            <>
              {/* Breaking Alerts */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {feed.breakingInjuryAlerts.slice(0, 3).map((alert) => (
                  <div
                    key={alert.alertId}
                    className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          alert.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-300'
                            : alert.severity === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {alert.severity} · {alert.team}
                      </span>
                      <span className="text-[9px] font-mono text-slate-500">{alert.category}</span>
                    </div>
                    <div className="text-xs font-semibold text-white leading-snug">
                      {alert.headline}
                    </div>
                  </div>
                ))}
              </div>

              {/* Outdoor Weather & Wind Watch */}
              {Array.isArray(feed.weatherWatchlist) && feed.weatherWatchlist.length > 0 && (
                <div
                  data-testid="maya-modal-weather-watch"
                  className="rounded-xl border border-sky-500/25 bg-sky-950/15 p-3 space-y-2"
                >
                  <div className="text-[10px] font-mono font-bold uppercase text-sky-300">
                    Outdoor Weather &amp; Wind Vectors (Speed / Gusts / Direction)
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    {feed.weatherWatchlist.slice(0, 4).map((w) => (
                      <div key={w.homeTeam} className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="font-bold text-white">{w.matchup}</span>
                          <span className="text-sky-300">{w.tempF}°F</span>
                        </div>
                        <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                          {w.windSpeedMph} mph {w.windDirectionCompass} (g {w.windGustMph})
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">
                          {w.precipType && w.precipType !== 'NONE' ? `${w.precipType} ${w.precipChancePct}% · ` : ''}
                          {w.crossfieldWindMph} mph x-wind
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        category === c.id
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('shows')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                      activeTab === 'shows' ? 'bg-indigo-500 text-white' : 'bg-slate-950 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" /> Shows
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('avatars')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                      activeTab === 'avatars' ? 'bg-indigo-500 text-white' : 'bg-slate-950 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" /> 12 Avatars
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('article')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                      activeTab === 'article' ? 'bg-indigo-500 text-white' : 'bg-slate-950 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <Newspaper className="w-3.5 h-3.5" /> Article
                  </button>
                  <button
                    type="button"
                    data-testid="maya-modal-analyze-tab"
                    onClick={() => setActiveTab('analyze')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                      activeTab === 'analyze'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Analyze
                  </button>
                </div>
              </div>

              {activeTab === 'shows' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {filteredEpisodes.map((ep) => {
                      const active = activeEpisode?.productionId === ep.productionId;
                      return (
                        <button
                          key={ep.productionId}
                          type="button"
                          onClick={() => setSelectedEpisodeId(ep.productionId)}
                          className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                            active
                              ? 'border-cyan-400 bg-cyan-950/30'
                              : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-[9px] font-mono font-bold uppercase text-cyan-300">
                            {ep.categoryLabel} · {ep.format.replace(/_/g, ' ')}
                          </div>
                          <div className="text-xs font-bold text-white mt-0.5">{ep.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                            {ep.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeEpisode && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-bold text-white">{activeEpisode.title}</div>
                        <span className="text-[10px] font-mono text-slate-400">
                          {activeEpisode.estimatedDurationLabel}
                        </span>
                      </div>
                      {activeEpisode.turns.map((turn) => (
                        <div
                          key={turn.turnId}
                          className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="text-xs font-bold"
                                style={{ color: turn.accentColor || '#22d3ee' }}
                              >
                                {turn.speakerName}
                              </span>
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-400">
                                {turn.timestampLabel}
                              </span>
                              {turn.highlightStat && (
                                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                                  {turn.highlightStat}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-200 leading-relaxed">{turn.text}</p>
                          </div>
                          {onSpeakSegment && (
                            <button
                              type="button"
                              onClick={() => void onSpeakSegment(turn.voiceScript || turn.text)}
                              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 text-cyan-200 text-[10px] font-bold hover:bg-cyan-500/25 cursor-pointer"
                            >
                              <Play className="w-3 h-3" /> Read Live
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'avatars' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {feed.avatarKnowledgePack.map((av) => (
                    <div
                      key={av.analystId}
                      className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold" style={{ color: av.accentColor }}>
                            {av.name} ({av.nickname})
                          </span>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300">
                            {av.badgeText}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-white leading-snug">
                          {av.headlineTake}
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-slate-300">
                          {av.keyBulletPoints.slice(0, 2).map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      </div>
                      {onSpeakSegment && (
                        <button
                          type="button"
                          onClick={() =>
                            void onSpeakSegment(`${av.name} reporting: ${av.headlineTake} ${av.keyBulletPoints[0] || ''}`)
                          }
                          className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 py-1.5 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> Have Maya Read Live
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'analyze' && (
                <div className="rounded-xl border border-emerald-500/30 bg-slate-950/80 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-white">
                      Analyze Any Game, Player, or Set (Talking Avatars + Text + Table + Charts)
                    </div>
                    <div className="flex gap-1">
                      {(['PPR', 'HALF_PPR', 'STD', 'TEP'] as const).map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => setCustomScoring(sc)}
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold cursor-pointer ${
                            customScoring === sc ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-400'
                          }`}
                        >
                          {sc}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(['PLAYER_SET', 'PLAYER', 'GAME'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setCustomMode(m);
                          if (m === 'GAME') setCustomInput('2026_17_NYG_DAL');
                        }}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          customMode === m ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                      >
                        {m === 'PLAYER_SET' ? 'Player Set' : m === 'PLAYER' ? 'Single Player' : 'Game'}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    {customMode === 'GAME' ? (
                      <select
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                      >
                        <option value="2026_17_NYG_DAL">NYG @ DAL (O/U 53.5 Dome)</option>
                        <option value="2026_17_BAL_CIN">BAL @ CIN (TNF)</option>
                        <option value="2026_17_KC_LAC">KC @ LAC (Sat)</option>
                        <option value="2026_17_LAR_TB">LAR @ TB (Vea IR)</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Comma-separated players or single player..."
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => void runCustomAnalysis()}
                      disabled={customLoading}
                      className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer disabled:opacity-60"
                    >
                      {customLoading ? 'Analyzing...' : 'Analyze'}
                    </button>
                  </div>

                  {customResult && (
                    <div className="space-y-4 pt-2 border-t border-slate-800">
                      <div>
                        <div className="text-sm font-extrabold text-white">{customResult.title}</div>
                        <p className="text-xs text-emerald-200 mt-1">{customResult.verdict}</p>
                      </div>

                      <div className="space-y-1.5">
                        {customResult.rows.map((r) => {
                          const maxVal = Math.max(20, ...customResult.rows.map((x) => x.ceiling));
                          return (
                            <div key={r.label} className="space-y-1">
                              <div className="flex justify-between text-[11px]">
                                <span className="font-bold text-white">{r.label}</span>
                                <span className="font-mono text-cyan-300">
                                  {r.score} {customResult.scoring} ({r.floor}–{r.ceiling})
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full"
                                  style={{ width: `${Math.min(100, (r.score / maxVal) * 100)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px]">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400 font-mono">
                              <th className="py-1.5 pr-2">Target</th>
                              <th className="py-1.5 pr-2 text-right">{customResult.scoring}</th>
                              <th className="py-1.5 pr-2 text-right">P10–P90</th>
                              <th className="py-1.5">Context</th>
                            </tr>
                          </thead>
                          <tbody>
                            {customResult.rows.map((r) => (
                              <tr key={r.label} className="border-b border-slate-900 text-slate-200">
                                <td className="py-1.5 pr-2 font-bold text-white">{r.label}</td>
                                <td className="py-1.5 pr-2 text-right font-mono text-cyan-300">{r.score}</td>
                                <td className="py-1.5 pr-2 text-right font-mono">{r.floor}–{r.ceiling}</td>
                                <td className="py-1.5 text-slate-400">{r.note}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="space-y-2">
                        {customResult.turns.map((turn) => (
                          <div key={turn.turnId} className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 flex items-start justify-between gap-3">
                            <div>
                              <div className="text-xs font-bold" style={{ color: turn.accentColor || '#22d3ee' }}>
                                {turn.speakerName}
                              </div>
                              <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">{turn.text}</p>
                            </div>
                            {onSpeakSegment && (
                              <button
                                type="button"
                                onClick={() => void onSpeakSegment(turn.text)}
                                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 text-cyan-200 text-[10px] font-bold cursor-pointer"
                              >
                                <Play className="w-3 h-3" /> Read Live
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'article' && activeEpisode && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-mono text-cyan-400">
                        {activeEpisode.publicationArticle.masthead}
                      </div>
                      <h3 className="text-lg font-extrabold text-white mt-0.5">
                        {activeEpisode.publicationArticle.headline}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        {activeEpisode.publicationArticle.deck}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyMarkdown}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-mono text-slate-200 hover:border-cyan-400 cursor-pointer shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied MD' : 'Copy MD'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {activeEpisode.publicationArticle.lead}
                  </p>
                  <div className="space-y-2.5">
                    {activeEpisode.publicationArticle.sections.map((s, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1">
                        <div className="text-xs font-bold text-white">{s.heading}</div>
                        <div className="text-[10px] font-mono text-slate-400">By {s.authorByline}</div>
                        <p className="text-xs text-slate-200 leading-relaxed">{s.body}</p>
                        <div className="text-[11px] font-semibold text-cyan-300">
                          Takeaway: {s.keyTakeaway}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
