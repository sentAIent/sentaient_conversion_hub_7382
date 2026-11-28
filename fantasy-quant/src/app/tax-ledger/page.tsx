'use client';

import React, { useState, useEffect } from 'react';
import { Download, Plus, DollarSign, AlertTriangle } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';

interface TaxEntry {
  id: string;
  date: string;
  platform: 'DraftKings' | 'FanDuel' | 'Underdog' | 'PrizePicks' | 'Sportsbook';
  contestOrMarket: string;
  buyIn: number;
  payout: number;
  netProfit: number;
}

interface PlatformBreakdown {
  platform: string;
  entriesCount: number;
  buyIn: number;
  payout: number;
  netProfit: number;
  form1099ThresholdTriggered: boolean;
}

export default function TaxLedgerPage() {
  const [entries, setEntries] = useState<TaxEntry[]>([]);
  const [byPlatform, setByPlatform] = useState<PlatformBreakdown[]>([]);
  const [totals, setTotals] = useState({ totalBuyIn: 0, totalPayout: 0, netProfit: 0, roiPct: 0 });
  const [platform, setPlatform] = useState<TaxEntry['platform']>('DraftKings');
  const [contest, setContest] = useState('');
  const [buyIn, setBuyIn] = useState(100);
  const [payout, setPayout] = useState(250);

  const applySummary = (json: any) => {
    setEntries(json.entries || []);
    setByPlatform(json.byPlatform || []);
    setTotals({
      totalBuyIn: json.totalBuyIn || 0,
      totalPayout: json.totalPayout || 0,
      netProfit: json.netProfit || 0,
      roiPct: json.roiPct || 0,
    });
  };

  useEffect(() => {
    fetch('/api/tax-ledger')
      .then((r) => r.json())
      .then(applySummary);
  }, []);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/tax-ledger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform, contestOrMarket: contest || `${platform} Entry`, buyIn, payout }),
    });
    if (res.ok) {
      applySummary(await res.json());
      setContest('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                2026 SCHEDULE C &amp; 1099-MISC LEDGER
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Multi-Platform DFS &amp; Sportsbook Tax P&amp;L Ledger
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Tracks gross buy-ins, settled payouts, ROI %, and IRS $600 1099-MISC thresholds across DraftKings, FanDuel, Underdog, PrizePicks, and Sportsbooks.
            </p>
          </div>

          <a
            href="/api/tax-ledger?format=csv"
            download="fantasyquant_2026_tax_pnl_ledger.csv"
            className="py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-2 shrink-0"
          >
            <Download className="w-4 h-4" /> Export Tax CSV
          </a>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="text-xs font-sans text-slate-400">Total Buy-Ins</div>
            <div className="text-2xl font-black text-white mt-1">${totals.totalBuyIn.toLocaleString()}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="text-xs font-sans text-slate-400">Gross Payouts</div>
            <div className="text-2xl font-black text-cyan-400 mt-1">${totals.totalPayout.toLocaleString()}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="text-xs font-sans text-slate-400">Net Taxable P&amp;L</div>
            <div className={`text-2xl font-black mt-1 ${totals.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {totals.netProfit >= 0 ? `+$${totals.netProfit.toLocaleString()}` : `-$${Math.abs(totals.netProfit)}`}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="text-xs font-sans text-slate-400">Aggregate ROI</div>
            <div className="text-2xl font-black text-emerald-400 mt-1">+{totals.roiPct}%</div>
          </div>
        </div>

        {/* Platform 1099-MISC Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {byPlatform.map((p) => (
            <div key={p.platform} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-white text-sm">{p.platform}</span>
                {p.form1099ThresholdTriggered && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono flex items-center gap-0.5">
                    <AlertTriangle className="w-2.5 h-2.5" /> 1099
                  </span>
                )}
              </div>
              <div className="text-lg font-black font-mono text-emerald-400">
                {p.netProfit >= 0 ? `+$${p.netProfit}` : `-$${Math.abs(p.netProfit)}`}
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                {p.entriesCount} settled · ${p.buyIn} staked
              </div>
            </div>
          ))}
        </div>

        {/* Log New Entry + Ledger Table */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddEntry} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" /> Log Settled Entry
            </h2>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as TaxEntry['platform'])}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="DraftKings">DraftKings</option>
                <option value="FanDuel">FanDuel</option>
                <option value="Underdog">Underdog</option>
                <option value="PrizePicks">PrizePicks</option>
                <option value="Sportsbook">Sportsbook</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Contest / Market</label>
              <input
                type="text"
                placeholder="e.g. Week 12 Milly Maker"
                value={contest}
                onChange={(e) => setContest(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Buy-In ($)</label>
                <input
                  type="number"
                  value={buyIn}
                  onChange={(e) => setBuyIn(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Payout ($)</label>
                <input
                  type="number"
                  value={payout}
                  onChange={(e) => setPayout(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1"
            >
              <DollarSign className="w-4 h-4" /> Add to 2026 Ledger
            </button>
          </form>

          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-sans uppercase text-[11px]">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Platform</th>
                  <th className="py-2.5 px-3">Contest / Market</th>
                  <th className="py-2.5 px-3">Buy-In</th>
                  <th className="py-2.5 px-3">Payout</th>
                  <th className="py-2.5 px-3">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {entries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 text-slate-400">{e.date}</td>
                    <td className="py-2.5 px-3 font-sans font-bold text-white">{e.platform}</td>
                    <td className="py-2.5 px-3 font-sans text-slate-300">{e.contestOrMarket}</td>
                    <td className="py-2.5 px-3 text-slate-300">${e.buyIn}</td>
                    <td className="py-2.5 px-3 text-cyan-400">${e.payout}</td>
                    <td className={`py-2.5 px-3 font-bold ${e.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {e.netProfit >= 0 ? `+$${e.netProfit}` : `-$${Math.abs(e.netProfit)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
