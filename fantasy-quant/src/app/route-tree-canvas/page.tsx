'use client';

import React, { useState, useEffect } from 'react';
import { Compass, ShieldCheck } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';

interface FieldZoneMetric {
  zoneId: string;
  depth: string;
  lane: string;
  targetSharePct: number;
  epaPerTarget: number;
  defensiveCoverageLeakPct: number;
}

interface ReceiverProfile {
  playerId: string;
  name: string;
  team: string;
  opponent: string;
  primaryCoverageFaced: string;
  tacticalSummary: string;
  zones: FieldZoneMetric[];
}

export default function RouteTreeCanvasPage() {
  const [selectedPlayer, setSelectedPlayer] = useState('pickens');
  const [profile, setProfile] = useState<ReceiverProfile | null>(null);
  const [players, setPlayers] = useState<{ id: string; name: string; team: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadRouteTree = (player: string) => {
    setLoading(true);
    setFetchError(null);
    fetch(`/api/route-tree-canvas?player=${player}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Route tree error (${r.status})`);
        return r.json();
      })
      .then((json) => {
        setPlayers(json.availablePlayers || []);
        setProfile(json.profile || null);
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load route tree profile.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadRouteTree(selectedPlayer);
  }, [selectedPlayer]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                9-ZONE TARGET DENSITY &amp; COVERAGE SHELLS
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Coverage-Shell Route Tree Field Canvas
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Overlays receiver <QuantTooltip term="Target Share" /> and <QuantTooltip term="EPA" /> per zone against opposing defensive coverage shell leaks.
            </p>
          </div>

          <div className="flex gap-2">
            {players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlayer(p.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                  selectedPlayer === p.id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {p.name} ({p.team})
              </button>
            ))}
          </div>
        </div>

        {loading && <QuantLoadingSkeleton rows={3} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={() => loadRouteTree(selectedPlayer)} />}

        {profile && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 9-Zone Field Canvas */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-cyan-400" />
                  {profile.name} vs {profile.opponent} ({profile.primaryCoverageFaced})
                </h2>
                <span className="text-xs font-mono text-emerald-400">End Zone ▲</span>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-emerald-950/20 border-2 border-emerald-500/30 rounded-2xl p-4">
                {profile.zones.map((z) => {
                  const isHot = z.targetSharePct >= 18;
                  return (
                    <div
                      key={z.zoneId}
                      className={`p-4 rounded-xl border transition-all ${
                        isHot
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-lg shadow-emerald-500/10'
                          : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-slate-400 uppercase">
                        {z.depth} · {z.lane}
                      </div>
                      <div className="text-2xl font-black text-white font-mono mt-1">
                        {z.targetSharePct}%
                      </div>
                      <div className="text-[11px] font-mono text-cyan-400 mt-1">
                        +{z.epaPerTarget} EPA/tgt
                      </div>
                      <div className="text-[10px] text-amber-400 font-mono mt-0.5">
                        Def Leak: {z.defensiveCoverageLeakPct}%
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="text-center text-xs font-mono text-slate-500">
                ─── Line of Scrimmage ───
              </div>
            </div>

            {/* Tactical Coverage Summary */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Coverage Shell Edge
              </h3>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono">
                Primary Shell Faced: <span className="text-cyan-400 font-bold">{profile.primaryCoverageFaced}</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{profile.tacticalSummary}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
