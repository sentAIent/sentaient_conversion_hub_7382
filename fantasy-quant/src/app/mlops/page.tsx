'use client';

import React, { useState } from 'react';
import { 
  Cpu, 
  RefreshCw, 
  CheckCircle2, 
  Activity, 
  AlertTriangle, 
  GitBranch, 
  ShieldCheck, 
  Zap, 
  Sliders 
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import Link from 'next/link';
import GlobalNavbar from '@/components/GlobalNavbar';

export default function MLOpsPage() {
  const [isRetraining, setIsRetraining] = useState<boolean>(false);
  const [retrainSuccess, setRetrainSuccess] = useState<boolean>(false);
  const [modelVersion, setModelVersion] = useState<string>('v4.2.1-ensemble');
  const [psi, setPsi] = useState<number>(0.0782); // Stable

  const handleTriggerRetrain = async () => {
    setIsRetraining(true);
    try {
      const res = await fetch('/api/mlops/auto-retrain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggerReason: 'MANUAL_OPERATOR_CALIBRATION', currentPsi: psi }),
      });
      if (res.ok) {
        const json = await res.json();
        setModelVersion(json.newModelVersion);
        setRetrainSuccess(true);
      }
    } finally {
      setIsRetraining(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                CONTINUOUS MACHINE LEARNING OPS
              </span>
              <span className="text-xs text-slate-500 font-mono">Model Version: {modelVersion}</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Automated MLOps Pipeline & Drift Self-Healing Center
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Tracks continuous feature drift (PSI), Brier score calibration, and triggers Bayesian shrinkage retraining when real-world distributions shift.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/quant-ledger"
              className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 border border-cyan-500/35 text-cyan-300 font-bold text-xs rounded-xl flex items-center gap-2 transition-all"
            >
              <GitBranch className="w-4 h-4" />
              Open Week 14 Quant Ledger &amp; 6-Gate Change Logs
            </Link>
            <button
              type="button"
              onClick={handleTriggerRetrain}
              disabled={isRetraining}
              className="py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20 active:scale-95"
            >
              {isRetraining ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Retraining Ensembles...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Trigger Bayesian Retrain Pass
                </>
              )}
            </button>
          </div>
        </div>

        {/* Retraining Notification */}
        {retrainSuccess && (
          <div className="p-4 bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex items-center gap-3 text-emerald-300 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Model successfully recalibrated to <strong>{modelVersion}</strong>. Empirical Bayes shrinkage prior applied (+8.4% first-read WR weighting).</span>
          </div>
        )}

        {/* MLOps KPI Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
              Population Stability Index
              <QuantTooltip term="PSI" showIcon={false} />
            </div>
            <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
              {psi.toFixed(4)}
            </div>
            <div className="text-[10px] text-emerald-500 mt-1">Stable distribution (&lt; 0.10)</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
              Brier Calibration Score
              <QuantTooltip term="Brier Score" showIcon={false} />
            </div>
            <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
              0.174
            </div>
            <div className="text-[10px] text-slate-500 mt-1">Target benchmark &lt; 0.185</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Inference Latency</div>
            <div className="text-2xl font-black text-white font-mono mt-1">
              18.4ms
            </div>
            <div className="text-[10px] text-purple-400 mt-1">p99 latency across 138 API routes</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Active Ensemble Models</div>
            <div className="text-2xl font-black text-white font-mono mt-1">
              5 Models
            </div>
            <div className="text-[10px] text-slate-400 mt-1">XGBoost, LightGBM, CatBoost, BART, TGNN</div>
          </div>

        </div>

        {/* Referee Penalty Micro-Models */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                Officiating Crew Penalty Bias Micro-Model
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Referee crews have documented tendencies that skew deep passing EPA, phantom DPI yardage, and game pace.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
            <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800">
              <div className="font-bold text-white text-sm">Carl Cheffers Crew</div>
              <div className="text-slate-400 text-xs mt-1">DPI Call Rate: <span className="text-amber-400 font-bold">+38% vs NFL Avg</span></div>
              <div className="text-[11px] text-slate-500 mt-2 font-sans">
                Impact: Heavily boosts deep target WRs (George Pickens, CeeDee Lamb) unrealized air yards equity.
              </div>
            </div>

            <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800">
              <div className="font-bold text-white text-sm">Brad Allen Crew</div>
              <div className="text-slate-400 text-xs mt-1">Offensive Holding: <span className="text-red-400 font-bold">+24% vs NFL Avg</span></div>
              <div className="text-[11px] text-slate-500 mt-2 font-sans">
                Impact: Increases drive stall probability on 1st & 20; depresses short-yardage RB efficiency.
              </div>
            </div>

            <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800">
              <div className="font-bold text-white text-sm">Bill Vinovich Crew</div>
              <div className="text-slate-400 text-xs mt-1">Total Penalty Count: <span className="text-emerald-400 font-bold">-31% vs NFL Avg</span></div>
              <div className="text-[11px] text-slate-500 mt-2 font-sans">
                Impact: High-flow games with minimal clock stoppage; boosts offensive pace factor (+1.15x).
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
