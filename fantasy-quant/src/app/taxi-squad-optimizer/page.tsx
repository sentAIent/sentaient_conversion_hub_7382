'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  Trash2, 
  AlertTriangle, 
  TrendingUp, 
  ArrowRight, 
  Users, 
  Lock, 
  Unlock, 
  HelpCircle,
  Zap,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { TaxiSquadOptimizerResponse, TaxiCandidateRecord } from '../api/taxi-squad-optimizer/route';

export default function TaxiSquadOptimizerPage() {
  const [data, setData] = useState<TaxiSquadOptimizerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState<TaxiCandidateRecord | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/taxi-squad-optimizer');
        const json = await res.json();
        setData(json);
        if (json.activeCandidates?.length > 0) {
          setSelectedCandidate(json.activeCandidates[0]);
        }
      } catch (err) {
        console.error('Failed to load taxi squad data', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                <ShieldCheck className="w-6 h-6 animate-pulse" />
              </span>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                  Dynasty Taxi Squad & Roster Churn Optimizer
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 font-semibold uppercase">
                    Shelter ROI
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Quantifying Multi-Year Taxi Preservation Value vs. Emergency Spot-Start Opportunity Costs
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dynasty"
              className="text-xs px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition"
            >
              Dynasty Values
            </Link>
            <Link
              href="/roster-surgeon"
              className="text-xs px-3.5 py-2 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 transition flex items-center gap-1.5"
            >
              <span>Roster Surgeon</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* League Format Strip */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-white">Rule Profile:</span>
            <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-purple-300 font-mono">
              {data?.leagueFormat}
            </span>
            <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-cyan-300 font-mono">
              {data?.shelterRuleType}
            </span>
          </div>

          <div className="text-slate-400 font-mono">
            Taxi Poach Defense Enabled: <strong className="text-emerald-400">ACTIVE</strong>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Candidates Table */}
          <div className="lg:col-span-2 space-y-4">
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                Taxi Shelter Decision Matrix
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Player</th>
                      <th className="py-2.5 px-3">Location</th>
                      <th className="py-2.5 px-3 text-right">Shelter Value</th>
                      <th className="py-2.5 px-3 text-right">Breakout %</th>
                      <th className="py-2.5 px-3 text-right">Poach Risk</th>
                      <th className="py-2.5 px-3">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {data?.activeCandidates.map((cand) => {
                      const isSelected = selectedCandidate?.id === cand.id;
                      return (
                        <tr
                          key={cand.id}
                          onClick={() => setSelectedCandidate(cand)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-purple-950/40 text-white'
                              : 'hover:bg-slate-800/40 text-slate-300'
                          }`}
                        >
                          <td className="py-3 px-3 font-bold text-white">
                            {cand.name}
                            <span className="text-[10px] text-slate-400 font-normal ml-1">
                              ({cand.position} - {cand.team}, Yr {cand.nflExperienceYears})
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                              {cand.currentRosterLocation}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-cyan-400">
                            {cand.taxiShelterPreservationValue}/100
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400">
                            {cand.projectedBreakoutProbabilityYear2}%
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-rose-400">
                            {cand.poachRiskPct}%
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                cand.recommendation.includes('LOCK')
                                  ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                                  : cand.recommendation.includes('PROMOTE')
                                  ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                  : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                              }`}
                            >
                              {cand.recommendation}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Roster Clogger Cut Recommendations */}
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                Dead-Weight Roster Cloggers (Prune Immediately)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data?.rosterCloggerCutCandidates.map((clogger) => (
                  <div
                    key={clogger.name}
                    className="p-3.5 rounded-lg bg-slate-950 border border-rose-500/20 text-xs space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">{clogger.name} ({clogger.team}, Age {clogger.age})</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold uppercase">
                        Cut Candidate
                      </span>
                    </div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      {clogger.whyCut}
                    </p>
                    <div className="text-emerald-400 text-[11px] pt-1">
                      Target Replacement: <strong className="text-white">{clogger.recommendedTaxiReplacement}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Selected Candidate Inspector */}
          <div className="space-y-4">
            {selectedCandidate ? (
              <div className="p-5 rounded-xl bg-slate-900/80 border border-purple-500/30 shadow-xl space-y-4">
                <div className="border-b border-slate-800 pb-3">
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase bg-purple-500/10 text-purple-300 border border-purple-500/20">
                    {selectedCandidate.recommendation}
                  </span>
                  <h3 className="text-xl font-black text-white mt-2">
                    {selectedCandidate.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedCandidate.position} • {selectedCandidate.team} • NFL Year {selectedCandidate.nflExperienceYears}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Taxi Shelter Value</span>
                      <span className="font-mono font-bold text-purple-400">
                        {selectedCandidate.taxiShelterPreservationValue}/100
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full"
                        style={{ width: `${selectedCandidate.taxiShelterPreservationValue}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Poach Claim Risk</span>
                      <span className="font-mono font-bold text-rose-400">
                        {selectedCandidate.poachRiskPct}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className="bg-rose-500 h-2 rounded-full"
                        style={{ width: `${selectedCandidate.poachRiskPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Week 10 Spot Start</div>
                    <div className="text-base font-black text-cyan-400 font-mono mt-0.5">
                      ~{selectedCandidate.emergencyFillInValuePpr} PPR
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Poach Compensation</div>
                    <div className="text-xs font-bold text-emerald-400 font-mono mt-1">
                      {selectedCandidate.poachCompensationPickValue}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-purple-950/30 border border-purple-500/30 text-xs">
                  <div className="font-bold text-purple-300 flex items-center gap-1.5 mb-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Actuarial Decision Thesis</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedCandidate.actionableThesis}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
