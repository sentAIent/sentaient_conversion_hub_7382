'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function ComplianceDisclaimer() {
  return (
    <div className="mt-12 p-5 bg-white/[0.02] border border-white/5 rounded-2xl text-center max-w-4xl mx-auto backdrop-blur-sm">
      <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400 font-bold uppercase tracking-widest mb-1.5">
        <ShieldCheck size={14} className="text-emerald-400" />
        <span>Fair Play & Simulated Platform Notice</span>
      </div>
      <p className="text-[11px] text-slate-500 leading-relaxed max-w-2xl mx-auto">
        FantasyQuant is an advanced statistical modeling, research, and paper-trading simulation platform for fantasy sports enthusiasts. 
        All coins, virtual bankrolls, and stakes are strictly simulated and carry zero monetary cash value. 
        No real money can be deposited, wagered, or won on this service. FantasyQuant is not a sportsbook, gambling operator, or real-money wagering platform.
      </p>
    </div>
  );
}
