'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Sliders, ArrowRight } from 'lucide-react';

export default function InteractiveTrustSimulator() {
  const [winProbPct, setWinProbPct] = useState(57);
  const [decimalOdds, setDecimalOdds] = useState(1.91);
  const [bankroll, setBankroll] = useState(5000);

  const b = decimalOdds - 1;
  const p = winProbPct / 100;
  const q = 1 - p;
  const fullKelly = b > 0 ? Math.max(0, (b * p - q) / b) : 0;
  const quarterKellyPct = Math.min(5.0, +(fullKelly * 0.25 * 100).toFixed(2));
  const recommendedStake = Math.round(bankroll * (quarterKellyPct / 100));
  const evPct = +(((p * decimalOdds - 1) * 100)).toFixed(2);

  return (
    <section
      id="interactive-simulator"
      aria-label="Interactive Quant Simulator and Trust Hub"
      className="mb-32 bg-gradient-to-br from-slate-900 to-black border border-slate-800 rounded-3xl p-8 lg:p-10 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-xs font-mono font-bold">
            INTERACTIVE SIMULATOR &amp; TRUST HUB
          </span>
          <h2 className="text-3xl font-extrabold text-white mt-2">
            Test Our Quarter-Kelly &amp; +EV Engine Live
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Verified 0.174 Brier Score calibration across 2026 player prop and touchdown models.
          </p>
        </div>
        <Link
          href="/calibration-backtest"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 hover:text-emerald-300"
        >
          <ShieldCheck className="w-4 h-4" /> View Public Brier Audit <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <div>
            <label htmlFor="sim-prob" className="text-xs text-gray-400 flex justify-between mb-1">
              <span>Model True Win Probability</span>
              <span className="font-mono text-cyan-400 font-bold">{winProbPct}%</span>
            </label>
            <input
              id="sim-prob"
              type="range"
              min={45}
              max={75}
              value={winProbPct}
              onChange={(e) => setWinProbPct(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <label htmlFor="sim-odds" className="text-xs text-gray-400 flex justify-between mb-1">
              <span>Sportsbook Decimal Odds (1.91 = -110)</span>
              <span className="font-mono text-white font-bold">{decimalOdds.toFixed(2)}x</span>
            </label>
            <input
              id="sim-odds"
              type="range"
              min={1.5}
              max={3.5}
              step={0.05}
              value={decimalOdds}
              onChange={(e) => setDecimalOdds(Number(e.target.value))}
              className="w-full accent-indigo-400"
            />
          </div>

          <div>
            <label htmlFor="sim-bankroll" className="text-xs text-gray-400 flex justify-between mb-1">
              <span>Simulated Bankroll</span>
              <span className="font-mono text-emerald-400 font-bold">${bankroll.toLocaleString()}</span>
            </label>
            <input
              id="sim-bankroll"
              type="range"
              min={1000}
              max={50000}
              step={500}
              value={bankroll}
              onChange={(e) => setBankroll(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 font-mono text-center">
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
            <div className="text-[10px] text-gray-500 uppercase">Expected Value</div>
            <div className={`text-2xl font-black mt-1 ${evPct > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {evPct > 0 ? `+${evPct}%` : `${evPct}%`}
            </div>
          </div>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
            <div className="text-[10px] text-gray-500 uppercase">Quarter-Kelly</div>
            <div className="text-2xl font-black text-cyan-400 mt-1">{quarterKellyPct}%</div>
          </div>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
            <div className="text-[10px] text-gray-500 uppercase">Optimal Size</div>
            <div className="text-2xl font-black text-white mt-1">${recommendedStake}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
