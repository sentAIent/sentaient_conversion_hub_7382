"use client";

import React, { useState, useMemo } from 'react';
import { Calculator, TrendingUp, Sparkles, ShieldCheck, ArrowRight, DollarSign } from 'lucide-react';
import Link from 'next/link';

export default function InteractiveSimulator() {
  const [annualRevenue, setAnnualRevenue] = useState<number>(1200000);
  const [monthlySpend, setMonthlySpend] = useState<number>(65000);
  const [equipmentInvestment, setEquipmentInvestment] = useState<number>(150000);

  // Calculations
  const calculatedSavings = useMemo(() => {
    // 1. Bookkeeping & CPA Automation Savings (~$3,500/mo manual vs Liquid)
    const annualAccountingSavings = 38000;
    
    // 2. Section 179 Immediate Tax Shield (100% deduction on qualified equipment * 21% corp tax)
    const sec179TaxShield = Math.min(equipmentInvestment, 1220000) * 0.21;

    // 3. Treasury Yield on Excess Idle Cash (Assuming 3-month buffer, sweeping rest into 5.1% T-Bills)
    const idleCash = Math.max(0, annualRevenue - (monthlySpend * 6));
    const annualTreasuryYield = idleCash * 0.051;

    // 4. Total Combined Impact
    const totalAnnualImpact = annualAccountingSavings + sec179TaxShield + annualTreasuryYield;

    // 5. Extended Runway in Months
    const extendedRunwayMonths = (totalAnnualImpact / Math.max(1, monthlySpend)).toFixed(1);

    return {
      annualAccountingSavings,
      sec179TaxShield,
      annualTreasuryYield,
      totalAnnualImpact,
      extendedRunwayMonths
    };
  }, [annualRevenue, monthlySpend, equipmentInvestment]);

  return (
    <div className="bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900 border border-gray-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-6 border-b border-gray-800 gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
            <Calculator size={13} />
            <span>Interactive Financial Simulator</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Simulate Liquid Capital & Tax Optimization</h2>
          <p className="text-sm text-gray-400 mt-1">
            See how autonomous double-entry accounting, Section 179 write-offs, and T-Bill sweeps extend your company runway.
          </p>
        </div>

        <Link
          href="/tax-prep"
          className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-medium px-4 py-2.5 rounded-xl transition-colors shadow-lg shadow-blue-600/20 text-sm whitespace-nowrap"
        >
          <span>Run Official Return</span>
          <ArrowRight size={15} />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-8">
        {/* Sliders Input Column */}
        <div className="space-y-6">
          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span className="text-gray-300">Annual Gross Revenue</span>
              <span className="text-blue-400 font-mono">${annualRevenue.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={100000}
              max={10000000}
              step={50000}
              value={annualRevenue}
              onChange={(e) => setAnnualRevenue(Number(e.target.value))}
              className="w-full accent-blue-500 cursor-pointer h-2 bg-gray-800 rounded-lg"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span className="text-gray-300">Monthly Operating Burn</span>
              <span className="text-rose-400 font-mono">${monthlySpend.toLocaleString()}/mo</span>
            </div>
            <input
              type="range"
              min={10000}
              max={500000}
              step={5000}
              value={monthlySpend}
              onChange={(e) => setMonthlySpend(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer h-2 bg-gray-800 rounded-lg"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span className="text-gray-300">Annual Hardware / AI Cluster Capex</span>
              <span className="text-emerald-400 font-mono">${equipmentInvestment.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1500000}
              step={25000}
              value={equipmentInvestment}
              onChange={(e) => setEquipmentInvestment(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer h-2 bg-gray-800 rounded-lg"
            />
          </div>
        </div>

        {/* Real-Time Impact Metric Cards */}
        <div className="bg-gray-950 p-6 rounded-2xl border border-gray-800/80 flex flex-col justify-between space-y-6">
          <div>
            <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">
              Projected Annual Capital Recaptured
            </span>
            <div className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-blue-400 to-indigo-400">
              +${Math.round(calculatedSavings.totalAnnualImpact).toLocaleString()}
            </div>
            <div className="inline-flex items-center space-x-1.5 text-xs text-emerald-400 font-medium mt-2">
              <TrendingUp size={14} />
              <span>Extends corporate runway by +{calculatedSavings.extendedRunwayMonths} months</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-gray-850 text-xs">
            <div className="bg-gray-900 p-3 rounded-xl border border-gray-800">
              <span className="text-gray-500 block text-[10px]">CPA & Tool Savings</span>
              <span className="font-bold text-gray-200">${calculatedSavings.annualAccountingSavings.toLocaleString()}</span>
            </div>
            <div className="bg-gray-900 p-3 rounded-xl border border-gray-800">
              <span className="text-gray-500 block text-[10px]">Sec 179 Shield</span>
              <span className="font-bold text-emerald-400">${Math.round(calculatedSavings.sec179TaxShield).toLocaleString()}</span>
            </div>
            <div className="bg-gray-900 p-3 rounded-xl border border-gray-800">
              <span className="text-gray-500 block text-[10px]">T-Bill Sweep Yield</span>
              <span className="font-bold text-indigo-400">${Math.round(calculatedSavings.annualTreasuryYield).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
