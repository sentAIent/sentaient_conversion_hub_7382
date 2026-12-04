'use client';

import React, { useState, useEffect } from 'react';
import { BarChart3, Upload, CheckCircle2, Flame } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';

interface AutopsyLineup {
  lineupId: string;
  stackType: string;
  projectedScore: number;
  actualScore: number;
  winningScore: number;
  avgOwnershipPct: number;
  processScore: number;
  luckDelta: number;
  verdict: string;
}

interface AutopsyData {
  slateName: string;
  lineupsAnalyzed: number;
  avgProcessScore: number;
  avgOwnershipPct: number;
  avgLuckDelta: number;
  stackAttribution: { stackType: string; avgScore: number; roiPct: number; count: number }[];
  lineups: AutopsyLineup[];
}

export default function DfsAutopsyPage() {
  const [data, setData] = useState<AutopsyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [csvInput, setCsvInput] = useState(
    'LineupID,ActualScore,ProjectedScore,AvgOwnershipPct,StackType\nDK-101,184.2,158.4,9.4,QB + 2 WR + Bring-Back\nDK-102,132.6,154.1,7.8,QB + WR + Bring-Back\nDK-103,128.4,141.0,24.6,Unstacked Chalk'
  );

  const loadAutopsy = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/dfs-autopsy')
      .then((r) => {
        if (!r.ok) throw new Error(`DFS autopsy error (${r.status})`);
        return r.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load DFS autopsy.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadAutopsy();
  }, []);

  const handleAnalyzeCsv = async () => {
    setFetchError(null);
    try {
      const res = await fetch('/api/dfs-autopsy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText: csvInput }),
      });
      if (!res.ok) throw new Error(`CSV grading error (${res.status})`);
      setData(await res.json());
    } catch (err: any) {
      setFetchError(err.message || 'Failed to grade CSV lineups.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                POST-SLATE VARIANCE &amp; ROI ATTRIBUTION
              </span>
              <span className="text-xs text-slate-500 font-mono">Process vs. Luck Grader</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Post-Slate DFS Contest Autopsy
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Paste your DraftKings or FanDuel contest results CSV to grade <QuantTooltip term="MME Uniqueness" />, stack ROI, and process vs. variance.
            </p>
          </div>
        </div>

        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadAutopsy} />}

        {/* CSV Input */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-400" />
              Contest Results CSV Input
            </h2>
            <button
              type="button"
              onClick={handleAnalyzeCsv}
              className="py-2 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition-all"
            >
              Grade Process vs. Luck
            </button>
          </div>
          <textarea
            rows={4}
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {data && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase font-semibold">Avg Process Score</div>
                <div className="text-3xl font-black text-emerald-400 font-mono mt-1">{data.avgProcessScore}/100</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase font-semibold">Avg Lineup Ownership</div>
                <div className="text-3xl font-black text-cyan-400 font-mono mt-1">{data.avgOwnershipPct}%</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase font-semibold">Avg Variance / Luck Delta</div>
                <div className={`text-3xl font-black font-mono mt-1 ${data.avgLuckDelta >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {data.avgLuckDelta >= 0 ? `+${data.avgLuckDelta}` : data.avgLuckDelta} pts
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 overflow-x-auto">
              <h3 className="text-base font-bold text-white mb-4">Lineup-by-Lineup Autopsy</h3>
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-sans uppercase text-[11px]">
                    <th className="py-2.5 px-3">Lineup</th>
                    <th className="py-2.5 px-3">Stack Type</th>
                    <th className="py-2.5 px-3">Proj / Actual</th>
                    <th className="py-2.5 px-3">Own %</th>
                    <th className="py-2.5 px-3">Process</th>
                    <th className="py-2.5 px-3">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.lineups.map((l) => (
                    <tr key={l.lineupId} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 font-bold text-white">{l.lineupId}</td>
                      <td className="py-2.5 px-3 font-sans text-slate-300">{l.stackType}</td>
                      <td className="py-2.5 px-3 text-cyan-400">
                        {l.projectedScore} / <span className="text-white font-bold">{l.actualScore}</span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">{l.avgOwnershipPct}%</td>
                      <td className="py-2.5 px-3 text-emerald-400 font-bold">{l.processScore}</td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-bold">
                          {l.verdict}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
