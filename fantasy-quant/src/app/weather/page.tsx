'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { Wind, CloudRain, Thermometer, Compass, AlertTriangle, ArrowDownRight, ArrowUpRight, Gauge, ShieldAlert } from 'lucide-react';
import { WeatherVenue } from '@/app/api/weather-engine/route';

export default function WeatherEnginePage() {
  const [venues, setVenues] = useState<WeatherVenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'SEVERE' | 'MODERATE' | 'GREEN'>('ALL');

  useEffect(() => {
    fetch('/api/weather-engine')
      .then(res => res.json())
      .then(d => {
        if (d.venues) setVenues(d.venues);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = venues.filter(v => {
    if (severityFilter === 'ALL') return true;
    return v.aerodynamicImpact.windWarningSeverity === severityFilter;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-6xl mx-auto p-6 md:p-10 space-y-6">
        {/* Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 font-mono flex items-center gap-1">
              <Wind size={12} /> Stadium Microclimate & Aerodynamics
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Weather Radar</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Weather & Wind Vector Aerodynamic Engine
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Goes far beyond basic forecasts by analyzing crosswind vectors against stadium orientation, cold air density, and turf friction. Quantifies exact deep-passing and field-goal degradation rates (&gt;14mph wind thresholds).
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Compass size={14} className="text-slate-400" />
            <span className="text-xs font-mono font-bold text-slate-400 uppercase">Wind Severity:</span>
            <div className="flex gap-1.5 ml-2">
              {(['ALL', 'SEVERE', 'MODERATE', 'GREEN'] as const).map(sev => (
                <button
                  key={sev}
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    severityFilter === sev
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'bg-black/40 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs font-mono text-sky-400 font-bold bg-sky-500/10 border border-sky-500/20 px-3 py-1 rounded-full">
            {filtered.length} Stadiums Monitored
          </div>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-500 font-mono text-xs">
            Calculating Stadium Aerodynamic Wind Tunnels & Air Density...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map(venue => (
              <div 
                key={venue.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-sky-500/40 rounded-2xl p-6 shadow-xl space-y-5 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Matchup & Stadium Badge */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-white">{venue.game}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {venue.stadiumType}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-0.5">{venue.venueName}</div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 ${
                      venue.aerodynamicImpact.windWarningSeverity === 'SEVERE'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        : venue.aerodynamicImpact.windWarningSeverity === 'MODERATE'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    }`}>
                      {venue.aerodynamicImpact.windWarningSeverity === 'SEVERE' && <AlertTriangle size={12} />}
                      {venue.aerodynamicImpact.windWarningSeverity}
                    </span>
                  </div>

                  {/* Microclimate Gauge Bar */}
                  <div className="grid grid-cols-4 gap-2 text-center p-3 rounded-xl bg-black/40 border border-white/5 font-mono text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Temp</div>
                      <div className="text-sm font-bold text-white mt-0.5">{venue.temperatureF}°F</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Wind</div>
                      <div className={`text-sm font-bold mt-0.5 ${venue.windSpeedMph >= 18 ? 'text-rose-400' : 'text-sky-400'}`}>
                        {venue.windSpeedMph} mph
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Gusts</div>
                      <div className="text-sm font-bold text-amber-400 mt-0.5">{venue.windGustMph} mph</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Precip</div>
                      <div className="text-sm font-bold text-sky-300 mt-0.5">{venue.precipitationPct}%</div>
                    </div>
                  </div>

                  {/* Vector Details */}
                  <div className="text-xs font-mono text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-1">
                    <div className="text-[11px] text-slate-500 uppercase">Wind Vector Orientation:</div>
                    <div className="text-sky-300 font-semibold">{venue.windDirectionVector}</div>
                  </div>

                  {/* Aerodynamic Degradation Model */}
                  <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2 font-mono text-xs">
                    <div className="text-slate-400 font-bold uppercase text-[11px]">Aerodynamic Degradation Factors:</div>
                    
                    <div className="flex justify-between items-center text-slate-300">
                      <span>Deep Ball Completion Drop (&gt;20 yds):</span>
                      <span className={`font-bold ${venue.aerodynamicImpact.deepPassingCompletionDropPct > 20 ? 'text-rose-400' : 'text-slate-400'}`}>
                        -{venue.aerodynamicImpact.deepPassingCompletionDropPct}%
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-300">
                      <span>Field Goal Success Drop (&gt;43 yds):</span>
                      <span className={`font-bold ${venue.aerodynamicImpact.fieldGoalOver43YdsAccuracyDropPct > 25 ? 'text-rose-400' : 'text-slate-400'}`}>
                        -{venue.aerodynamicImpact.fieldGoalOver43YdsAccuracyDropPct}%
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-300">
                      <span>Game Pacing Reduction:</span>
                      <span className="text-amber-400 font-bold">
                        -{venue.aerodynamicImpact.totalPacingDropPlays} Offensive Plays
                      </span>
                    </div>
                  </div>

                  {/* Upgrades & Downgrades */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-500/20 space-y-1">
                      <span className="text-rose-400 font-bold flex items-center gap-1">
                        <ArrowDownRight size={13} /> Weather Fades / Downgrades:
                      </span>
                      {venue.quantFantasyDirectives.downgradeAssets.length > 0 ? (
                        venue.quantFantasyDirectives.downgradeAssets.map((asset, i) => (
                          <div key={i} className="text-slate-300 text-[11px]">• {asset}</div>
                        ))
                      ) : (
                        <div className="text-slate-500 text-[11px]">None (Pristine conditions)</div>
                      )}
                    </div>

                    <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/20 space-y-1">
                      <span className="text-emerald-400 font-bold flex items-center gap-1">
                        <ArrowUpRight size={13} /> Weather Upgrades / Volume:
                      </span>
                      {venue.quantFantasyDirectives.upgradeAssets.map((asset, i) => (
                        <div key={i} className="text-slate-300 text-[11px]">• {asset}</div>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 font-mono leading-relaxed bg-sky-950/10 border border-sky-500/20 p-3 rounded-lg">
                    <strong className="text-sky-300">Tactical Summary: </strong>
                    {venue.quantFantasyDirectives.tacticalSummary}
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
