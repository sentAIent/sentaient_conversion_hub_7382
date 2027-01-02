'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FastForward,
  FileText,
  Film,
  MapPin,
  Play,
  Radio,
  RotateCcw,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {
  filterJumpItems,
  findActiveChapter,
  findActiveTurn,
  formatTimestamp,
  type InteractiveBroadcastIndex,
} from '@/lib/maya/interactiveBroadcastTypes';
import { sanitizeBroadcastCopy } from '@/lib/compliance/contentRatingEngine';
import { useParentalControls } from '@/hooks/useParentalControls';
import {
  ContentRatingTriggerButton,
  ParentalControlsModal,
} from '@/components/compliance/ParentalControlsPanel';

type NavigatorTab = 'players' | 'matchups' | 'teams' | 'chapters' | 'transcript';

const PLAYBACK_RATES = [1, 1.25, 1.5] as const;

interface Props {
  initialIndex: InteractiveBroadcastIndex;
}

export default function InteractiveBroadcastPlayer({ initialIndex }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [tab, setTab] = useState<NavigatorTab>('players');
  const [query, setQuery] = useState('');
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [jumpToast, setJumpToast] = useState<{ label: string; sec: number } | null>(null);
  const [parentalOpen, setParentalOpen] = useState(false);
  const { lockerRoomActive } = useParentalControls();

  const resolveTurnText = (t: InteractiveBroadcastIndex['turns'][number]) =>
    lockerRoomActive ? t.text : t.cleanText || sanitizeBroadcastCopy(t.text, false);

  const applyParentalAutoSkip = (rawSec: number): { sec: number; skippedLabel?: string } => {
    if (lockerRoomActive) return { sec: rawSec };
    for (const t of initialIndex.turns) {
      if (t.lockerRoomOnly && rawSec >= t.startSec - 0.1 && rawSec < t.endSec) {
        return {
          sec: Math.min(initialIndex.durationSec - 0.5, t.endSec + 0.15),
          skippedLabel: 'Skipped 18+ Locker Room segment — enable Locker Room Mode (18+) in Parental Controls to play',
        };
      }
    }
    return { sec: rawSec };
  };

  const activeChapter = useMemo(
    () => findActiveChapter(initialIndex.chapters, currentTime),
    [initialIndex.chapters, currentTime]
  );
  const activeTurn = useMemo(
    () => findActiveTurn(initialIndex.turns, currentTime),
    [initialIndex.turns, currentTime]
  );
  const avatarMap = useMemo(
    () => new Map(initialIndex.avatars.map((a) => [a.id, a])),
    [initialIndex.avatars]
  );
  const activeAvatar = activeTurn ? avatarMap.get(activeTurn.speakerId) : initialIndex.avatars[0];

  const seekTo = (sec: number, label?: string) => {
    const rawClamped = Math.max(0, Math.min(sec, Math.max(0, initialIndex.durationSec - 0.5)));
    const { sec: clamped, skippedLabel } = applyParentalAutoSkip(rawClamped);
    const el = videoRef.current;
    if (el) {
      if (el.readyState >= 1) {
        el.currentTime = clamped;
        void el.play().catch(() => {});
      } else {
        pendingSeekRef.current = clamped;
        el.load();
      }
    }
    setCurrentTime(clamped);
    if (skippedLabel) {
      setJumpToast({ label: skippedLabel, sec: clamped });
    } else if (label) {
      setJumpToast({ label, sec: clamped });
    }
  };

  const skipRelative = (deltaSec: number) => {
    const el = videoRef.current;
    const base = el ? el.currentTime : currentTime;
    seekTo(base + deltaSec);
  };

  const jumpTurn = (direction: -1 | 1) => {
    if (!activeTurn) return;
    const nextIdx = Math.max(0, Math.min(initialIndex.turns.length - 1, activeTurn.turnIdx + direction));
    const target = initialIndex.turns[nextIdx];
    seekTo(target.startSec, `${target.speakerName} · Turn ${target.turnIdx + 1}`);
  };

  const cycleRate = () => {
    const idx = PLAYBACK_RATES.indexOf(playbackRate as (typeof PLAYBACK_RATES)[number]);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setPlaybackRate(next);
    if (videoRef.current) {
      videoRef.current.playbackRate = next;
    }
  };

  const filteredPlayers = useMemo(() => {
    const byPos =
      posFilter === 'ALL'
        ? initialIndex.players
        : initialIndex.players.filter((p) => p.position === posFilter);
    return filterJumpItems(
      byPos,
      query,
      (p) => `${p.name} ${p.team} ${p.position} ${p.tags.join(' ')} ${p.mentions.map((m) => m.snippet).join(' ')}`
    );
  }, [initialIndex.players, posFilter, query]);

  const filteredMatchups = useMemo(
    () =>
      filterJumpItems(
        initialIndex.matchups,
        query,
        (m) => `${m.label} ${m.awayTeam} ${m.homeTeam} ${m.slot} ${m.weatherSummary} ${m.signal}`
      ),
    [initialIndex.matchups, query]
  );

  const filteredTeams = useMemo(
    () =>
      filterJumpItems(
        initialIndex.teams,
        query,
        (t) => `${t.abbr} ${t.name} ${t.matchupLabel}`
      ),
    [initialIndex.teams, query]
  );

  const filteredTurns = useMemo(
    () =>
      filterJumpItems(
        initialIndex.turns,
        query,
        (t) => `${t.speakerName} ${t.badge} ${t.text}`
      ),
    [initialIndex.turns, query]
  );

  return (
    <div className="min-h-screen bg-[#050a16] text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-300">
                <Radio className="w-3 h-3" /> Authentic Maya 3D Avatars
              </span>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
                Native MP4 Chapters · Rock-Steady
              </span>
              <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-purple-300">
                Gemini Neural Voices
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {initialIndex.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Click any player, team, matchup, chapter, or transcript line below to jump directly to the exact second the Maya desk covers it.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ContentRatingTriggerButton onClick={() => setParentalOpen(true)} compact />
            <Link
              href="/maya-network"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              Maya Studio
            </Link>
            <Link
              href="/game-scripts"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
            >
              Vegas Game Scripts
            </Link>
            <a
              href="/downloads/fantasyquant-week17-interactive.html"
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-500/15 px-3.5 py-2 text-xs font-bold text-purple-200 hover:bg-purple-500/25"
            >
              <Play className="w-3.5 h-3.5" /> Offline HTML Player
            </a>
            <a
              href={initialIndex.videoUrl}
              download="fantasyquant-week17-championship-demo.mp4"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <Download className="w-3.5 h-3.5" /> Download MP4
            </a>
          </div>
        </div>

        {/* Main Studio Layout: Video + Jump Navigator */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols: Video Player, Chapter Scrubber & Active Speaker Bar */}
          <div className="xl:col-span-8 space-y-4">
            {initialIndex.disclaimer && (
              <div
                data-testid="south-park-fictional-disclosure"
                className="rounded-xl border-2 border-white bg-black px-5 py-4 text-center space-y-2 shadow-lg"
              >
                <div className="font-sans text-xs sm:text-sm font-black tracking-[0.14em] uppercase text-white">
                  {initialIndex.disclaimer.title}
                </div>
                <div className="space-y-1.5 max-w-3xl mx-auto">
                  {initialIndex.disclaimer.lines.map((line, li) => (
                    <p
                      key={li}
                      className="font-sans text-[11px] sm:text-xs font-extrabold leading-relaxed text-neutral-100 uppercase"
                    >
                      {sanitizeBroadcastCopy(line, lockerRoomActive)}
                    </p>
                  ))}
                </div>
                <div className="pt-1 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => seekTo(0, '00:00 Fictional Characters Disclosure')}
                    className="rounded-lg border border-neutral-600 bg-neutral-900 px-3 py-1 font-mono text-[10px] font-bold text-neutral-100 hover:bg-neutral-800 cursor-pointer"
                  >
                    ▶ 00:00 Replay Disclosure
                  </button>
                  {lockerRoomActive &&
                  initialIndex.turns.some((t) => t.speakerId === 'troy_calloway') ? (
                    <button
                      type="button"
                      data-testid="jump-troy-pissmissiles"
                      onClick={() => {
                        const troyTurn = initialIndex.turns.find(
                          (t) => t.speakerId === 'troy_calloway'
                        );
                        if (troyTurn) {
                          seekTo(
                            troyTurn.startSec,
                            'Troy Calloway (7-Ring HOF QB) · "Slanging Pissmissiles"'
                          );
                        }
                      }}
                      className="rounded-lg border border-orange-400/60 bg-orange-500/20 px-3 py-1 font-mono text-[10px] font-bold text-orange-200 hover:bg-orange-500/30 cursor-pointer"
                    >
                      ▶ Jump to Troy (7-Ring HOF QB) · &quot;Slanging Pissmissiles&quot;
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="unlock-locker-room-cta"
                      onClick={() => setParentalOpen(true)}
                      className="rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3 py-1 font-mono text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Family Safe Active · Unlock 18+ Locker Room Mode
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-black shadow-2xl shadow-cyan-950/30">
              <video
                ref={videoRef}
                src={initialIndex.videoUrl}
                controls
                playsInline
                preload="metadata"
                onTimeUpdate={(e) => {
                  const tNow = e.currentTarget.currentTime;
                  const { sec: safeSec, skippedLabel } = applyParentalAutoSkip(tNow);
                  if (skippedLabel && Math.abs(safeSec - tNow) > 0.25) {
                    e.currentTarget.currentTime = safeSec;
                    setCurrentTime(safeSec);
                    setJumpToast({ label: skippedLabel, sec: safeSec });
                    return;
                  }
                  setCurrentTime(tNow);
                }}
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = playbackRate;
                  if (pendingSeekRef.current !== null) {
                    e.currentTarget.currentTime = pendingSeekRef.current;
                    pendingSeekRef.current = null;
                    void e.currentTarget.play().catch(() => {});
                  }
                }}
                className="w-full aspect-video bg-black"
              />
              {/* Exact transparent clickable hotspots overlaid on top of the 6 header chapter pills */}
              <div className="absolute inset-0 pointer-events-none">
                {initialIndex.chapters.map((ch) =>
                  ch.hotspot ? (
                    <button
                      key={`hotspot-${ch.id}`}
                      type="button"
                      data-testid={`video-hotspot-${ch.id}`}
                      onClick={() => seekTo(ch.startSec, `${ch.id + 1}. ${ch.title}`)}
                      title={`Jump to ${formatTimestamp(ch.startSec)} — ${ch.title}`}
                      aria-label={`Jump to ${formatTimestamp(ch.startSec)} — ${ch.title}`}
                      style={{
                        left: `${ch.hotspot.leftPct}%`,
                        top: `${ch.hotspot.topPct}%`,
                        width: `${ch.hotspot.widthPct}%`,
                        height: `${ch.hotspot.heightPct}%`,
                      }}
                      className="absolute pointer-events-auto rounded-full border-2 border-transparent hover:border-cyan-300 hover:bg-cyan-400/20 focus-visible:border-cyan-300 focus-visible:bg-cyan-400/20 focus-visible:outline-none transition-all cursor-pointer"
                    />
                  ) : null
                )}
              </div>
            </div>

            {/* Jump Feedback Toast */}
            {jumpToast && (
              <div
                data-testid="broadcast-jump-toast"
                className="flex items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-950/30 px-4 py-2 text-xs"
              >
                <span className="font-mono text-cyan-200">
                  Jumped to <strong className="text-white">{formatTimestamp(jumpToast.sec)}</strong> — {jumpToast.label}
                </span>
                <button
                  type="button"
                  onClick={() => setJumpToast(null)}
                  className="text-slate-400 hover:text-white"
                  aria-label="Dismiss jump message"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Interactive Chapter Timeline Bar */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold uppercase text-slate-300">
                  Chapters · {activeChapter ? `${activeChapter.id + 1}. ${activeChapter.pill}` : '—'}
                </span>
                <span className="font-mono text-slate-400">
                  {formatTimestamp(currentTime)} / {formatTimestamp(initialIndex.durationSec)}
                </span>
              </div>

              <div className="space-y-1.5">
                <input
                  type="range"
                  data-testid="broadcast-timeline-slider"
                  min={0}
                  max={Math.max(1, initialIndex.durationSec)}
                  step={0.1}
                  value={Math.min(currentTime, Math.max(1, initialIndex.durationSec))}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Broadcast timeline scrubber"
                  className="w-full h-2 cursor-pointer accent-cyan-400"
                />
                <div className="relative h-4 w-full text-[9px] font-mono text-slate-500">
                  {initialIndex.chapters.map((ch) => {
                    const leftPct =
                      initialIndex.durationSec > 0
                        ? (ch.startSec / initialIndex.durationSec) * 100
                        : 0;
                    return (
                      <button
                        key={`tick-${ch.id}`}
                        type="button"
                        onClick={() => seekTo(ch.startSec, `${ch.id + 1}. ${ch.title}`)}
                        style={{ left: `${leftPct}%` }}
                        title={`Jump to ${formatTimestamp(ch.startSec)} — ${ch.title}`}
                        className="absolute top-0 hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        {formatTimestamp(ch.startSec)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {initialIndex.chapters.map((ch) => {
                  const isActive = activeChapter?.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      data-testid={`chapter-jump-${ch.id}`}
                      onClick={() => seekTo(ch.startSec, `${ch.id + 1}. ${ch.title}`)}
                      className={`rounded-xl border px-2.5 py-2 text-left transition-all ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500/20 text-white shadow shadow-cyan-500/20'
                          : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                    >
                      <div className="font-mono text-[10px] font-bold text-cyan-300">
                        {formatTimestamp(ch.startSec)}
                      </div>
                      <div className="text-[11px] font-bold truncate">{ch.pill}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Speaker Sync Strip + Playback Controls */}
            {activeAvatar && activeTurn && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={activeAvatar.webPortrait}
                    alt={activeAvatar.name}
                    className="w-14 h-14 rounded-xl object-cover object-top border-2 shrink-0 bg-[#0e1730]"
                    style={{ borderColor: activeAvatar.accent }}
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white">{activeAvatar.name}</span>
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold border"
                        style={{ color: activeAvatar.accent, borderColor: activeAvatar.accent }}
                      >
                        {activeAvatar.badge}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
                        Voice: {activeAvatar.voice}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2">{resolveTurnText(activeTurn)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => jumpTurn(-1)}
                    className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:bg-slate-800"
                    title="Previous speaker turn"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => skipRelative(-10)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-[11px] text-slate-300 hover:bg-slate-800"
                    title="Rewind 10 seconds"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> 10s
                  </button>
                  <button
                    type="button"
                    onClick={() => skipRelative(10)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-[11px] text-slate-300 hover:bg-slate-800"
                    title="Forward 10 seconds"
                  >
                    <FastForward className="w-3.5 h-3.5" /> 10s
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTurn(1)}
                    className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:bg-slate-800"
                    title="Next speaker turn"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={cycleRate}
                    className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-2 font-mono text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25"
                    title="Change playback speed"
                  >
                    {playbackRate}x
                  </button>
                </div>
              </div>
            )}

            {/* Maya Broadcast Cast Row */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {initialIndex.avatars.map((av) => {
                const isSpeaking = activeAvatar?.id === av.id;
                const firstTurn = initialIndex.turns.find((t) => t.speakerId === av.id);
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() =>
                      firstTurn && seekTo(firstTurn.startSec, `${av.name} (first segment)`)
                    }
                    className={`rounded-xl border p-2.5 text-left flex items-center gap-2.5 transition-all ${
                      isSpeaking
                        ? 'bg-slate-900 border-cyan-400/70'
                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <img
                      src={av.webPortrait}
                      alt={av.name}
                      className="w-10 h-10 rounded-lg object-cover object-top shrink-0 bg-[#0e1730]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{av.shortName}</div>
                      <div className="font-mono text-[9px] truncate" style={{ color: av.accent }}>
                        {av.badge}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 4 cols: Interactive Jump-to-Player / Matchup / Team / Transcript Panel */}
          <div className="xl:col-span-4 rounded-2xl border border-slate-800 bg-slate-900/90 flex flex-col xl:sticky xl:top-20 max-h-[82vh]">
            <div className="p-4 border-b border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-white">
                  Jump to Player / Team / Matchup
                </h2>
                <span className="font-mono text-[10px] text-slate-400">
                  {initialIndex.players.length}P · {initialIndex.matchups.length}G · {initialIndex.teams.length}T
                </span>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  data-testid="broadcast-jump-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search player, team, or matchup (e.g. PHI @ SF)..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-8 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'players', label: 'Players', icon: <Users className="w-3 h-3" /> },
                    { id: 'matchups', label: 'Games', icon: <MapPin className="w-3 h-3" /> },
                    { id: 'teams', label: 'Teams', icon: <Shield className="w-3 h-3" /> },
                    { id: 'chapters', label: 'Chaps', icon: <Film className="w-3 h-3" /> },
                    { id: 'transcript', label: 'Script', icon: <FileText className="w-3 h-3" /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`broadcast-tab-${item.id}`}
                    onClick={() => setTab(item.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 px-1 text-[10px] font-bold transition-all ${
                      tab === item.id
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                        : 'bg-slate-950/60 text-slate-400 border border-transparent hover:text-slate-200'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              {tab === 'players' && (
                <div className="flex flex-wrap gap-1">
                  {['ALL', 'QB', 'RB', 'WR', 'TE', 'DEF'].map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setPosFilter(pos)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                        posFilter === pos
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Scrollable Jump List */}
            <div className="p-3 overflow-y-auto space-y-2 flex-1">
              {tab === 'players' &&
                (filteredPlayers.length > 0 ? (
                  filteredPlayers.map((p) => (
                    <div
                      key={p.id}
                      data-testid={`jump-player-${p.id}`}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2 hover:border-cyan-500/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white">{p.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {p.position} · {p.team}
                          </div>
                        </div>
                        <div className="flex flex-wrap justify-end gap-1">
                          {p.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-slate-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {p.mentions.map((m, mi) => (
                          <button
                            key={`${p.id}-${m.turnIdx}-${mi}`}
                            type="button"
                            onClick={() => seekTo(m.seekSec, `${p.name} (${m.chapterPill})`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-200 hover:bg-cyan-500 hover:text-slate-950 transition-colors"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            {formatTimestamp(m.seekSec)} · {m.chapterPill}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-8">
                    No matching players found.
                  </p>
                ))}

              {tab === 'matchups' &&
                (filteredMatchups.length > 0 ? (
                  filteredMatchups.map((m) => (
                    <div
                      key={m.gameId}
                      data-testid={`jump-matchup-${m.gameId}`}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2 hover:border-emerald-500/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-white">{m.label}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {m.slot} · {m.spread} · O/U {m.total}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="text-slate-400 truncate">{m.weatherSummary}</span>
                        <span
                          className={
                            m.signal.startsWith('PASS') ? 'text-slate-500 shrink-0' : 'text-emerald-300 font-bold shrink-0'
                          }
                        >
                          {m.signal}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {m.mentions.map((hit, hi) => (
                          <button
                            key={`${m.gameId}-${hit.turnIdx}-${hi}`}
                            type="button"
                            onClick={() => seekTo(hit.seekSec, `${m.label} (${hit.chapterPill})`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-200 hover:bg-emerald-500 hover:text-slate-950 transition-colors"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            {formatTimestamp(hit.seekSec)} · {hit.chapterPill}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-8">
                    No matching matchups found.
                  </p>
                ))}

              {tab === 'teams' &&
                (filteredTeams.length > 0 ? (
                  filteredTeams.map((t) => (
                    <div
                      key={t.abbr}
                      data-testid={`jump-team-${t.abbr}`}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2 hover:border-purple-500/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white">
                            {t.abbr} — {t.name}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            Week 17: {t.matchupLabel}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {t.mentions.map((hit, hi) => (
                          <button
                            key={`${t.abbr}-${hit.turnIdx}-${hi}`}
                            type="button"
                            onClick={() => seekTo(hit.seekSec, `${t.name} (${hit.chapterPill})`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 bg-purple-500/15 px-2 py-1 font-mono text-[10px] font-bold text-purple-200 hover:bg-purple-500 hover:text-slate-950 transition-colors"
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            {formatTimestamp(hit.seekSec)} · {hit.chapterPill}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-8">
                    No matching teams found.
                  </p>
                ))}

              {tab === 'chapters' &&
                initialIndex.chapters.map((ch) => {
                  const isActive = activeChapter?.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => seekTo(ch.startSec, ch.title)}
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : 'border-slate-800 bg-slate-950/75 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-cyan-300 font-bold">
                        <span>CH 0{ch.id + 1} · {ch.pill}</span>
                        <span>
                          {formatTimestamp(ch.startSec)} – {formatTimestamp(ch.endSec)}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white mt-1">{ch.title}</div>
                    </button>
                  );
                })}

              {tab === 'transcript' &&
                filteredTurns.map((t) => {
                  const isActive = activeTurn?.turnIdx === t.turnIdx;
                  return (
                    <button
                      key={t.turnIdx}
                      type="button"
                      data-testid={`jump-turn-${t.turnIdx}`}
                      onClick={() => seekTo(t.startSec, `${t.speakerName} · ${formatTimestamp(t.startSec)}`)}
                      className={`w-full rounded-xl border p-3 text-left space-y-1.5 transition-all ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : 'border-slate-800 bg-slate-950/75 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold" style={{ color: t.accent }}>
                          {t.speakerName} · {t.badge}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {formatTimestamp(t.startSec)}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-300">
                        {t.lockerRoomOnly && !lockerRoomActive ? (
                          <span className="italic text-emerald-300">
                            [18+ Locker Room segment hidden in Family Safe mode — unlock in Parental Controls]
                          </span>
                        ) : (
                          resolveTurnText(t)
                        )}
                      </p>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
      <ParentalControlsModal open={parentalOpen} onClose={() => setParentalOpen(false)} />
    </div>
  );
}
