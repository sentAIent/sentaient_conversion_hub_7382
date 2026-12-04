'use client';

import React, { useState, useEffect } from 'react';
import { Activity, TrendingUp } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';

interface LeagueTeamEquity {
  teamId: number;
  teamName: string;
  currentRecord: string;
  baselinePlayoffPct: number;
  simulatedPlayoffPct: number;
  playoffDeltaPct: number;
  baselineTitlePct: number;
  simulatedTitlePct: number;
  titleDeltaPct: number;
  tradeLeverageNote: string;
}

export default function RippleSimulatorPage() {
  const [scenario, setScenario] = useState('cmc_out_4w');
  const [label, setLabel] = useState('');
  const [summary, setSummary] = useState('');
  const [teams, setTeams] = useState<LeagueTeamEquity[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadRipple = (sc: string) => {
    setLoading(true);
    setFetchError(null);
    fetch(`/api/ripple-simulator?scenario=${sc}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Ripple simulator error (${r.status})`);
        return r.json();
      })
      .then((json) => {
        setLabel(json.scenarioLabel || '');
        setSummary(json.summary || '');
        setTeams(json.teams || []);
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to run season ripple simulation.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadRipple(scenario);
  }, [scenario]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                50,000-RUN SEASON EQUITY RIPPLE
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              League-Wide &quot;What-If&quot; Injury &amp; Trade Ripple Simulator
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Simulates how a major NFL injury or trade ripples across all 12 teams&apos; Week 12–17 playoff and championship odds.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'cmc_out_4w', name: 'CMC Out 4 Weeks' },
              { id: 'dak_out_season', name: 'Dak Out ROS' },
              { id: 'trade_pickens_for_rb', name: 'Trade Pickens -> Bijan' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setScenario(s.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                  scenario === s.id
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={() => loadRipple(scenario)} />}

        <div className="p-5 bg-slate-900 border border-amber-500/30 rounded-2xl">
          <div className="text-xs font-mono text-amber-400 font-bold uppercase">{label}</div>
          <p className="text-sm text-slate-200 mt-1">{summary}</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-sans uppercase text-[11px]">
                <th className="py-3 px-3">Team</th>
                <th className="py-3 px-3">Record</th>
                <th className="py-3 px-3">Playoff % (Delta)</th>
                <th className="py-3 px-3">Title Equity % (Delta)</th>
                <th className="py-3 px-3">Trade Leverage Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {teams.map((t) => (
                <tr key={t.teamId} className="hover:bg-slate-800/30">
                  <td className="py-3 px-3 font-sans font-bold text-white">{t.teamName}</td>
                  <td className="py-3 px-3 text-slate-300">{t.currentRecord}</td>
                  <td className="py-3 px-3">
                    <span className="text-white font-bold">{t.simulatedPlayoffPct}%</span>{' '}
                    <span className={t.playoffDeltaPct >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                      ({t.playoffDeltaPct >= 0 ? `+${t.playoffDeltaPct}` : t.playoffDeltaPct}%)
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-cyan-400 font-bold">{t.simulatedTitlePct}%</span>{' '}
                    <span className={t.titleDeltaPct >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                      ({t.titleDeltaPct >= 0 ? `+${t.titleDeltaPct}` : t.titleDeltaPct}%)
                    </span>
                  </td>
                  <td className="py-3 px-3 font-sans">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.tradeLeverageNote.includes('HIGH')
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : t.tradeLeverageNote.includes('Beneficiary')
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {t.tradeLeverageNote}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
