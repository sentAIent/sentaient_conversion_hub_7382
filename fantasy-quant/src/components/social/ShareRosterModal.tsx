'use client';

import React, { useState } from 'react';
import { Share2, Sparkles, Copy, Check, MessageCircle, X, Trophy, ShieldCheck } from 'lucide-react';

interface ShareRosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamName?: string;
  projectedPoints?: number;
  winProbability?: number;
  topPick?: string;
}

export default function ShareRosterModal({
  isOpen,
  onClose,
  teamName = 'My Fantasy Squad',
  projectedPoints = 138.4,
  winProbability = 78.2,
  topPick = 'AJ Barner (TE1, SEA) • 12.8 Pts'
}: ShareRosterModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/dfs?ref=viral` : 'https://fantasyquant.io/dfs';
  const shareText = `🔥 My FantasyQuant AI roster simulation is projecting ${projectedPoints} PTS with a ${winProbability}% win probability in Week 10! Top leverage starter: ${topPick}. Check your roster's true win chance for free: ${shareUrl}`;

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareTwitter = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
    window.open(twitterUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-6 text-white space-y-6">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Sparkles size={18} />
            </span>
            <div>
              <h3 className="text-lg font-bold">Share Roster Simulation</h3>
              <p className="text-xs text-slate-400">Brag to your league & earn +500 virtual coins</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Viral Social Card Preview */}
        <div className="relative rounded-2xl bg-gradient-to-br from-indigo-950/70 via-slate-950 to-emerald-950/40 border border-indigo-500/30 p-6 shadow-xl space-y-4 font-mono">
          <div className="flex justify-between items-start text-xs">
            <div>
              <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">FANTASY QUANT • 2026 NFL</div>
              <div className="text-base font-bold text-white mt-0.5">{teamName}</div>
            </div>
            <div className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold text-[11px] flex items-center gap-1">
              <Trophy size={12} /> {winProbability}% Win Prob
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 py-3 border-y border-white/5">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Projected Total</div>
              <div className="text-3xl font-black text-white">{projectedPoints} <span className="text-xs font-normal text-slate-500">pts</span></div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">Model Engine</div>
              <div className="text-sm font-bold text-indigo-300 mt-1">PyTorch Quant v3.2</div>
            </div>
          </div>

          <div>
            <div className="text-[10px] text-slate-400 uppercase mb-1">Key Leverage Starter</div>
            <div className="text-xs font-bold text-emerald-300 bg-black/40 p-2.5 rounded-xl border border-white/5">
              ⭐ {topPick}
            </div>
          </div>

          <div className="pt-2 text-[10px] text-slate-500 flex justify-between items-center">
            <span>Powered by fantasyquant.io</span>
            <span className="flex items-center gap-1 text-slate-400"><ShieldCheck size={11} className="text-emerald-400" /> 10K Monte Carlo Runs</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleShareTwitter}
            className="py-3 px-4 bg-black hover:bg-slate-900 border border-slate-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg"
          >
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            <span>Share on X</span>
          </button>
          
          <button
            onClick={handleCopyLink}
            className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-700"
          >
            {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
            {copied ? 'Link Copied!' : 'Copy Share Link'}
          </button>
        </div>

      </div>
    </div>
  );
}
