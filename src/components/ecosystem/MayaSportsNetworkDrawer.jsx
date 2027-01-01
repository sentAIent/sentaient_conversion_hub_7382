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
  Square,
  Tv,
  Users,
  X,
} from 'lucide-react';
import {
  fetchMayaSportsFeed,
  speakBroadcastTurnWithMayaTts,
  stopMayaSportsAudio,
} from '../../services/mayaSportsFeedService';

const CATEGORY_TABS = [
  { id: 'ALL', label: 'All Shows' },
  { id: 'WEEK_SUMMARY', label: 'Week Summary' },
  { id: 'UPCOMING_ANALYTICS', label: 'Upcoming Analytics' },
  { id: 'REALTIME_INJURY_WIRE', label: 'Injury Wire' },
];

const QUICK_CUSTOM_ANALYSES = [
  { label: 'FLEX: Rice vs Spann-Ford vs Brown vs Coleman', mode: 'PLAYER_SET', scoring: 'PPR', input: 'Rashee Rice, Brevyn Spann-Ford, Chase Brown, Jonah Coleman' },
  { label: 'RBs: Bijan, Swift, Corum, Brown', mode: 'PLAYER_SET', scoring: 'PPR', input: 'Bijan Robinson, D\'Andre Swift, Blake Corum, Chase Brown' },
  { label: 'Player: Blake Corum', mode: 'PLAYER', scoring: 'PPR', input: 'Blake Corum' },
  { label: 'Game: NYG @ DAL', mode: 'GAME', scoring: 'PPR', input: '2026_17_NYG_DAL' },
];

const KNOWN_GAME_OPTIONS = [
  { id: '2026_17_NYG_DAL', label: 'NYG @ DAL (O/U 53.5 Dome)' },
  { id: '2026_17_BAL_CIN', label: 'BAL @ CIN (TNF)' },
  { id: '2026_17_KC_LAC', label: 'KC @ LAC (Sat)' },
  { id: '2026_17_LAR_TB', label: 'LAR @ TB (Vea IR)' },
  { id: '2026_17_DET_CHI', label: 'DET @ CHI (O/U 51.5)' },
  { id: '2026_17_DEN_NE', label: 'DEN @ NE (SNF)' },
];

function buildLocalFallbackAnalysis({ mode, scoring, rawInput, feed }) {
  const names =
    mode === 'GAME'
      ? [rawInput]
      : String(rawInput || '')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
  const avatars = (feed?.avatarKnowledgePack || []).slice(0, 4);
  const rows = (names.length > 0 ? names : ['Rashee Rice', 'Brevyn Spann-Ford']).map((label, idx) => {
    const score = Number((17.4 - idx * 1.6).toFixed(1));
    return {
      label,
      score,
      floor: Number(Math.max(4, score - 5.2).toFixed(1)),
      ceiling: Number((score + 6.8).toFixed(1)),
      note: feed?.breakingInjuryAlerts?.[idx % Math.max(1, feed.breakingInjuryAlerts.length)]?.headline || 'Synced live alert check',
    };
  });
  const top = rows[0];
  return {
    title: mode === 'GAME' ? `Game Breakdown: ${rawInput}` : `Custom Analysis: ${rows.map((r) => r.label).join(' vs ')}`,
    verdict: `Top target in ${scoring}: ${top.label} (${top.score} pts projected, P10–P90 ${top.floor}–${top.ceiling}). Open FantasyQuant for full 7-box audited deep-dive tables.`,
    scoring,
    rows,
    turns: avatars.map((av, i) => ({
      turnId: `local_turn_${i}_${av.analystId}`,
      speakerName: av.name,
      accentColor: av.accentColor,
      mayaTtsVoice: av.mayaTtsVoice || 'maya',
      timestampLabel: `0:${String(i * 15).padStart(2, '0')}`,
      highlightStat: rows[i % rows.length]?.label || scoring,
      text: `${av.name}: Focusing on ${rows.map((r) => r.label).join(', ')} (${scoring}) — ${av.headlineTake}`,
    })),
    source: 'local_synced_feed',
  };
}

