'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  RotateCw, 
  Flame, 
  AlertOctagon, 
  Clock, 
  CheckCircle2, 
  Activity, 
  Zap, 
  Layers,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import GlobalNavbar from '@/components/GlobalNavbar';

interface SimulatorLog {
  id: string;
  time: string;
  title: string;
  category: 'INACTIVES' | 'ODDS_STEAM' | 'GAME_PACE' | 'MLOPS_DRIFT';
  details: string;
}

export default function GameDaySimulatorPage() {
  const [logs, setLogs] = useState<SimulatorLog[]>([
    {
      id: 'log-1',
      time: '11:30:00 EST',
      title: 'Initial Slate Setup Complete',
      category: 'GAME_PACE',
      details: 'Week 11 Sunday Main Slate initialized. 12 games active.',
    },
  ]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/admin/gameday-simulator')
      .then((res) => res.json())
      .then((data) => {
        if (data.logs) setLogs(data.logs);
      })
      .catch(() => {});
  }, []);

  const dispatchSimulatedEvent = async (eventType: SimulatorLog['category']) => {
    setIsProcessing(true);
    try {
      if (eventType === 'MLOPS_DRIFT') {
        await fetch('/api/mlops/auto-retrain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ triggerReason: 'SIMULATOR_TEST_DRIFT', currentPsi: 0.284 }),
        });
      }
      const res = await fetch('/api/admin/gameday-simulator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType }),
      });
      const data = await res.json();
      if (data.logs) {
        setLogs(data.logs);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSimulateInactives = () => dispatchSimulatedEvent('INACTIVES');
  const handleSimulateSteam = () => dispatchSimulatedEvent('ODDS_STEAM');
  const handleSimulateGameComeback = () => dispatchSimulatedEvent('GAME_PACE');
  const handleSimulateModelDrift = () => dispatchSimulatedEvent('MLOPS_DRIFT');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-red-500/10 text-red-400 border border-red-500/30 flex items-center gap-1.5">
                <Play className="w-3 h-3 text-red-400 fill-red-400" />
                ADMIN EVENT DISPATCHER
              </span>
              <span className="text-xs text-slate-500 font-mono">Live Demo & QA Control Deck</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Game Day Live Event Simulator
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manually trigger real-world NFL game events, sharp line steam, inactives cascades, and MLOps distribution shifts to observe real-time UI reactions across the platform.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
              Controller Ready
            </span>
          </div>
        </div>

        {/* Trigger Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <AlertOctagon className="w-6 h-6 text-red-400" />
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20 font-bold">
                  CASCADE
                </span>
              </div>
              <h3 className="font-bold text-white text-base">Kickoff Inactive Cascade</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Declare star RB Out at 11:30 AM and recalculate backup touch redistribution.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={handleSimulateInactives}
                disabled={isProcessing}
                className="w-full py-2 px-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg transition-all shadow active:scale-95"
              >
                Trigger Inactive Cascade
              </button>
              <Link
                href="/inactive-war-room"
                className="text-[11px] text-slate-400 hover:text-white flex items-center justify-center gap-1 font-mono"
              >
                View Inactive War Room <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Flame className="w-6 h-6 text-amber-400" />
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                  SHARP RLM
                </span>
              </div>
              <h3 className="font-bold text-white text-base">Sharp Money Steam</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Inject institutional reverse line movement steam into the live odds screen.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={handleSimulateSteam}
                disabled={isProcessing}
                className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow active:scale-95"
              >
                Emit RLM Steam Alert
              </button>
              <Link
                href="/live-odds-terminal"
                className="text-[11px] text-slate-400 hover:text-white flex items-center justify-center gap-1 font-mono"
              >
                View Bloomberg Terminal <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Zap className="w-6 h-6 text-purple-400" />
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-bold">
                  IN-GAME
                </span>
              </div>
              <h3 className="font-bold text-white text-base">2-Minute Drill Pace</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Advance game clock to redzone 2-minute drill to recalculate drive expectancy.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={handleSimulateGameComeback}
                disabled={isProcessing}
                className="w-full py-2 px-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg transition-all shadow active:scale-95"
              >
                Advance to 2-Min Drill
              </button>
              <Link
                href="/webgpu-sim"
                className="text-[11px] text-slate-400 hover:text-white flex items-center justify-center gap-1 font-mono"
              >
                View WebGPU Sim <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Activity className="w-6 h-6 text-cyan-400" />
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-bold">
                  MLOPS
                </span>
              </div>
              <h3 className="font-bold text-white text-base">PSI Model Drift</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Simulate critical population shift (PSI ≥ 0.25) to trigger auto-retraining.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={handleSimulateModelDrift}
                disabled={isProcessing}
                className="w-full py-2 px-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow active:scale-95"
              >
                Trigger MLOps Retrain
              </button>
              <Link
                href="/mlops"
                className="text-[11px] text-slate-400 hover:text-white flex items-center justify-center gap-1 font-mono"
              >
                View MLOps Center <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

        </div>

        {/* Live Event Dispatch Stream Log */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Simulated Event Dispatch Ledger
            </h3>
            <span className="text-xs text-slate-500 font-mono">{logs.length} Events Dispatched</span>
          </div>

          <div className="space-y-3">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 bg-slate-950/70 border border-slate-800/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <span className="font-mono text-slate-500 text-[11px]">{log.time}</span>
                    <span>{log.title}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                      {log.category}
                    </span>
                  </div>
                  <div className="text-slate-400 text-[11px] font-sans">{log.details}</div>
                </div>

                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[10px] w-fit">
                  DISPATCHED
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
