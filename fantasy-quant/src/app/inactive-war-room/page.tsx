'use client';

import React, { useState, useEffect } from 'react';
import { 
  AlertOctagon, 
  Clock, 
  ArrowRight, 
  Flame, 
  ShieldAlert, 
  CheckCircle2, 
  RefreshCw,
  Zap
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import GlobalNavbar from '@/components/GlobalNavbar';

interface InactiveAlert {
  id: string;
  name: string;
  position: string;
  team: string;
  gameTime: string;
  status: 'OUT' | 'DOUBTFUL' | 'QUESTIONABLE' | 'ACTIVE';
  injury: string;
  cascadeImpact: {
    beneficiary: string;
    beneficiaryPos: string;
    targetShareDelta: string;
    snapShareDelta: string;
    projectedPointsDelta: string;
    newProjectedPoints: number;
    recommendedAction: string;
  };
}

export default function InactiveWarRoomPage() {
  const [alerts, setAlerts] = useState<InactiveAlert[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(2520); // 42 minutes
  const [loading, setLoading] = useState<boolean>(true);
  const [swappedIds, setSwappedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function loadInactives() {
      try {
        const res = await fetch('/api/inactives');
        if (res.ok) {
          const data = await res.json();
          setAlerts(data.alerts);
          const initialSwapped: Record<string, boolean> = {};
          data.alerts.forEach((a: InactiveAlert & { pivoted?: boolean }) => {
            if (a.pivoted) initialSwapped[a.id] = true;
          });
          setSwappedIds(initialSwapped);
          if (data.kickoffCountdownSeconds) {
            setSecondsLeft(data.kickoffCountdownSeconds);
          }
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }

    loadInactives();

    const interval = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatCountdown = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleExecuteSwap = async (id: string) => {
    setSwappedIds(prev => ({ ...prev, [id]: true }));
    try {
      await fetch('/api/inactives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pivot', alertId: id }),
      });
    } catch {
      // keep optimistic UI state
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Banner with Live Kickoff Countdown */}
        <div className="bg-gradient-to-r from-red-950/60 via-slate-900 to-amber-950/40 border border-red-500/30 rounded-2xl p-6 lg:p-8 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-black rounded-full bg-red-600 text-white animate-pulse">
                  <AlertOctagon className="w-3.5 h-3.5" />
                  SUNDAY INACTIVE WAR ROOM
                </span>
                <span className="text-xs text-slate-400 font-mono">90-Minute Official NFL Inactives Window</span>
              </div>
              <h1 className="text-3xl lg:text-4xl font-black text-white tracking-tight">
                Kickoff Touch Redistribution Engine
              </h1>
              <p className="text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
                When official inactives drop 90 minutes prior to kickoff, our quantitative cascade model automatically re-allocates vacated touch share, routes run-defense front shifts, and suggests 1-click roster pivots.
              </p>
            </div>

            {/* Countdown Clock Display */}
            <div className="bg-slate-950/90 border border-red-500/40 rounded-xl p-5 flex flex-col items-center justify-center min-w-[200px] shadow-lg">
              <div className="flex items-center gap-1 text-xs text-red-400 font-bold uppercase tracking-wider mb-1">
                <Clock className="w-3.5 h-3.5 animate-spin" />
                1:00 PM EST Kickoff In
              </div>
              <div className="text-4xl font-black font-mono text-white tracking-widest text-shadow">
                {formatCountdown(secondsLeft)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1 uppercase font-semibold">
                Lock window closing
              </div>
            </div>
          </div>
        </div>

        {/* Inactive Cascade Cards */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-400" />
              Active Breaking Status & Touch Funnel Cascade
            </h2>
            <span className="text-xs text-slate-400 font-mono">
              {alerts.length} High-Impact Status Changes Detected
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {alerts.map(alert => {
              const isSwapped = swappedIds[alert.id];

              return (
                <div 
                  key={alert.id}
                  className={`bg-slate-900 border rounded-xl p-6 transition-all shadow-xl ${
                    alert.status === 'OUT' 
                      ? 'border-red-500/40 shadow-red-950/20' 
                      : 'border-amber-500/40 shadow-amber-950/20'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className={`px-2.5 py-1 text-xs font-black rounded font-mono ${
                        alert.status === 'OUT' ? 'bg-red-600 text-white' : 'bg-amber-500 text-slate-950'
                      }`}>
                        {alert.status}
                      </div>
                      <div>
                        <div className="text-lg font-extrabold text-white flex items-center gap-2">
                          {alert.name}
                          <span className="text-xs font-normal text-slate-400 font-mono">
                            {alert.team} · {alert.position}
                          </span>
                        </div>
                        <div className="text-xs text-red-400 font-medium">
                          {alert.injury} · <span className="text-slate-400">{alert.gameTime}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleExecuteSwap(alert.id)}
                        disabled={isSwapped}
                        className={`py-2 px-4 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-md active:scale-95 ${
                          isSwapped
                            ? 'bg-emerald-600 text-white cursor-default'
                            : 'bg-red-600 hover:bg-red-500 text-white'
                        }`}
                      >
                        {isSwapped ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Emergency Pivot Executed
                          </>
                        ) : (
                          <>
                            <Zap className="w-3.5 h-3.5" />
                            1-Click Lineup Pivot
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Cascade Redistribution Grid */}
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                    
                    <div className="p-3.5 bg-slate-950/80 rounded-lg border border-slate-800/80">
                      <div className="text-xs text-slate-400 uppercase font-semibold mb-1">
                        Primary Beneficiary
                      </div>
                      <div className="text-base font-extrabold text-emerald-400">
                        {alert.cascadeImpact.beneficiary}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Pos: {alert.cascadeImpact.beneficiaryPos}
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-950/80 rounded-lg border border-slate-800/80">
                      <div className="text-xs text-slate-400 uppercase font-semibold mb-1 flex items-center gap-1">
                        Touch & Snap Delta
                        <QuantTooltip term="First-Read %" showIcon={true} />
                      </div>
                      <div className="text-base font-extrabold text-white flex items-center gap-2">
                        <span className="text-cyan-400 font-mono">{alert.cascadeImpact.snapShareDelta}</span> Snap
                      </div>
                      <div className="text-[11px] text-emerald-400 font-mono mt-0.5">
                        {alert.cascadeImpact.targetShareDelta} Target Share
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-950/80 rounded-lg border border-slate-800/80">
                      <div className="text-xs text-slate-400 uppercase font-semibold mb-1 flex items-center gap-1">
                        New Projected Points
                        <QuantTooltip term="VORP" showIcon={true} />
                      </div>
                      <div className="text-base font-extrabold text-white font-mono flex items-baseline gap-1.5">
                        {alert.cascadeImpact.newProjectedPoints} pts
                        <span className="text-xs text-emerald-400 font-bold">
                          ({alert.cascadeImpact.projectedPointsDelta})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Upgraded to High-Floor Starter
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-950/80 rounded-lg border border-slate-800/80">
                      <div className="text-xs text-slate-400 uppercase font-semibold mb-1 flex items-center gap-1">
                        Algorithmic Action
                      </div>
                      <div className="text-xs text-slate-300 leading-snug">
                        {alert.cascadeImpact.recommendedAction}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
