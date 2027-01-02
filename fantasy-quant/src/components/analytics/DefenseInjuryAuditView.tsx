'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Search,
  ShieldAlert,
  Star,
  Wind,
  X,
} from 'lucide-react';
import {
  buildFullSeasonDefenseInjuryAudit,
  type DefenseSeverityTier,
  type InjuryWindowTag,
  type OpposingDefenseAuditCard,
} from '@/lib/quant/defenseInjuryAuditEngine';

const SEVERITY_STYLES: Record<
  DefenseSeverityTier,
  { badge: string; border: string; bg: string; bar: string }
> = {
  CRITICAL: {
    badge: 'bg-red-500/20 text-red-300 border-red-500/50',
    border: 'border-red-500/40',
    bg: 'bg-red-950/15',
    bar: 'bg-red-500',
  },
  SEVERE: {
    badge: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
    border: 'border-orange-500/40',
    bg: 'bg-orange-950/15',
    bar: 'bg-orange-500',
  },
  MODERATE: {
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
    border: 'border-amber-500/35',
    bg: 'bg-amber-950/10',
    bar: 'bg-amber-500',
  },
  LOW: {
    badge: 'bg-slate-700/40 text-slate-300 border-slate-600/50',
    border: 'border-slate-700/70',
    bg: 'bg-slate-900/50',
    bar: 'bg-slate-500',
  },
};

const WINDOW_LABELS: Record<InjuryWindowTag, string> = {
  EARLY_SEASON_IR: 'Early IR',
  MID_SEASON_IR: 'Mid-Season IR',
  LATE_SEASON_IR: 'Late IR',
  PUP: 'PUP',
  WEEK17_OUT: 'W17 OUT',
  WEEK17_DNP: 'DNP',
  WEEK17_Q: 'Monitor / Q',
};

