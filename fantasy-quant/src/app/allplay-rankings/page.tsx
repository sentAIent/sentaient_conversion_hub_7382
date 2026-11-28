'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Trophy, AlertTriangle, CheckCircle2, TrendingUp, Sparkles, Filter, ShieldCheck, Flame } from 'lucide-react';
import { LeagueAllPlayTeam } from '@/app/api/allplay-rankings/route';

export default function AllPlayRankingsPage() {
  const [standings, setStandings] = useState<LeagueAllPlayTeam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/allplay-rankings')
      .then(res => res.json())
      .then(d => {
        if (d.standings) setStandings(d.standings);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono flex items-center gap-1">
              <Trophy size={12} /> True Skill All-Play Matrix
            </span>
            <span className="text-xs text-slate-500 font-mono">11-Game Weekly Simulation</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            True Skill "All-Play" & Schedule Luck Power Rankings
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Head-to-head records are frequently distorted by pure schedule luck. We simulate what every team's record would be if they played all 11 opponents every single week, unmasking "paper tiger" division leaders and revealing unlucky contenders.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating 11-Way Weekly Round-Robin Records & Schedule Luck Distributions...
          </div>
        ) : (
          <div className="space-y-6">
            {standings.map(team => (
              <div 
                key={team.teamId}
                className="bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-6 shadow-xl space-y-4 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{team.teamName}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        Seed #{team.actualStandingSeed} ({team.actualRecord})
                      </span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    team.tierClassification.includes('TRUE TITLE')
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : team.tierClassification.includes('UNLUCKY')
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}>
                    {team.tierClassification}
                  </span>
                </div>

                {/* All-Play & Luck Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs text-center">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">All-Play Record:</span>
                    <div className="text-base font-black text-white mt-0.5">{team.allPlayRecord}</div>
                    <div className="text-[10px] text-amber-400 font-bold">Rank #{team.allPlayRank}</div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Points For / Against:</span>
                    <div className="text-xs font-bold text-slate-300 mt-0.5">{team.pointsScoredFor} / {team.pointsScoredAgainst}</div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Schedule Luck Index:</span>
                    <div className={`text-base font-black mt-0.5 ${team.scheduleLuckScorePct > 20 ? 'text-amber-400' : team.scheduleLuckScorePct < -15 ? 'text-cyan-400' : 'text-slate-300'}`}>
                      {team.scheduleLuckScorePct > 0 ? `+${team.scheduleLuckScorePct}%` : `${team.scheduleLuckScorePct}%`}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">True Skill Power:</span>
                    <div className="text-base font-black text-emerald-400 mt-0.5">{team.trueSkillPowerRating} / 100</div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-amber-400">Forensic Audit: </strong>
                  {team.forensicSummary}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
