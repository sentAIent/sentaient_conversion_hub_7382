'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, Compass, Trophy, Zap, RefreshCw, Brain, BookOpen, ArrowRight } from 'lucide-react';
import { QUANT_DICTIONARY } from '@/data/quantDictionary';

interface NavItem {
  title: string;
  href: string;
  category: string;
  description: string;
}

const ALL_NAV_ITEMS: NavItem[] = [
  // Scouting & Matchups
  { title: 'Route Tree Field Canvas', href: '/route-tree-canvas', category: 'Scouting & Matchups', description: '9-zone target density vs defensive coverage shells' },
  { title: 'Air Yards & tRACR', href: '/air-yards-regression', category: 'Scouting & Matchups', description: 'Unrealized air yards and DPI phantom value' },
  { title: 'Route Separation & Geometry', href: '/route-separation', category: 'Scouting & Matchups', description: 'NextGen cushion and catch-point separation' },
  { title: '10Hz RFID Telemetry', href: '/ngs-telemetry', category: 'Scouting & Matchups', description: 'Player burst velocity and acceleration vectors' },
  { title: 'Cornerback Shadow Tracker', href: '/cornerback-shadow', category: 'Scouting & Matchups', description: 'WR1 shadow travel rates and slot escape vulnerabilities' },
  { title: 'Trench Warfare & Pressure', href: '/trench-warfare', category: 'Scouting & Matchups', description: 'Pass block vs pass rush win-rate mismatches' },
  { title: 'Defensive Funnel Radar', href: '/funnel-defense', category: 'Scouting & Matchups', description: 'Run vs pass funnel coverage schemes' },

  // DFS & Game Theory
  { title: "Pick'em Higher/Lower Optimizer", href: '/pickem-optimizer', category: 'DFS & Tournaments', description: 'Underdog, PrizePicks & Sleeper correlated slips' },
  { title: 'Post-Slate DFS Contest Autopsy', href: '/dfs-autopsy', category: 'DFS & Tournaments', description: 'Process vs. luck grader and stack ROI attribution' },
  { title: '2026 Tax-Ready P&L Ledger', href: '/tax-ledger', category: 'Odds & Betting', description: 'Multi-platform ROI & 1099-MISC Schedule C CSV export' },
  { title: 'Sharp Alert Bot Builder', href: '/alert-bots', category: 'Odds & Betting', description: 'Discord, Telegram & SMS automated webhook rules' },
  { title: 'Sunday AI Audio Briefing', href: '/audio-briefing', category: 'In-Season & Leagues', description: 'Personalized 11:35 AM voice briefing for synced teams' },
  { title: 'Live Draft Room Copilot', href: '/draft-copilot', category: 'In-Season & Leagues', description: 'Markov positional run forecaster & auction inflation' },
  { title: 'League-Wide Ripple Simulator', href: '/ripple-simulator', category: 'In-Season & Leagues', description: '50k-run what-if injury & trade playoff equity' },
  { title: 'DFS Dispatcher & CSV Exporter', href: '/integrations', category: 'DFS & Tournaments', description: '1-click bulk CSV export for DraftKings & FanDuel' },
  { title: '150-Max MME Portfolio', href: '/dfs-mme-generator', category: 'DFS & Tournaments', description: 'DraftKings & FanDuel multi-lineup uniqueness generator' },
  { title: '100k GPP Contest Simulator', href: '/contest-sim', category: 'DFS & Tournaments', description: 'Contest field equity and chopped prize elimination' },
  { title: 'Chalk Fade & Pivot Leverage', href: '/dfs-pivot-leverage', category: 'DFS & Tournaments', description: 'Low-owned pivot plays with high ceiling equity' },
  { title: 'Salary Topology Heatmap', href: '/salary-topology', category: 'DFS & Tournaments', description: 'DraftKings vs FanDuel positional pricing mispricing' },

  // Odds & Markets
  { title: 'Live Odds Bloomberg Terminal', href: '/live-odds-terminal', category: 'Odds & Betting', description: 'Real-time SSE odds ticks, RLM steam & drive expectancy' },
  { title: 'Sharp Weather & RLM Radar', href: '/sharp-weather-radar', category: 'Odds & Betting', description: 'Public ticket% vs sharp money%, Doppler wind & injury cascade' },
  { title: 'SGP Covariance Matrix Pricer', href: '/sgp-covariance', category: 'Odds & Betting', description: '5x5 pairwise prop correlation matrix & true-odds SGP pricer' },
  { title: 'Live Odds Steam Radar', href: '/odds-stream', category: 'Odds & Betting', description: 'Sub-second sharp money steam and RLM alert tracker' },
  { title: '+EV Betting Scanner', href: '/ev-scanner', category: 'Odds & Betting', description: 'Devigged player prop edges with Kelly bankroll sizing' },
  { title: 'Student-t Copula SGP Engine', href: '/copula-modeling', category: 'Odds & Betting', description: 'Fat-tail joint distribution and multi-TD dependency' },
  { title: 'Correlation SGP Matrix', href: '/correlation', category: 'Odds & Betting', description: 'Same-game parlay synergistic boosts and trap warnings' },
  { title: 'Cash Out EV Forecaster', href: '/cashout-ev', category: 'Odds & Betting', description: 'Mathematical hold vs cash out optimization' },

  // In-Season & Leagues
  { title: 'Platform Integrations Hub', href: '/integrations', category: 'In-Season & Leagues', description: 'Bi-directional sync for Sleeper, ESPN, Yahoo, CBS' },
  { title: 'Sunday Inactive War Room', href: '/inactive-war-room', category: 'In-Season & Leagues', description: '90-min kickoff inactive cascades and emergency swap' },
  { title: '3-Way Circular Trade Hub', href: '/three-way-trade', category: 'In-Season & Leagues', description: 'Pareto-optimal multi-team win-win trade proposals' },
  { title: 'Nash Equilibrium FAAB Bidder', href: '/faab', category: 'In-Season & Leagues', description: 'Unexploitable waiver wire pricing matrix' },
  { title: 'Roster Surgeon Diagnostic', href: '/roster-surgeon', category: 'In-Season & Leagues', description: 'Deep health, bye-week, and depth deficiency analysis' },

  // Quant Lab & MLOps
  { title: 'Game Day Live Simulator', href: '/admin/gameday-simulator', category: 'Quant Lab & MLOps', description: 'Admin event dispatcher & QA live control deck' },
  { title: 'Store Assets Generator', href: '/admin/store-assets', category: 'Quant Lab & MLOps', description: 'App Store & Google Play marketing cards' },
  { title: 'Pricing & Subscriptions', href: '/pricing', category: 'Quant Lab & MLOps', description: 'Pro, Max & Syndicate tiers with restore purchases' },
  { title: 'Developer API Gateway', href: '/developer', category: 'Quant Lab & MLOps', description: 'REST endpoints, API keys & rate limits' },
  { title: '100k WebGPU Monte Carlo Sim', href: '/webgpu-sim', category: 'Quant Lab & MLOps', description: 'Local client-side GPU hardware-accelerated simulations' },
  { title: 'Syndicate Portfolio & Exposure', href: '/syndicate-portfolio', category: 'Quant Lab & MLOps', description: 'Cross-platform bankroll caps, Sharpe & Sortino ledger' },
  { title: 'Automated MLOps Pipeline', href: '/mlops', category: 'Quant Lab & MLOps', description: 'Continuous PSI drift self-healing & referee crew models' },
  { title: '5-Model Stacked Ensemble', href: '/ml-ensemble', category: 'Quant Lab & MLOps', description: 'XGBoost, LightGBM, CatBoost, BART & TGNN stacking' },
  { title: 'Doppler Stadium Aerodynamics', href: '/stadium-aerodynamics', category: 'Quant Lab & MLOps', description: '30 NFL venues with crosswind vector decomposition' },
  { title: 'Tuesday Reconciliation Audit', href: '/admin/reconciliation', category: 'Quant Lab & MLOps', description: 'Post-game MAE, RMSE, Brier score, and PSI drift audit' },
  { title: '10,000-Run Live Monte Carlo', href: '/live-monte-carlo', category: 'Quant Lab & MLOps', description: 'In-game play-by-play micro-simulation' },
  { title: 'Accuracy Backtest Terminal', href: '/calibration-backtest', category: 'Quant Lab & MLOps', description: 'Public Brier scores and MAE verification audit' },
  { title: 'Quant Terminology Dictionary', href: '/dictionary', category: 'Quant Lab & MLOps', description: '30+ statistical formula definitions and hover tooltips' }
];

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const router = useRouter();

  // Listen for Cmd+K or Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredItems = ALL_NAV_ITEMS.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase()) ||
    item.description.toLowerCase().includes(query.toLowerCase())
  );

  const filteredDict = Object.values(QUANT_DICTIONARY).filter((entry) =>
    entry.term.toLowerCase().includes(query.toLowerCase()) ||
    entry.acronym.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 4);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 hover:text-white hover:border-slate-700 transition-all font-mono"
        title="Open Command Palette (Cmd + K)"
      >
        <Search size={12} className="text-cyan-400" />
        <span className="hidden sm:inline">Search Engine</span>
        <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 border border-slate-700">
          ⌘K
        </kbd>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-4 space-y-4 text-slate-100 shadow-2xl relative font-sans">
        {/* Search Input Bar */}
        <div className="relative flex items-center border-b border-slate-800 pb-3">
          <Search size={18} className="text-cyan-400 mr-3 shrink-0" />
          <input
            type="text"
            placeholder="Type a page, tool, metric (e.g. WOPR, FAAB, MME), or model..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none font-mono"
          />
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto space-y-4 pr-1">
          {/* Nav Items */}
          {filteredItems.length > 0 && (
            <div>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest px-2 block mb-2">
                Features & Models ({filteredItems.length})
              </span>
              <div className="space-y-1">
                {filteredItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-800/80 transition-all group"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white group-hover:text-cyan-300">
                          {item.title}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                          {item.category}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 font-sans block mt-0.5">
                        {item.description}
                      </span>
                    </div>
                    <ArrowRight size={13} className="text-slate-500 group-hover:text-cyan-400 transition-transform group-hover:translate-x-1" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Dictionary Matches */}
          {filteredDict.length > 0 && (
            <div className="pt-2 border-t border-slate-800">
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest px-2 block mb-2">
                Matching Quant Dictionary Terms
              </span>
              <div className="space-y-1">
                {filteredDict.map((d) => (
                  <Link
                    key={d.id}
                    href={`/dictionary#${d.id}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-800/80 transition-all font-mono text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-300 font-bold">{d.acronym}</span>
                      <span className="text-slate-400">— {d.term}</span>
                    </div>
                    <span className="text-[10px] text-slate-500">{d.category}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {filteredItems.length === 0 && filteredDict.length === 0 && (
            <div className="py-8 text-center text-slate-500 font-mono text-xs">
              No results found for "{query}". Try searching "Monte Carlo", "WOPR", or "DFS".
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex justify-between items-center pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-500">
          <span>Navigate with arrows / click</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
