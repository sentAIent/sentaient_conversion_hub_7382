'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Flame,
  Search,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react';
import {
  buildWeek17GameScriptBoard,
  SCRIPT_ARCHETYPE_LABELS,
  type GameScriptArchetype,
  type TeamGameScriptProfile,
  type Week17GameScriptCard,
} from '@/lib/quant/gameScriptEngine';

const ARCHETYPE_BADGES: Record<GameScriptArchetype, string> = {
  SHOOTOUT_COMPETITIVE: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
  BLOWOUT_FAVORITE_RUN_CLOCK: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
  CONTROLLED_FAVORITE: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50',
  TRAILING_PASS_FUNNEL: 'bg-purple-500/20 text-purple-300 border-purple-500/50',
  LOW_TOTAL_GRIND: 'bg-slate-700/40 text-slate-300 border-slate-600/50',
  WEATHER_BLOWOUT_RUN: 'bg-red-500/20 text-red-300 border-red-500/50',
};

function gradeTone(grade: string): string {
  if (grade.startsWith('A')) return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40';
  if (grade.startsWith('B')) return 'text-cyan-300 bg-cyan-500/15 border-cyan-500/40';
  if (grade.startsWith('C')) return 'text-amber-300 bg-amber-500/15 border-amber-500/40';
  return 'text-red-300 bg-red-500/15 border-red-500/40';
}

