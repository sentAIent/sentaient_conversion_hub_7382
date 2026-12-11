'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search, Sparkles } from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import type { MultiFormatFantasyProjection } from '@/lib/quant/nflSlateLedgerEngine';
import type { PredictionTargetType } from '@/lib/quant/predictionExplainabilityEngine';

interface FantasyScoringBoardProps {
  projections: MultiFormatFantasyProjection[];
  initialGameFilter?: string;
  onExplainPrediction?: (targetId: string, targetType: PredictionTargetType) => void;
}

type ScoringFormatKey = 'pprProj' | 'halfPprProj' | 'stdProj' | 'tepProj' | 'pass6Proj' | 'ceilingP90' | 'dkValuePer1k';

export function FantasyScoringBoard({
  projections,
  initialGameFilter = 'ALL',
  onExplainPrediction,
}: FantasyScoringBoardProps) {
  const [posFilter, setPosFilter] = useState<'ALL' | 'QB' | 'RB' | 'WR' | 'TE'>('ALL');
  const [gameFilter, setGameFilter] = useState(initialGameFilter);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<ScoringFormatKey>('pprProj');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const gamesList = useMemo(
    () => ['ALL', ...Array.from(new Set(projections.map((p) => p.gameId)))],
    [projections]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projections
      .filter((p) => {
        if (posFilter !== 'ALL' && p.position !== posFilter) return false;
        if (gameFilter !== 'ALL' && p.gameId !== gameFilter) return false;
        if (q && !p.playerName.toLowerCase().includes(q) && !p.team.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a[sortKey] - b[sortKey];
        return sortDir === 'asc' ? diff : -diff;
      });
  }, [projections, posFilter, gameFilter, search, sortKey, sortDir]);

  const toggleSort = (key: ScoringFormatKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Player', 'Pos', 'Team', 'Opp', 'PPR', 'Half-PPR', 'Standard', 'TE-Prem', '6pt-PassTD',
      'P10 Floor', 'P90 Ceiling', 'DK Salary', 'DK Val', 'FD Salary', 'FD Val', 'Actual PPR', 'MAE Error',
    ];
    const rows = filtered.map((p) => [
      p.playerName, p.position, p.team, p.opponent, p.pprProj, p.halfPprProj, p.stdProj,
      p.tepProj, p.pass6Proj, p.floorP10, p.ceilingP90, p.dkSalary, p.dkValuePer1k,
      p.fdSalary, p.fdValuePer1k, p.actualPpr ?? '', p.absErrorPpr ?? '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fantasyquant-week14-all-scoring-projections.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const fmtStats = (p: MultiFormatFantasyProjection) => {
    const s = p.statLine;
    if (p.position === 'QB') {
      return `${s.passYds} PaYds · ${s.passTds} TD · ${s.rushYds} RuYds`;
    }
    if (p.position === 'RB') {
      return `${s.rushYds} RuYds · ${s.rec} Rec · ${s.recYds} ReYds · ${(s.rushTds + s.recTds).toFixed(2)} TD`;
    }
    return `${s.targets} Tgt · ${s.rec} Rec · ${s.recYds} ReYds · ${s.recTds.toFixed(2)} TD`;
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/75 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 min-w-[200px]">
            <Search size={13} className="text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player or team..."
              className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full"
            />
          </div>

          <div className="flex gap-1">
            {(['ALL', 'QB', 'RB', 'WR', 'TE'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosFilter(pos)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono ${
                  posFilter === pos
                    ? 'bg-purple-600 text-white font-bold'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter fantasy scoring by game"
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
          >
            {gamesList.map((g) => (
              <option key={g} value={g}>
                {g === 'ALL' ? 'All 14 Games' : g.replace('2026_14_', '').replace('_', ' @ ')}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-bold transition-colors"
        >
          <Download size={13} /> Export Fantasy CSV ({filtered.length})
        </button>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
              <th className="pb-3 px-2 text-left">Player &amp; Projected Stat Line</th>
              <th className="pb-3 px-2 text-right">
                <button type="button" onClick={() => toggleSort('pprProj')} className="inline-flex items-center gap-1 hover:text-white">
                  Full PPR <ArrowUpDown size={10} />
                </button>
              </th>
              <th className="pb-3 px-2 text-right">
                <button type="button" onClick={() => toggleSort('halfPprProj')} className="inline-flex items-center gap-1 hover:text-white">
                  Half-PPR <ArrowUpDown size={10} />
                </button>
              </th>
              <th className="pb-3 px-2 text-right">
                <button type="button" onClick={() => toggleSort('stdProj')} className="inline-flex items-center gap-1 hover:text-white">
                  Standard <ArrowUpDown size={10} />
                </button>
              </th>
              <th className="pb-3 px-2 text-right">
                <span className="inline-flex items-center gap-1">
                  <button type="button" onClick={() => toggleSort('tepProj')} className="inline-flex items-center gap-1 hover:text-white">
                    TE-Prem <ArrowUpDown size={10} />
                  </button>
                  <QuantTooltip termKey="te_premium_scoring" />
                </span>
              </th>
              <th className="pb-3 px-2 text-right">
                <button type="button" onClick={() => toggleSort('pass6Proj')} className="inline-flex items-center gap-1 hover:text-white">
                  6pt PassTD <ArrowUpDown size={10} />
                </button>
              </th>
              <th className="pb-3 px-2 text-right">
                <button type="button" onClick={() => toggleSort('ceilingP90')} className="inline-flex items-center gap-1 hover:text-white">
                  P10 – P90 <ArrowUpDown size={10} />
                </button>
              </th>
              <th className="pb-3 px-2 text-right">
                <button type="button" onClick={() => toggleSort('dkValuePer1k')} className="inline-flex items-center gap-1 hover:text-white">
                  DK / FD Val <ArrowUpDown size={10} />
                </button>
              </th>
              <th className="pb-3 px-2 text-right">Actual / MAE</th>
              {onExplainPrediction && <th className="pb-3 px-2 text-right">Why</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.projId} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-2 text-left">
                  <div className="font-sans font-bold text-white">
                    {p.playerName} <span className="text-[10px] font-mono text-cyan-300">({p.position} · {p.team})</span>
                  </div>
                  <div className="text-[10px] text-slate-400">{fmtStats(p)}</div>
                </td>
                <td className="py-3 px-2 text-right text-white font-black">{p.pprProj.toFixed(1)}</td>
                <td className="py-3 px-2 text-right text-cyan-300 font-bold">{p.halfPprProj.toFixed(1)}</td>
                <td className="py-3 px-2 text-right text-slate-300">{p.stdProj.toFixed(1)}</td>
                <td className="py-3 px-2 text-right text-purple-300 font-bold">{p.tepProj.toFixed(1)}</td>
                <td className="py-3 px-2 text-right text-amber-300">{p.pass6Proj.toFixed(1)}</td>
                <td className="py-3 px-2 text-right text-slate-300">
                  {p.floorP10.toFixed(1)} – <span className="text-emerald-400 font-bold">{p.ceilingP90.toFixed(1)}</span>
                </td>
                <td className="py-3 px-2 text-right text-[11px]">
                  <div className="text-slate-200">${p.dkSalary} ({p.dkValuePer1k}x)</div>
                  <div className="text-slate-500">${p.fdSalary} ({p.fdValuePer1k}x)</div>
                </td>
                <td className="py-3 px-2 text-right">
                  {p.actualPpr != null ? (
                    <span className="text-emerald-300 font-bold">
                      {p.actualPpr.toFixed(1)} <span className="text-slate-400">(±{p.absErrorPpr})</span>
                    </span>
                  ) : (
                    <span className="text-slate-500">PRE-KICK</span>
                  )}
                </td>
                {onExplainPrediction && (
                  <td className="py-3 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => onExplainPrediction(p.projId, 'FANTASY_PROJECTION')}
                      className="inline-flex items-center gap-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-[10px] font-semibold text-indigo-300 hover:bg-indigo-500/25"
                    >
                      <Sparkles size={10} /> Explain
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