function DefenseAuditCard({ card }: { card: OpposingDefenseAuditCard }) {
  const st = SEVERITY_STYLES[card.severityTier];
  const runDelta = card.effectiveRunRank - card.seasonRunRank;
  const passDelta = card.effectivePassRank - card.seasonPassRank;

  return (
    <div
      data-testid={`defense-audit-card-${card.team}`}
      className={`rounded-2xl border p-4 sm:p-5 ${st.border} ${st.bg} transition-colors`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-black text-white tracking-tight">
              {card.teamName}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {card.isHome ? 'vs' : '@'} {card.opponentWeek17}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${st.badge}`}
            >
              {card.severityTier} · {card.severityScore}/100
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-700/80">
              Run D: #{card.seasonRunRank} →{' '}
              <span className={runDelta >= 5 ? 'text-red-300 font-bold' : 'text-cyan-300'}>
                #{card.effectiveRunRank}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-700/80">
              Pass D: #{card.seasonPassRank} →{' '}
              <span className={passDelta >= 5 ? 'text-red-300 font-bold' : 'text-cyan-300'}>
                #{card.effectivePassRank}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-700/80 flex items-center gap-1 text-slate-300">
              <Wind className="w-3 h-3 text-cyan-400" />
              {card.weatherSummary}
            </span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] font-mono uppercase text-slate-400">Severity Index</div>
          <div className="w-28 h-2 rounded-full bg-slate-800 mt-1 overflow-hidden">
            <div
              className={`h-full rounded-full ${st.bar}`}
              style={{ width: `${Math.min(100, card.severityScore)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Star Defensive Starters Injured */}
      {card.starDefInjuries.length > 0 && (
        <div className="mt-3.5">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5 mb-2">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            Star Defensive Starters Injured ({card.starDefInjuries.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {card.starDefInjuries.map((inj) => (
              <div
                key={`${card.team}-${inj.playerName}`}
                className="rounded-xl border border-amber-400/35 bg-amber-950/20 px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-amber-100 flex items-center gap-1.5">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                    {inj.playerName}{' '}
                    <span className="text-xs font-mono text-amber-300/90">
                      ({inj.position})
                    </span>
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40 whitespace-nowrap">
                    {WINDOW_LABELS[inj.injuryWindow]} · {inj.status}
                  </span>
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {inj.injuryDetail} — {inj.impactNote}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Other Injured Defensive Starters */}
      {card.otherDefInjuries.length > 0 && (
        <div className="mt-3">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Additional Defensive Starters / Rotation ({card.otherDefInjuries.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {card.otherDefInjuries.map((inj) => (
              <span
                key={`${card.team}-${inj.playerName}`}
                className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs text-slate-200"
              >
                <span className="font-semibold">{inj.playerName}</span>{' '}
                <span className="text-slate-400">
                  ({inj.position} · {inj.status} · {inj.injuryDetail})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Opposing Offense Game-Script Cascades */}
      {card.offenseCascades.length > 0 && (
        <div className="mt-3">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-300/90 mb-1.5">
            Offense Injuries Affecting Game Script ({card.offenseCascades.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {card.offenseCascades.map((inj) => (
              <span
                key={`${card.team}-off-${inj.playerName}`}
                className="px-2.5 py-1 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-xs text-cyan-100"
              >
                {inj.isStar ? '★ ' : ''}
                <span className="font-semibold">{inj.playerName}</span>{' '}
                <span className="text-cyan-300/80">
                  ({inj.position} {inj.status} · {inj.injuryDetail})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Analytical Summary & Exploitation */}
      <div className="mt-3.5 rounded-xl bg-slate-950/75 border border-white/10 p-3">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300 mb-1">
          Analytical Severity Summary
        </div>
        <p className="text-sm text-slate-200 leading-relaxed">{card.analyticalSummary}</p>
        {card.exploitationAngles.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {card.exploitationAngles.map((ang) => (
              <span
                key={ang}
                className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-200"
              >
                {ang}
              </span>
            ))}
          </div>
        )}
      </div>

      {card.featuredOpposingPlayers.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-mono">Impacted Players:</span>
          {card.featuredOpposingPlayers.map((pl) => (
            <span
              key={pl}
              className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-white font-semibold"
            >
              {pl}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export interface DefenseInjuryAuditViewProps {
  initialPlayers?: string[];
  compactModal?: boolean;
  onClose?: () => void;
}

export function DefenseInjuryAuditView({
  initialPlayers = [],
  compactModal = false,
  onClose,
}: DefenseInjuryAuditViewProps) {
  const [severity, setSeverity] = useState<DefenseSeverityTier | 'ALL'>('ALL');
  const [starsOnly, setStarsOnly] = useState(false);
  const [scopeToPlayers, setScopeToPlayers] = useState(initialPlayers.length > 0);
  const [query, setQuery] = useState('');

  const result = useMemo(
    () =>
      buildFullSeasonDefenseInjuryAudit({
        players: scopeToPlayers ? initialPlayers : [],
        severity,
        starsOnly,
        query,
      }),
    [initialPlayers, query, scopeToPlayers, severity, starsOnly]
  );

  return (
    <div
      data-testid="defense-injury-audit-view"
      className={compactModal ? 'space-y-4' : 'max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5'}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-300">
            <ShieldAlert className="w-4 h-4" />
            2026 Full-Season IR / PUP / Week 17 Defense Audit · Verified {result.verifiedAsOf}
          </div>
          <h1 className={compactModal ? 'text-xl font-black text-white mt-1' : 'text-2xl sm:text-3xl font-black text-white mt-1'}>
            Opposing Defense Injury Severity Report
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Every currently injured starter placed on IR/PUP throughout the 2026 season plus Week 17 OUT/DNP/Q tags, with ★ Star highlights.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {compactModal && (
            <Link
              href="/defense-injury-audit"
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
              aria-label="Close defense injury audit"
              className="p-2 rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-red-500/35 bg-red-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-red-300">Critical Defenses</div>
          <div className="text-2xl font-black text-white mt-0.5">
            {result.summary.criticalCount}
          </div>
        </div>
        <div className="rounded-xl border border-orange-500/35 bg-orange-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-orange-300">Severe Defenses</div>
          <div className="text-2xl font-black text-white mt-0.5">
            {result.summary.severeCount}
          </div>
        </div>
        <div className="rounded-xl border border-amber-400/35 bg-amber-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-amber-300 flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            Star Def Starters Out
          </div>
          <div className="text-2xl font-black text-white mt-0.5">
            {result.summary.totalStarDefOut}
          </div>
        </div>
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-950/20 p-3.5">
          <div className="text-[11px] font-mono uppercase text-cyan-300">
            Total Def Injuries Audited
          </div>
          <div className="text-2xl font-black text-white mt-0.5">
            {result.summary.totalDefInjuries}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 p-3">
        {initialPlayers.length > 0 && (
          <button
            type="button"
            onClick={() => setScopeToPlayers((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              scopeToPlayers
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            {scopeToPlayers
              ? `Scoped to Selected (${initialPlayers.length})`
              : 'Show Selected Only'}
          </button>
        )}

        {(['ALL', 'CRITICAL', 'SEVERE', 'MODERATE', 'LOW'] as const).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setSeverity(tier)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              severity === tier
                ? 'bg-white text-slate-950 border-white'
                : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
            }`}
          >
            {tier === 'ALL' ? `All (${result.defenses.length})` : tier}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setStarsOnly((v) => !v)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors ${
            starsOnly
              ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${starsOnly ? 'fill-amber-400 text-amber-400' : ''}`} />
          Star Players Only
        </button>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by team, player, or IR star (e.g. DET, Hutchinson, Swift)"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950/90 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
          />
        </div>
      </div>

      {/* Cards */}
      {result.defenses.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-slate-900/50 p-6 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-400" />
          No defenses matched your current filter. Click &quot;ALL&quot; or clear the search box.
        </div>
      ) : (
        <div className="space-y-4">
          {result.defenses.map((card) => (
            <DefenseAuditCard key={card.team} card={card} />
          ))}
        </div>
      )}
    </div>
  );
}

export function DefenseInjuryAuditModal({
  open,
  onClose,
  initialPlayers = [],
}: {
  open: boolean;
  onClose: () => void;
  initialPlayers?: string[];
}) {
  if (!open) return null;
  return (
    <div
      data-testid="defense-injury-audit-modal"
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Opposing Defense Injury Severity Audit"
    >
      <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl border border-amber-500/35 bg-[#070b14] p-4 sm:p-6 shadow-2xl">
        <DefenseInjuryAuditView
          initialPlayers={initialPlayers}
          compactModal
          onClose={onClose}
        />
      </div>
    </div>
  );
}

export default DefenseInjuryAuditView;