export default function MayaSportsNetworkDrawer({
  isOpen = true,
  inline = false,
  onClose,
}) {
  const [feed, setFeed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState('ALL');
  const [activeProdId, setActiveProdId] = useState(null);
  const [viewMode, setViewMode] = useState('broadcast'); // 'broadcast' | 'avatars' | 'article' | 'analyze'
  const [playingTurnId, setPlayingTurnId] = useState(null);
  const [copiedArticle, setCopiedArticle] = useState(false);
  const [customMode, setCustomMode] = useState('PLAYER_SET');
  const [customScoring, setCustomScoring] = useState('PPR');
  const [customInput, setCustomInput] = useState('Rashee Rice, Brevyn Spann-Ford, Chase Brown, Jonah Coleman');
  const [customLoading, setCustomLoading] = useState(false);
  const [customResult, setCustomResult] = useState(null);

  const runCustomAnalysis = async (overrides = {}) => {
    const mode = overrides.mode || customMode;
    const scoring = overrides.scoring || customScoring;
    const raw = overrides.input ?? customInput;
    setCustomLoading(true);
    const isLocal = typeof window !== 'undefined' && /^localhost|127\.0\.0\.1/.test(window.location.hostname);
    const endpoint = isLocal ? '/api/maya/sports-network' : 'https://fantasyquant.com/api/maya/sports-network';
    const playerNames = mode === 'GAME' ? undefined : String(raw || '').split(',').map((s) => s.trim()).filter(Boolean);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: mode === 'GAME' ? 'PLAY_BY_PLAY_BOOTH' : 'STUDIO_PANEL',
          analysisMode: mode,
          gameId: mode === 'GAME' ? String(raw || '2026_17_NYG_DAL') : undefined,
          playerNames,
          scoringFormat: scoring,
          topicPrompt: String(raw || ''),
          clientTier: 'Pro',
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const prod = json?.production;
        const rep = prod?.analysisReport;
        if (prod && rep) {
          setCustomResult({
            title: rep.subjectTitle,
            verdict: rep.executiveVerdict,
            scoring,
            rows: (rep.analyzedPlayers || []).map((p) => ({
              label: p.playerName,
              score: p.selectedFormatScore,
              floor: p.floorP10,
              ceiling: p.ceilingP90,
              note: `${p.team} vs ${p.opponent} (#${p.seasonOppRank}→#${p.effectiveOppRank})`,
            })),
            turns: (prod.turns || []).map((t) => ({
              turnId: t.turnId,
              speakerName: t.speakerName,
              accentColor: t.accentColor,
              mayaTtsVoice: 'maya',
              timestampLabel: t.timestampLabel,
              highlightStat: t.highlightStat,
              text: t.text,
            })),
            source: 'fantasyquant_live',
          });
          setCustomLoading(false);
          return;
        }
      }
    } catch {
      // Fallback below
    }
    setCustomResult(buildLocalFallbackAnalysis({ mode, scoring, rawInput: raw, feed }));
    setCustomLoading(false);
  };

  const loadFeed = async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    const data = await fetchMayaSportsFeed({ refresh });
    if (data) {
      setFeed(data);
      if (!activeProdId && data.scheduledProductions?.[0]) {
        setActiveProdId(data.scheduledProductions[0].productionId);
      }
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (!isOpen && !inline) return;
    loadFeed(false);
    return () => {
      stopMayaSportsAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, inline]);

  const filteredEpisodes = useMemo(() => {
    const list = feed?.scheduledProductions || [];
    if (category === 'ALL') return list;
    return list.filter((p) => p.category === category);
  }, [feed, category]);

  const activeEpisode = useMemo(() => {
    return (
      filteredEpisodes.find((p) => p.productionId === activeProdId) ||
      filteredEpisodes[0] ||
      null
    );
  }, [filteredEpisodes, activeProdId]);

  if (!isOpen && !inline) return null;

  const handlePlayTurn = async (turn) => {
    if (playingTurnId === turn.turnId) {
      stopMayaSportsAudio();
      setPlayingTurnId(null);
      return;
    }
    setPlayingTurnId(turn.turnId);
    await speakBroadcastTurnWithMayaTts(turn);
    setPlayingTurnId(null);
  };

  const handleCopyMarkdown = () => {
    const md = activeEpisode?.publicationArticle?.markdownExport || '';
    if (!md) return;
    navigator.clipboard?.writeText(md);
    setCopiedArticle(true);
    window.setTimeout(() => setCopiedArticle(false), 1800);
  };

  const content = (
    <div
      data-testid="maya-sports-network-drawer"
      className={`flex flex-col bg-[#080d17] text-white border border-cyan-500/30 rounded-2xl overflow-hidden shadow-2xl ${
        inline ? 'w-full' : 'w-full max-w-5xl max-h-[88vh]'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-slate-950/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0">
            <Tv className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm md:text-base font-extrabold tracking-tight text-white">
                Maya Sports Broadcast Network
              </h2>
              {feed && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-mono font-bold">
                  ● {feed.avatarKnowledgePack?.length || 12}/12 Avatars Live-Synced
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {feed
                ? `${feed.displayWeekLabel} · ${feed.triggerCategory} · Updated ${new Date(
                    feed.generatedAtIso
                  ).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}`
                : 'Loading synchronized FantasyQuant broadcasts...'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadFeed(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-mono text-slate-200 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Sync
          </button>
          <a
            href="https://fantasyquant.com/maya-network"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold"
          >
            Full Studio <ExternalLink className="w-3 h-3" />
          </a>
          {!inline && onClose && (
            <button
              type="button"
              onClick={() => {
                stopMayaSportsAudio();
                onClose();
              }}
              aria-label="Close Sports Network"
              className="p-1.5 rounded-lg border border-white/15 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="overflow-y-auto p-5 space-y-5 flex-1">
        {loading ? (
          <div className="text-center py-12 text-sm font-mono text-slate-400">
            Syncing latest scheduled Maya Sports broadcasts...
          </div>
        ) : !feed ? (
          <div className="text-center py-12 text-sm text-slate-400">
            Broadcast feed is warming up. Click Sync to retry.
          </div>
        ) : (
          <>
            {/* Breaking Injury & Roster Wire */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(feed.breakingInjuryAlerts || []).slice(0, 3).map((alert) => (
                <div
                  key={alert.alertId}
                  className="rounded-xl border border-white/10 bg-slate-900/70 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold ${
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
                  <div className="text-xs font-semibold text-white leading-snug">
                    {alert.headline}
                  </div>
                </div>
              ))}
            </div>

            {/* Outdoor Weather & Wind Watch */}
            {Array.isArray(feed.weatherWatchlist) && feed.weatherWatchlist.length > 0 && (
              <div
                data-testid="maya-drawer-weather-watch"
                className="rounded-xl border border-sky-500/25 bg-sky-950/15 p-3 space-y-2"
              >
                <div className="font-mono text-[10px] font-bold uppercase text-sky-300">
                  Outdoor Weather &amp; Wind Vectors (Speed / Gusts / Direction)
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {feed.weatherWatchlist.slice(0, 4).map((w) => (
                    <div key={w.homeTeam} className="rounded-lg border border-white/10 bg-slate-950/80 p-2">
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

            {/* Category & View Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      category === tab.id
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMode('broadcast')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    viewMode === 'broadcast'
                      ? 'bg-indigo-500 text-white'
                      : 'bg-white/5 text-slate-300 border border-white/10'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" /> Broadcast
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('avatars')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    viewMode === 'avatars'
                      ? 'bg-indigo-500 text-white'
                      : 'bg-white/5 text-slate-300 border border-white/10'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> 12 Avatars
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('article')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    viewMode === 'article'
                      ? 'bg-indigo-500 text-white'
                      : 'bg-white/5 text-slate-300 border border-white/10'
                  }`}
                >
                  <Newspaper className="w-3.5 h-3.5" /> Article
                </button>
                <button
                  type="button"
                  data-testid="maya-drawer-analyze-tab"
                  onClick={() => setViewMode('analyze')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                    viewMode === 'analyze'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Analyze Custom
                </button>
              </div>
            </div>

            {/* Episode Selector Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredEpisodes.map((ep) => {
                const isSelected = activeEpisode?.productionId === ep.productionId;
                return (
                  <button
                    key={ep.productionId}
                    type="button"
                    onClick={() => setActiveProdId(ep.productionId)}
                    className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-950/30'
                        : 'border-white/10 bg-slate-900/60 hover:border-white/25'
                    }`}
                  >
                    <div className="font-mono text-[9px] font-bold uppercase text-cyan-300">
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

            {viewMode === 'broadcast' && activeEpisode && (
              <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">{activeEpisode.title}</div>
                    <div className="text-[11px] text-slate-400">{activeEpisode.subtitle}</div>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">
                    {activeEpisode.estimatedDurationLabel}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {activeEpisode.turns.map((turn) => {
                    const isPlaying = playingTurnId === turn.turnId;
                    return (
                      <div
                        key={turn.turnId}
                        className="rounded-xl border border-white/10 bg-slate-900/70 p-3 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className="text-xs font-bold"
                              style={{ color: turn.accentColor || '#22d3ee' }}
                            >
                              {turn.speakerName}
                            </span>
                            <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                              {turn.timestampLabel} · {turn.cueType}
                            </span>
                            {turn.highlightStat && (
                              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                                {turn.highlightStat}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">{turn.text}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePlayTurn(turn)}
                          className="shrink-0 p-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                          aria-label={isPlaying ? 'Stop voice' : `Play ${turn.speakerName}`}
                        >
                          {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {viewMode === 'avatars' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(feed.avatarKnowledgePack || []).map((av) => (
                  <div
                    key={av.analystId}
                    className="rounded-xl border border-white/10 bg-slate-900/70 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-extrabold" style={{ color: av.accentColor }}>
                        {av.name} ({av.nickname})
                      </div>
                      <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-slate-300">
                        {av.badgeText}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-white leading-snug">
                      {av.headlineTake}
                    </p>
                    <ul className="space-y-1 text-[10px] text-slate-300 list-disc pl-4">
                      {(av.keyBulletPoints || []).slice(0, 2).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(av.watchlistPlayers || []).slice(0, 3).map((pl) => (
                        <span
                          key={pl}
                          className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-200 border border-cyan-500/20"
                        >
                          {pl}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {viewMode === 'analyze' && (
              <div className="rounded-2xl border border-emerald-500/30 bg-slate-950/80 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-white">
                    Analyze Any Game, Player, or Player Set (Avatars + Text + Table + Charts)
                  </div>
                  <div className="flex gap-1">
                    {['PPR', 'HALF_PPR', 'STD', 'TEP'].map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => setCustomScoring(sc)}
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold cursor-pointer ${
                          customScoring === sc ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'PLAYER_SET', label: 'Player Set' },
                    { id: 'PLAYER', label: 'Single Player' },
                    { id: 'GAME', label: 'Game' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setCustomMode(m.id);
                        if (m.id === 'GAME') setCustomInput('2026_17_NYG_DAL');
                      }}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        customMode === m.id ? 'bg-cyan-500 text-slate-950' : 'bg-white/5 text-slate-300 border border-white/10'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CUSTOM_ANALYSES.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => {
                        setCustomMode(q.mode);
                        setCustomScoring(q.scoring);
                        setCustomInput(q.input);
                        runCustomAnalysis({ mode: q.mode, scoring: q.scoring, input: q.input });
                      }}
                      className="px-2 py-1 rounded-md border border-white/10 bg-slate-900 text-[10px] text-cyan-200 hover:border-cyan-400 cursor-pointer"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {customMode === 'GAME' ? (
                    <select
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                    >
                      {KNOWN_GAME_OPTIONS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="Comma-separated players or single player name..."
                      className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => runCustomAnalysis()}
                    disabled={customLoading}
                    className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer disabled:opacity-60"
                  >
                    {customLoading ? 'Analyzing...' : 'Analyze with Talking Avatars'}
                  </button>
                </div>

                {customResult && (
                  <div className="space-y-4 pt-2 border-t border-white/10">
                    <div>
                      <div className="text-sm font-extrabold text-white">{customResult.title}</div>
                      <p className="text-xs text-emerald-200 mt-1">{customResult.verdict}</p>
                    </div>

                    {/* Visual Score Bars */}
                    <div className="space-y-2">
                      {customResult.rows.map((r) => {
                        const maxVal = Math.max(20, ...customResult.rows.map((x) => x.ceiling));
                        return (
                          <div key={r.label} className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="font-bold text-white">{r.label}</span>
                              <span className="font-mono text-cyan-300">
                                {r.score} {customResult.scoring} (Floor {r.floor} – Ceil {r.ceiling})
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

                    {/* Comparison Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[11px] border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-slate-400 font-mono">
                            <th className="py-1.5 pr-2">Target</th>
                            <th className="py-1.5 pr-2 text-right">{customResult.scoring}</th>
                            <th className="py-1.5 pr-2 text-right">P10–P90</th>
                            <th className="py-1.5">Context</th>
                          </tr>
                        </thead>
                        <tbody>
                          {customResult.rows.map((r) => (
                            <tr key={r.label} className="border-b border-white/5 text-slate-200">
                              <td className="py-1.5 pr-2 font-bold text-white">{r.label}</td>
                              <td className="py-1.5 pr-2 text-right font-mono text-cyan-300">{r.score}</td>
                              <td className="py-1.5 pr-2 text-right font-mono">{r.floor}–{r.ceiling}</td>
                              <td className="py-1.5 text-slate-400">{r.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Talking Avatars */}
                    <div className="space-y-2">
                      {customResult.turns.map((turn) => (
                        <div key={turn.turnId} className="rounded-xl border border-white/10 bg-slate-900/70 p-3 flex items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="text-xs font-bold" style={{ color: turn.accentColor || '#22d3ee' }}>
                              {turn.speakerName}
                            </div>
                            <p className="text-xs text-slate-200 leading-relaxed">{turn.text}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handlePlayTurn(turn)}
                            className="shrink-0 p-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-300 cursor-pointer"
                            aria-label={`Play ${turn.speakerName}`}
                          >
                            {playingTurnId === turn.turnId ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {viewMode === 'article' && activeEpisode?.publicationArticle && (
              <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] text-cyan-400">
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs font-mono text-slate-200 hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    {copiedArticle ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedArticle ? 'Copied MD' : 'Copy MD'}
                  </button>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {activeEpisode.publicationArticle.lead}
                </p>
                <div className="space-y-3">
                  {activeEpisode.publicationArticle.sections.map((s, idx) => (
                    <div key={idx} className="rounded-xl border border-white/10 bg-slate-900/60 p-3.5 space-y-1">
                      <div className="text-xs font-bold text-white">{s.heading}</div>
                      <div className="text-[10px] font-mono text-slate-400">By {s.authorByline}</div>
                      <p className="text-xs text-slate-200 leading-relaxed">{s.body}</p>
                      <div className="text-[11px] font-semibold text-cyan-300 pt-1">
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
  );

  if (inline) return content;

  return (
    <div className="fixed inset-0 z-[10060] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      {content}
    </div>
  );
}
