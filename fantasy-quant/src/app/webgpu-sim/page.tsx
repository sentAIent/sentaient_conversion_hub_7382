'use client';

import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Zap, 
  Activity, 
  BarChart2, 
  Play, 
  RefreshCw, 
  ShieldCheck, 
  Sliders, 
  Layers 
} from 'lucide-react';
import { runClientMonteCarlo, SimResult } from '@/lib/edge/webgpuSimulator';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import GlobalNavbar from '@/components/GlobalNavbar';

export default function WebGpuSimPage() {
  const [iterations, setIterations] = useState<number>(100000);
  const [homeMean, setHomeMean] = useState<number>(27.5);
  const [homeStdDev, setHomeStdDev] = useState<number>(7.2);
  const [awayMean, setAwayMean] = useState<number>(23.8);
  const [awayStdDev, setAwayStdDev] = useState<number>(6.8);
  const [paceFactor, setPaceFactor] = useState<number>(1.2);

  const [simResult, setSimResult] = useState<SimResult | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const executeSimulation = async () => {
    setIsSimulating(true);
    try {
      const res = await runClientMonteCarlo({
        iterations,
        homeMean,
        homeStdDev,
        awayMean,
        awayStdDev,
        paceFactor,
      });
      setSimResult(res);
    } finally {
      setIsSimulating(false);
    }
  };

  useEffect(() => {
    executeSimulation();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-cyan-400" />
                CLIENT-SIDE HARDWARE ACCELERATION
              </span>
              <span className="text-xs text-slate-500 font-mono">WebGPU & WGSL Compute Shaders</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              100,000-Iteration WebGPU Monte Carlo Engine
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Zero-latency client-side game simulation executed directly on your local device GPU without sending requests to remote servers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={executeSimulation}
              disabled={isSimulating}
              className="py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
            >
              {isSimulating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Simulating 100k Runs...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-slate-950" />
                  Run Local GPU Sim
                </>
              )}
            </button>
          </div>
        </div>

        {/* Hardware Status Banner */}
        {simResult && (
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  Compute Target: {simResult.adapterName}
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {simResult.hardwareAccelerated ? 'HARDWARE GPU' : 'LOCAL ENGINE'}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Executed {simResult.iterationsCompleted.toLocaleString()} play-by-play game simulations in <span className="font-mono text-cyan-400 font-bold">{simResult.executionTimeMs}ms</span>.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 font-mono text-right">
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Home Win Prob</div>
                <div className="text-xl font-black text-cyan-400">{(simResult.homeWinProbability * 100).toFixed(1)}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Away Win Prob</div>
                <div className="text-xl font-black text-purple-400">{(simResult.awayWinProbability * 100).toFixed(1)}%</div>
              </div>
            </div>
          </div>
        )}

        {/* Simulation Controls & Percentile Distribution Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Controls Panel */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Simulation Priors & Pace
            </h3>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Iterations: <span className="text-cyan-400 font-mono font-bold">{iterations.toLocaleString()}</span>
              </label>
              <input
                type="range"
                min={10000}
                max={200000}
                step={10000}
                value={iterations}
                onChange={e => setIterations(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Home Expected Points: <span className="text-white font-mono font-bold">{homeMean}</span>
              </label>
              <input
                type="range"
                min={10}
                max={45}
                step={0.5}
                value={homeMean}
                onChange={e => setHomeMean(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Away Expected Points: <span className="text-white font-mono font-bold">{awayMean}</span>
              </label>
              <input
                type="range"
                min={10}
                max={45}
                step={0.5}
                value={awayMean}
                onChange={e => setAwayMean(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Game Pace Factor: <span className="text-purple-400 font-mono font-bold">{paceFactor}x</span>
              </label>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={paceFactor}
                onChange={e => setPaceFactor(Number(e.target.value))}
                className="w-full accent-purple-400"
              />
            </div>
          </div>

          {/* Percentile Distribution Visualizer */}
          {simResult && (
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl lg:col-span-2 space-y-6">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-emerald-400" />
                Combined Game Total Distribution Quantiles
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 font-mono text-center">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">p10 (Floor)</div>
                  <div className="text-lg font-black text-slate-300">{simResult.quantiles.p10} pts</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">p25</div>
                  <div className="text-lg font-black text-slate-300">{simResult.quantiles.p25} pts</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-cyan-500/40 bg-cyan-950/20">
                  <div className="text-[10px] text-cyan-400 uppercase font-bold">p50 (Median)</div>
                  <div className="text-xl font-black text-cyan-400">{simResult.quantiles.p50} pts</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">p75</div>
                  <div className="text-lg font-black text-slate-300">{simResult.quantiles.p75} pts</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-emerald-500/40 bg-emerald-950/20">
                  <div className="text-[10px] text-emerald-400 uppercase font-bold">p90 (Ceiling)</div>
                  <div className="text-xl font-black text-emerald-400">{simResult.quantiles.p90} pts</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-purple-500/40 bg-purple-950/20">
                  <div className="text-[10px] text-purple-400 uppercase font-bold">p99 (Spike)</div>
                  <div className="text-xl font-black text-purple-400">{simResult.quantiles.p99} pts</div>
                </div>
              </div>

              {/* Visual Density Bar */}
              <div className="space-y-2">
                <div className="text-xs text-slate-400 flex justify-between">
                  <span>p10 ({simResult.quantiles.p10} pts)</span>
                  <span>p50 ({simResult.quantiles.p50} pts)</span>
                  <span>p99 ({simResult.quantiles.p99} pts)</span>
                </div>
                <div className="h-4 rounded-full bg-slate-950 overflow-hidden flex border border-slate-800">
                  <div className="w-1/4 bg-slate-700/60" />
                  <div className="w-1/4 bg-cyan-500/80" />
                  <div className="w-1/4 bg-emerald-500/80" />
                  <div className="w-1/4 bg-purple-500/80" />
                </div>
              </div>

              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 text-xs text-slate-400 leading-relaxed">
                <span className="font-bold text-white">Quantitative Takeaway:</span> 80% of simulated outcomes fall between {simResult.quantiles.p10} and {simResult.quantiles.p90} points. The upper tail spike at {simResult.quantiles.p99} points indicates high shoot-out potential, making game-stacking viable in tournament GPPs.
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
