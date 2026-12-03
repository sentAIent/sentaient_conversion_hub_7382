'use client';

import React, { useState, useEffect } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ComplianceDisclaimer from '@/components/ComplianceDisclaimer';
import QuantTooltip from '@/components/common/QuantTooltip';
import StadiumWebGLCanvas from '@/components/telemetry/StadiumWebGLCanvas';
import { QuantLoadingSkeleton, QuantErrorBanner } from '@/components/common/QuantFetchState';
import { Wind, Compass, AlertTriangle, CheckCircle2, Shield, ArrowUpRight, Gauge } from 'lucide-react';

interface StadiumAerodynamics {
  stadiumId: string;
  stadiumName: string;
  team: string;
  city: string;
  isDomeOrRetractableClosed: boolean;
  fieldOrientationDeg: number;
  currentWindSpeedMph: number;
  currentWindDirectionDeg: number;
  crossfieldWindVectorMph: number;
  headwindTailwindVectorMph: number;
  deepPassAccuracyDropPct: number;
  fieldGoalDistanceDegradationYds: number;
  tacticalWeatherVerdict: string;
}

export default function StadiumAerodynamicsPage() {
  const [stadiums, setStadiums] = useState<StadiumAerodynamics[]>([]);
  const [selectedStadium, setSelectedStadium] = useState<StadiumAerodynamics | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadStadiums = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/stadium-aerodynamics')
      .then((res) => {
        if (!res.ok) throw new Error(`Stadium aerodynamics error (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (json.stadiumsTracked) {
          setStadiums(json.stadiumsTracked);
          setSelectedStadium(json.stadiumsTracked[0]);
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setFetchError(err.message || 'Unable to load stadium wind vectors.');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadStadiums();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <GlobalNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-full text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Wind size={12} className="animate-pulse" /> Stadium Aerodynamics
              </span>
              <span className="text-xs text-slate-500 font-mono">NOAA Doppler Vector Model</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-2">
              Crossfield Wind Vectors & Stadium Orientation Physics
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Wind speed alone is deceiving. Our vector projection calculates the exact perpendicular crosswind component (V_cross = V_wind · sin(θ_field - θ_wind)) disrupting deep balls and field goals.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right font-mono text-xs">
            <span className="text-slate-400 block">Aerodynamic Resolution</span>
            <span className="text-base font-bold text-cyan-400">0.1 mph Crosswind Vectoring</span>
          </div>
        </div>

        {/* Stadiums Selector Grid */}
        {loading && <QuantLoadingSkeleton rows={4} />}
        {fetchError && <QuantErrorBanner message={fetchError} onRetry={loadStadiums} />}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stadiums.map((s) => {
            const isSelected = selectedStadium?.stadiumId === s.stadiumId;
            return (
              <div
                key={s.stadiumId}
                onClick={() => setSelectedStadium(s)}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-cyan-500 shadow-xl shadow-cyan-950/30'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                    {s.team}
                  </span>
                  {s.isDomeOrRetractableClosed ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/40 font-bold">
                      DOME / ROOF CLOSED
                    </span>
                  ) : s.crossfieldWindVectorMph > 15 ? (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-400 border border-red-800/40 font-bold">
                      SEVERE CROSSWIND
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/40 font-bold">
                      CALM / PARALLEL
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-white text-base leading-tight mb-1">{s.stadiumName}</h3>
                <span className="text-xs text-slate-500 font-mono block mb-3">{s.city}</span>

                <div className="space-y-1 text-xs font-mono pt-3 border-t border-slate-800/80">
                  <div className="flex justify-between text-slate-400">
                    <span>Raw Wind Speed:</span>
                    <span className="font-bold text-white">{s.currentWindSpeedMph} MPH</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Perpendicular Cross:</span>
                    <span className={`font-bold ${s.crossfieldWindVectorMph > 15 ? 'text-red-400' : 'text-cyan-400'}`}>
                      {s.crossfieldWindVectorMph.toFixed(1)} MPH
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Stadium Deep Dive */}
        {selectedStadium && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Left 2 Cols: Vector Field Canvas & Orientation */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                  <div>
                    <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                      Stadium Field Geometry & Vector Decomposition
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-0.5">
                      {selectedStadium.stadiumName} ({selectedStadium.city})
                    </h2>
                  </div>

                  <div className="text-right font-mono text-xs">
                    <span className="text-slate-500 block">Field Orientation</span>
                    <span className="text-sm font-bold text-white">{selectedStadium.fieldOrientationDeg}° from North</span>
                  </div>
                </div>

                {/* 2D Compass & Field Vector Visualizer */}
                <div className="w-full h-64 bg-slate-950 border border-slate-800 rounded-xl relative overflow-hidden flex items-center justify-center p-4">
                  {/* Rotating Goalpost / Field Orientation Indicator */}
                  <div
                    style={{ transform: `rotate(${selectedStadium.fieldOrientationDeg}deg)` }}
                    className="w-48 h-28 border-2 border-emerald-500/60 rounded bg-emerald-950/20 relative flex items-center justify-center transition-transform duration-500"
                  >
                    <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
                      50 YD LINE
                    </span>
                    <div className="absolute top-0 bottom-0 left-0 w-px bg-white/20" />
                    <div className="absolute top-0 bottom-0 right-0 w-px bg-white/20" />
                  </div>

                  {/* Wind Vector Arrow */}
                  {!selectedStadium.isDomeOrRetractableClosed && (
                    <div
                      style={{
                        transform: `rotate(${selectedStadium.currentWindDirectionDeg}deg)`,
                        width: `${Math.min(selectedStadium.currentWindSpeedMph * 8, 160)}px`
                      }}
                      className="absolute h-1 bg-gradient-to-r from-transparent to-red-400 transition-all duration-500 pointer-events-none flex items-center justify-end"
                    >
                      <div className="w-3 h-3 border-t-2 border-r-2 border-red-400 rotate-45 transform -translate-x-1" />
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-slate-300">
                    Wind Origin: {selectedStadium.currentWindDirectionDeg}° @ {selectedStadium.currentWindSpeedMph} MPH
                  </div>

                  <div className="absolute bottom-3 right-3 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-cyan-300">
                    Crossfield Vector: {selectedStadium.crossfieldWindVectorMph.toFixed(1)} MPH
                  </div>
                </div>

                <div className="mt-6 p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <span className="text-xs font-mono text-cyan-400 font-bold uppercase tracking-wider block">
                    Microclimate Tactical Verdict
                  </span>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {selectedStadium.tacticalWeatherVerdict}
                  </p>
                </div>

                <div className="mt-6">
                  <StadiumWebGLCanvas
                    crosswindMph={selectedStadium.crossfieldWindVectorMph}
                    headwindMph={selectedStadium.headwindTailwindVectorMph}
                  />
                </div>
              </div>
            </div>

            {/* Right 1 Col: Degradation Metrics */}
            <div className="space-y-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 font-mono text-xs">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 font-sans">
                  <Gauge size={16} className="text-cyan-400" />
                  Kinematic Degradation
                </h3>

                <div className="space-y-3">
                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Deep Pass Accuracy (20+ yds):</span>
                    <span className={`font-bold ${selectedStadium.deepPassAccuracyDropPct > 20 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      -{selectedStadium.deepPassAccuracyDropPct}% Accuracy
                    </span>
                  </div>

                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">FG Distance Loss:</span>
                    <span className="font-bold text-amber-400">
                      -{selectedStadium.fieldGoalDistanceDegradationYds} Yards Equivalent
                    </span>
                  </div>

                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Parallel Vector:</span>
                    <span className="font-bold text-white">
                      {selectedStadium.headwindTailwindVectorMph > 0 ? `+${selectedStadium.headwindTailwindVectorMph.toFixed(1)} Tailwind` : `${selectedStadium.headwindTailwindVectorMph.toFixed(1)} Headwind`}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex justify-between items-center">
                    <span className="text-slate-400">Dome Status:</span>
                    <span className={`font-bold ${selectedStadium.isDomeOrRetractableClosed ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {selectedStadium.isDomeOrRetractableClosed ? '100% Protected' : 'Open Atmospheric'}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 font-sans leading-relaxed pt-2">
                  Crosswinds of 15+ mph create non-linear Magnus-effect deviation on football trajectory, directly suppressing kicker accuracy and receiver tracking geometry.
                </p>
              </div>
            </div>
          </div>
        )}

        <ComplianceDisclaimer />
      </main>
    </div>
  );
}