function TeamScriptColumn({ profile }: { profile: TeamGameScriptProfile }) {
  const spreadLabel = profile.vegasSpreadTeam > 0 ? `+${profile.vegasSpreadTeam}` : `${profile.vegasSpreadTeam}`;
  return (
    <div className="rounded-xl border border-white/10 bg-slate-950/75 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-base font-black text-white">{profile.team}</span>
          <span className="text-xs font-mono text-slate-400">
            {spreadLabel} · Implied{' '}
            <span className="text-white font-bold">{profile.ownImpliedPts} pts</span> (~{profile.impliedTeamTds} TDs)
          </span>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${ARCHETYPE_BADGES[profile.scriptArchetype]}`}
        >
          {profile.scriptArchetypeLabel}
        </span>
      </div>

      {/* Script Grades + Rate Shifts */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
        <span className={`px-2 py-0.5 rounded border font-bold ${gradeTone(profile.qbScriptGrade)}`}>
          QB {profile.qbScriptGrade}
        </span>
        <span className={`px-2 py-0.5 rounded border font-bold ${gradeTone(profile.rbScriptGrade)}`}>
          RB {profile.rbScriptGrade}
        </span>
        <span className={`px-2 py-0.5 rounded border font-bold ${gradeTone(profile.wrTeScriptGrade)}`}>
          WR/TE {profile.wrTeScriptGrade}
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
          PROE {profile.proeShiftPct >= 0 ? '+' : ''}{profile.proeShiftPct}%
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
          Rush {profile.rushRateShiftPct >= 0 ? '+' : ''}{profile.rushRateShiftPct}%
        </span>
        {profile.fourthQuarterRestRisk !== 'LOW' && (
          <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 font-bold">
            4Q Rest: {profile.fourthQuarterRestRisk}
          </span>
        )}
        {profile.garbageTimePassBoost !== 'NONE' && (
          <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/40 text-purple-200 font-bold">
            Garbage Pass: {profile.garbageTimePassBoost}
          </span>
        )}
      </div>

      {/* 1H -> 2H Flow */}
      <div className="text-xs text-slate-300 space-y-1 leading-relaxed">
        <div>
          <span className="font-mono text-cyan-400 font-bold">1H:</span> {profile.firstHalfFlow}
        </div>
        <div>
          <span className="font-mono text-emerald-400 font-bold">2H:</span> {profile.secondHalfFlow}
        </div>
      </div>

      {/* Prop Benchmarks */}
      {profile.propMarketBenchmarks.length > 0 && (
        <div className="pt-2 border-t border-white/10 space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
            Prop-Market Alignment
          </div>
          {profile.propMarketBenchmarks.map((pm) => (
            <div
              key={`${profile.team}-${pm.playerName}-${pm.market}`}
              className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">
                  {pm.playerName}{' '}
                  <span className="text-slate-400 font-normal">({pm.market})</span>
                </span>
                <span className="font-mono text-[11px] text-emerald-300 font-bold">
                  {pm.bookLine} → {pm.fqFair}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{pm.scriptNote}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GameScriptCardView({ game }: { game: Week17GameScriptCard }) {
  return (
    <div
      data-testid={`game-script-card-${game.gameId}`}
      className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono font-bold text-cyan-300">
              {game.slot}
            </span>
            <span className="text-lg font-black text-white">{game.matchupLabel}</span>
            <span className="text-xs font-mono font-bold text-emerald-300">
              O/U {game.vegasTotal}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {game.awayTeam} {game.awayImpliedPts} · {game.homeTeam} {game.homeImpliedPts}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">{game.headlineScript}</p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-200">
          <Wind className="w-3.5 h-3.5 text-cyan-400" />
          {game.weatherBadge}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <TeamScriptColumn profile={game.awayScript} />
        <TeamScriptColumn profile={game.homeScript} />
      </div>
    </div>
  );
}

export function GameScriptBoardView({
  compactModal = false,
  onClose,
}: {
  compactModal?: boolean;
  onClose?: () => void;
}) {
  const [archetype, setArchetype] = useState<GameScriptArchetype | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const board = useMemo(
    () => buildWeek17GameScriptBoard({ archetype, query }),
    [archetype, query]
  );

  return (
    <div
      data-testid="game-script-board-view"
      className={compactModal ? 'space-y-4' : 'max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-emerald-300">
            <TrendingUp className="w-4 h-4" />
            Live Consensus Vegas Game Scripts · {board.verifiedAsOf}
          </div>
          <h1 className={compactModal ? 'text-xl font-black text-white mt-1' : 'text-2xl sm:text-3xl font-black text-white mt-1'}>
            Week 17 Vegas Game-Script &amp; Prop Matrix
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Spreads, over/unders, implied team totals, 1H → 2H pace/run shifts, 4Q rest risk, and prop-market alignment for all 16 games.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {compactModal && (
            <Link
              href="/game-scripts"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
            >
              Open Full Page
            </Link>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close game script matrix"
              className="p-2 rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-emerald-300 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> Shootouts
          </div>
          <div className="text-2xl font-black text-white mt-0.5">{board.summary.shootoutCount}</div>
        </div>
        <div className="rounded-xl border border-orange-500/35 bg-orange-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-orange-300">Blowout Clock-Kill</div>
          <div className="text-2xl font-black text-white mt-0.5">{board.summary.blowoutClockKillCount}</div>
        </div>
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-cyan-300 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5" /> Highest Implied
          </div>
          <div className="text-2xl font-black text-white mt-0.5">
            {board.summary.highestImpliedTeam} {board.summary.highestImpliedPts}
          </div>
        </div>
        <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-amber-300">Prop Benchmarks</div>
          <div className="text-2xl font-black text-white mt-0.5">{board.summary.totalPropBenchmarks}</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 p-3">
        <button
          type="button"
          onClick={() => setArchetype('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
            archetype === 'ALL'
              ? 'bg-white text-slate-950 border-white'
              : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
          }`}
        >
          All ({board.games.length})
        </button>
        {(Object.keys(SCRIPT_ARCHETYPE_LABELS) as GameScriptArchetype[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setArchetype(key)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
              archetype === key
                ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/70'
                : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
            }`}
          >
            {SCRIPT_ARCHETYPE_LABELS[key]}
          </button>
        ))}

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search matchup or player (e.g. DAL, CIN, Rashee Rice)"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950/90 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
          />
        </div>
      </div>

      <div className="space-y-4">
        {board.games.map((game) => (
          <GameScriptCardView key={game.gameId} game={game} />
        ))}
      </div>
    </div>
  );
}

export function GameScriptModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      data-testid="game-script-modal"
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Week 17 Vegas Game-Script Matrix"
    >
      <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl border border-emerald-500/35 bg-[#070b14] p-4 sm:p-6 shadow-2xl">
        <GameScriptBoardView compactModal onClose={onClose} />
      </div>
    </div>
  );
}

export default GameScriptBoardView;
