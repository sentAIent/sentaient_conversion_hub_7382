'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Activity, Stethoscope, AlertTriangle, Quote, CheckCircle2, ShieldAlert, ArrowRight, BrainCircuit } from 'lucide-react';
import { InjuryReportItem } from '@/app/api/injury-calibrator/route';

export default function InjuryCalibratorPage() {
  const [reports, setReports] = useState<InjuryReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/injury-calibrator')
      .then(res => res.json())
      .then(d => {
        if (d.reports) setReports(d.reports);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-500/10 text-violet-400 border border-violet-500/20 font-mono flex items-center gap-1">
              <BrainCircuit size={12} /> NLP Sentiment & Bayesian Modeling
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Injury Feed</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            "Coach-Speak" NLP Sentiment & Injury Calibrator
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Coaches mislead the public with platitudes like "day-to-day" and "trending positively." We run NLP sentiment scoring on press conference quotes against each head coach's historical injury transparency, delivering true Bayesian play probabilities and decoy risk percentages.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Ingesting Friday Press Conference Transcripts & Running Bayesian Injury Matrix...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reports.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-violet-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Top Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-black text-white">{item.playerName}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {item.team}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">
                        HC: {item.headCoach} | {item.injuryType}
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      {item.officialDesignation}
                    </span>
                  </div>

                  {/* Press Conference Quote */}
                  <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-1.5 font-mono text-xs">
                    <div className="text-slate-500 text-[11px] flex items-center gap-1 font-bold">
                      <Quote size={12} className="text-violet-400" /> Latest Presser Quote:
                    </div>
                    <p className="text-slate-300 text-xs italic leading-relaxed">
                      {item.latestCoachQuote}
                    </p>
                    <div className="text-[11px] text-slate-500 pt-1 flex justify-between">
                      <span>Coach Deception Index:</span>
                      <span className={`font-bold ${item.coachOptimismIndex > 65 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {item.coachOptimismIndex} / 100 {item.coachOptimismIndex > 65 ? '(High Cliché Risk)' : '(Trustworthy)'}
                      </span>
                    </div>
                  </div>

                  {/* Bayesian Actuarial Metrics */}
                  <div className="grid grid-cols-2 gap-3 text-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Play Likelihood</div>
                      <div className={`text-xl font-black mt-0.5 ${item.bayesianPlayLikelihood >= 75 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {item.bayesianPlayLikelihood}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Decoy / Snap Cap Risk</div>
                      <div className={`text-xl font-black mt-0.5 ${item.snapLimitationRisk > 40 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {item.snapLimitationRisk}%
                      </div>
                    </div>
                  </div>

                  {/* Sunday Recommendation Directive */}
                  <div className={`p-3 rounded-xl border space-y-1 font-mono text-xs ${
                    item.sundayActionDirective === 'START WITH CONFIDENCE'
                      ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                  }`}>
                    <div className="font-bold flex items-center gap-1.5 uppercase text-[11px]">
                      {item.sundayActionDirective === 'START WITH CONFIDENCE' ? (
                        <CheckCircle2 size={13} className="text-emerald-400" />
                      ) : (
                        <AlertTriangle size={13} className="text-rose-400" />
                      )}
                      Directive: {item.sundayActionDirective}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Re-Injury Risk: <strong className="text-white">{item.reInjuryRiskFactor}</strong>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                    <strong className="text-slate-300">Bayesian Rationale: </strong>
                    {item.quantRationale}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
