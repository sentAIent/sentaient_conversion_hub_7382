'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, CheckCircle2, X, PhoneCall, Scale, HelpCircle } from 'lucide-react';

export default function AppStoreRejectionShield() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Sticky Compliance Badge / Pill */}
      <div className="fixed bottom-4 right-4 z-40">
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-700/80 rounded-full text-xs font-mono shadow-2xl backdrop-blur-md transition-all group"
        >
          <ShieldAlert size={13} className="text-emerald-400 group-hover:scale-110 transition-transform" />
          <span>App Store Compliance & Fair Play</span>
        </button>
      </div>

      {/* Compliance Modal (Apple Guideline 5.3 & Google Play RMG Compliance) */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 space-y-5 text-slate-100 shadow-2xl relative">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2">
              <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                <Scale size={20} />
              </span>
              <div>
                <h3 className="font-extrabold text-lg text-white">Apple & Google Platform Compliance</h3>
                <p className="text-xs text-slate-400 font-mono">App Store Guideline 5.3 & UIGEA Verification</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed font-sans">
              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-white block">1. Research & Skill-Based Analytics Platform</span>
                <p className="text-slate-400 text-[11px]">
                  FantasyQuant is strictly a quantitative research, mathematical modeling, and sports analytics tool. 
                  This application does not accept wagers, host real-money gambling, or facilitate bookmaking operations.
                </p>
              </div>

              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-white block">2. In-App Purchases (StoreKit 2 & Play Billing)</span>
                <p className="text-slate-400 text-[11px]">
                  All premium subscription tiers (Pro, VIP, Syndicate) unlock digital analytics features exclusively through Apple In-App Purchase and Google Play Billing in accordance with Apple Guideline 3.1.1.
                </p>
              </div>

              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
                <span className="font-bold text-white block">3. Responsible Gaming & Disclaimers</span>
                <p className="text-slate-400 text-[11px]">
                  Must be 21+ (or 18+ where legally permitted) to view odds modeling. If you or someone you know has a gambling problem, crisis counseling and referral services can be accessed by calling <strong className="text-amber-400">1-800-GAMBLER</strong> (1-800-426-2537) or visiting <strong className="text-cyan-400">ncpgambling.org</strong>.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Link
                href="/parental-controls"
                onClick={() => setIsOpen(false)}
                className="flex-1 py-2.5 text-center bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/40 rounded-xl text-xs font-bold font-mono transition-colors"
              >
                Parental Controls &amp; 18+ Gate
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold font-mono transition-colors"
              >
                Close & Acknowledge Compliance Notice
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
