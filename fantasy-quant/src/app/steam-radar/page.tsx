'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import { Flame, Zap, Clock, ArrowUpRight, ArrowDownRight, TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';
import { SteamAlert } from '@/app/api/steam-radar/route';

export default function SteamRadarPage() {
  const [alerts, setAlerts] = useState<SteamAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/steam-radar')
      .then(res => res.json())
      .then(d => {
        if (d.alerts) setAlerts(d.alerts);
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
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono flex items-center gap-1">
              <Flame size={12} className="animate-pulse" /> Line Latency Arbitrage
            </span>
            <span className="text-xs text-slate-500 font-mono">Real-Time Sharp Steam Radar</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Market Steam Velocity & News Front-Running
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            When major injury news breaks, market-maker sportsbooks (Circa, Pinnacle) adjust lines in seconds, while retail apps (DraftKings, FanDuel, PrizePicks) lag by 45 to 180 seconds. We detect rapid steam velocity to capture stale lines before retail book adjustments close.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Scanning Sharp Syndicate Feeds & Calculating Retail Line Latency...
          </div>
        ) : (
          <div className="space-y-6">
            {alerts.map(item => (
              <div 
                key={item.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 font-mono">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-white">{item.player}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {item.team} - {item.market}
                      </span>
                    </div>
                    <div className="text-xs text-rose-400 mt-1 flex items-center gap-1.5">
                      <Clock size={12} /> Stale Books: <strong className="text-white">{item.retailSportsbookLagging}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                      <Flame size={13} className="animate-pulse" />
                      {item.steamVelocityRating}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      +{item.edgePct}% Edge
                    </span>
                  </div>
                </div>

                {/* Line Comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-black/40 rounded-xl border border-white/5 font-mono text-xs text-center">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Stale Retail Line:</span>
                    <div className="text-xl font-black text-amber-400 mt-0.5">{item.retailBookLine}</div>
                  </div>
                  <div>
                    <span className="text-rose-400 uppercase text-[10px] font-bold">Sharp Steamed Line:</span>
                    <div className="text-xl font-black text-rose-400 mt-0.5">{item.sharpSteamedLine}</div>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px]">Arbitrage Drift:</span>
                    <div className="text-xl font-black text-emerald-400 mt-0.5">
                      {item.lineDriftDelta > 0 ? `+${item.lineDriftDelta}` : item.lineDriftDelta} Yards
                    </div>
                  </div>
                </div>

                {/* Trigger & Directive */}
                <div className="p-3.5 bg-black/30 rounded-xl border border-white/5 space-y-1 font-mono text-xs">
                  <div className="text-slate-400 text-[11px] font-bold">News Catalyst:</div>
                  <p className="text-slate-300 leading-relaxed text-[11px]">{item.triggerReason}</p>
                </div>

                <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 rounded-xl font-mono text-xs flex items-center justify-between">
                  <span className="text-slate-300">
                    <strong>Actionable Directive: </strong>{item.recommendedAction}
                  </span>
                  <span className="text-emerald-400 font-bold hidden sm:inline">Urgent Execution Window</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
