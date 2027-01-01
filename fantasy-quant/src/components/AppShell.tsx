'use client';

import React, { useState } from 'react';
import PlayerDashboard from '@/components/PlayerDashboard';
import DFSDashboard from '@/components/dfs/DFSDashboard';
import dynamic from 'next/dynamic';

const ScenarioEngine = dynamic(
  () => import('@/components/analytics/ScenarioEngine').then(mod => mod.ScenarioEngine),
  { ssr: false, loading: () => <div className="p-8 text-center text-white">Loading Scenario Engine...</div> }
);
import { Activity, Target, ChevronDown, Trophy, User, Sparkles, ShieldAlert, TrendingUp } from 'lucide-react';
import { useSubscription, SubscriptionTier } from '@/components/SubscriptionContext';
import Link from 'next/link';
import { DefenseInjuryAuditModal } from '@/components/analytics/DefenseInjuryAuditView';
import { GameScriptModal } from '@/components/analytics/GameScriptBoardView';
import { AnalyticalPerspectivesMenu } from '@/components/analytics/AnalyticalPerspectivesMenu';
import { useAnalyticalPerspectives } from '@/hooks/useAnalyticalPerspectives';
import {
  ContentRatingTriggerButton,
  ParentalControlsModal,
} from '@/components/compliance/ParentalControlsPanel';

export default function AppShell() {
  const [mode, setMode] = useState<'draft' | 'dfs' | 'scenario'>('dfs');
  const [irAuditOpen, setIrAuditOpen] = useState(false);
  const [scriptsOpen, setScriptsOpen] = useState(false);
  const [parentalOpen, setParentalOpen] = useState(false);
  const perspectives = useAnalyticalPerspectives();
  const { tier, setTier, isLoading } = useSubscription();

  return (
    <div className="min-h-screen bg-[#070809] text-white font-sans">
      {/* ── Workspace Mode Toolbar (docks below global top navbar) ── */}
      <div className="border-b border-white/[0.06] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-14 z-40 bg-[#070809]/95 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-black">
            FQ
          </div>
          <span className="text-lg font-black tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            FantasyQuant
          </span>
          <span className="text-xs text-gray-700 ml-1 hidden sm:block">Professional Analytics</span>
        </div>

        {/* Mode Toggle — the core UX pivot */}
        <div className="flex items-center bg-white/[0.04] border border-white/[0.08] rounded-xl p-1 gap-1">
          <button
            onClick={() => setMode('draft')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${
              mode === 'draft'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)]'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Activity size={15} />
            Draft Mode
          </button>
          <button
            onClick={() => setMode('dfs')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${
              mode === 'dfs'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-[0_0_20px_rgba(147,51,234,0.3)]'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Target size={15} />
            DFS Mode
          </button>
          <button
            onClick={() => setMode('scenario')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${
              mode === 'scenario'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Sparkles size={15} />
            Scenario Engine
          </button>
        </div>
        
        <div className="hidden xl:flex items-center gap-5">
          <Link href="/quant-ledger" className="text-gray-400 hover:text-cyan-300 text-xs font-semibold transition-colors">
            Quant Ledger
          </Link>
          <Link href="/week17-broadcast" className="text-emerald-300 hover:text-emerald-200 text-xs font-semibold transition-colors">
            Week 17 Video
          </Link>
          <Link href="/football-analytics" className="text-gray-400 hover:text-cyan-300 text-xs font-semibold transition-colors">
            Football Analytics
          </Link>
          <Link href="/odds" className="text-gray-400 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors">
            <Target size={14} /> Vegas Odds
          </Link>
          <Link href="/social" className="text-gray-400 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors">
            <Trophy size={14} /> Social Action
          </Link>
          <Link href="/profile" className="text-gray-400 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors">
            <User size={14} /> Bankroll
          </Link>
          <Link href="/explore" className="text-cyan-400 hover:text-cyan-300 text-xs font-semibold transition-colors">
            All Views
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <AnalyticalPerspectivesMenu
            config={perspectives.config}
            activeIds={perspectives.activeIds}
            disabledIds={perspectives.disabledIds}
            soloId={perspectives.soloId}
            summaryLabel={perspectives.summaryLabel}
            onToggle={perspectives.toggle}
            onSolo={perspectives.solo}
            onApplyPreset={perspectives.applyPreset}
            onResetAll={perspectives.resetAll}
          />
          <button
            type="button"
            data-testid="open-defense-ir-audit-btn"
            onClick={() => setIrAuditOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 transition-all"
          >
            <ShieldAlert size={14} />
            Defense IR Audit
          </button>
          <button
            type="button"
            data-testid="open-game-scripts-btn"
            onClick={() => setScriptsOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 transition-all"
          >
            <TrendingUp size={14} />
            Game Scripts
          </button>
          <ContentRatingTriggerButton onClick={() => setParentalOpen(true)} compact />
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
            mode === 'draft'
              ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
              : mode === 'dfs'
              ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${mode === 'draft' ? 'bg-blue-400' : mode === 'dfs' ? 'bg-purple-400' : 'bg-emerald-400'}`} />
            {mode === 'draft' ? 'Season Long' : mode === 'dfs' ? 'GPP Optimizer' : 'Quant Analysis'}
          </div>
          <Link href="/login" className="px-4 py-2 text-sm font-medium rounded-lg border border-white/10 text-gray-300 hover:text-white hover:border-white/20 transition-all">
            Log In
          </Link>
          
          <div className="relative group">
            <button className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center gap-2 ${
              tier === 'Free' 
                ? 'bg-blue-600 hover:bg-blue-500 text-white' 
                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/30'
            }`}>
              {isLoading ? '...' : (tier === 'Free' ? 'Start Free Trial' : `${tier} Tier`)}
              <ChevronDown size={14} className="opacity-50" />
            </button>
            <div className="absolute right-0 top-full mt-1 w-32 bg-gray-900 border border-gray-700 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all overflow-hidden z-50">
              {(['Free', 'Pro', 'Max'] as SubscriptionTier[]).map((t) => (
                <button 
                  key={t}
                  onClick={() => setTier(t)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-800 ${t === tier ? 'text-blue-400 font-bold bg-gray-800/50' : 'text-gray-300'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Mode-specific content ── */}
      <div className="transition-all duration-300">
        {mode === 'draft' ? (
          <PlayerDashboard hideHeader />
        ) : mode === 'dfs' ? (
          <DFSDashboard />
        ) : (
          <div className="p-6 max-w-7xl mx-auto">
            <ScenarioEngine />
          </div>
        )}
      </div>
      <DefenseInjuryAuditModal
        open={irAuditOpen}
        onClose={() => setIrAuditOpen(false)}
      />
      <GameScriptModal
        open={scriptsOpen}
        onClose={() => setScriptsOpen(false)}
      />
      <ParentalControlsModal
        open={parentalOpen}
        onClose={() => setParentalOpen(false)}
      />
    </div>
  );
}
