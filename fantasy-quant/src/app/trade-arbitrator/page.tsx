'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Scale, ShieldCheck, AlertTriangle, Check, Copy, MessageSquare, ArrowRight, Gavel, UserX } from 'lucide-react';
import { TradeArbitrationCase } from '@/app/api/trade-arbitrator/route';

export default function TradeArbitratorPage() {
  const [cases, setCases] = useState<TradeArbitrationCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/trade-arbitrator')
      .then(res => res.json())
      .then(d => {
        if (d.cases) setCases(d.cases);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleCopyRuling = (id: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono flex items-center gap-1">
              <Gavel size={12} /> League Integrity High Court
            </span>
            <span className="text-xs text-slate-500 font-mono">Neutral Veto & Collusion Arbiter</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            AI "Trade Veto & Collusion" Arbitrator
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Eliminates toxic league arguments, whining, and unfair veto wars. Our impartial quant court evaluates team standings, net weekly PPG impact, playoff odds shifts, and dynasty age curves to issue official, sealed rulings ready to post directly into commissioner league chat.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Reviewing Trade Asymmetry Curves & Collusion Probability Vectors...
          </div>
        ) : (
          <div className="space-y-6">
            {cases.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div className="text-base font-bold text-white max-w-2xl">
                    {item.disputeTitle}
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 ${
                    item.integrityRuling.includes('VETO UNJUSTIFIED')
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                  }`}>
                    {item.integrityRuling.includes('VETO UNJUSTIFIED') ? <ShieldCheck size={13} /> : <AlertTriangle size={13} />}
                    {item.integrityRuling}
                  </span>
                </div>

                {/* Team A vs Team B Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
                    <div className="flex justify-between items-center text-slate-400">
                      <span className="font-bold text-white">{item.teamA.managerName}</span>
                      <span>({item.teamA.record})</span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      <strong>Sending: </strong>{item.teamA.playersSending.join(', ')}
                    </div>
                    <div className="pt-2 text-[11px] flex justify-between border-t border-slate-800 text-slate-400">
                      <span>Net PPG Delta: <strong className="text-white">{item.teamA.netWeeklyPPGDelta > 0 ? `+${item.teamA.netWeeklyPPGDelta}` : item.teamA.netWeeklyPPGDelta} PPG</strong></span>
                      <span>Playoff Odds: <strong className="text-white">{item.teamA.playoffOddsDeltaPct > 0 ? `+${item.teamA.playoffOddsDeltaPct}%` : `${item.teamA.playoffOddsDeltaPct}%`}</strong></span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
                    <div className="flex justify-between items-center text-slate-400">
                      <span className="font-bold text-white">{item.teamB.managerName}</span>
                      <span>({item.teamB.record})</span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      <strong>Sending: </strong>{item.teamB.playersSending.join(', ')}
                    </div>
                    <div className="pt-2 text-[11px] flex justify-between border-t border-slate-800 text-slate-400">
                      <span>Net PPG Delta: <strong className="text-white">{item.teamB.netWeeklyPPGDelta > 0 ? `+${item.teamB.netWeeklyPPGDelta}` : item.teamB.netWeeklyPPGDelta} PPG</strong></span>
                      <span>Playoff Odds: <strong className="text-white">{item.teamB.playoffOddsDeltaPct > 0 ? `+${item.teamB.playoffOddsDeltaPct}%` : `${item.teamB.playoffOddsDeltaPct}%`}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Collusion Probability Meter */}
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 font-mono text-xs flex justify-between items-center">
                  <span className="text-slate-400">Collusion Probability Vector:</span>
                  <span className={`font-bold text-sm ${item.collusionProbabilityPct > 50 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {item.collusionProbabilityPct}% {item.collusionProbabilityPct > 50 ? '(COLLUSIVE DUMPING)' : '(SAFE / LEGITIMATE STRATEGY)'}
                  </span>
                </div>

                {/* Sealed Court Rationale */}
                <p className="text-xs text-slate-300 font-mono leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                  <strong className="text-amber-400">High Court Rationale: </strong>
                  {item.sealedCourtRationale}
                </p>

                {/* Shareable Ruling for League Chat */}
                <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 space-y-2 font-mono text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-indigo-400 font-bold flex items-center gap-1.5">
                      <MessageSquare size={14} /> Official Sealed Verdict for Commissioner League Chat
                    </span>
                    <button
                      onClick={() => handleCopyRuling(item.id, item.shareableCommissionerRulingText)}
                      className="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/30 rounded text-[11px] font-bold flex items-center gap-1 transition-all"
                    >
                      {copiedId === item.id ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedId === item.id ? 'Copied to Clipboard' : 'Copy Ruling'}</span>
                    </button>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed pt-1 select-all">
                    "{item.shareableCommissionerRulingText}"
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
