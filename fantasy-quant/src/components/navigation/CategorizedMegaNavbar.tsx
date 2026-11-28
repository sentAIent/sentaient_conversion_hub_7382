'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Trophy,
  Zap,
  RefreshCw,
  Brain,
  BookOpen,
  ChevronDown,
  Share2,
  Sparkles,
  Flame,
  Layers,
  Scale,
  Globe
} from 'lucide-react';
import CommandPalette from '@/components/navigation/CommandPalette';
import ShareRosterModal from '@/components/social/ShareRosterModal';
import { useLocale } from '@/components/i18n/LocaleProvider';

interface NavGroup {
  label: string;
  icon: React.ElementType;
  items: {
    name: string;
    href: string;
    badge?: string;
    description: string;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Scouting & Matchups',
    icon: Compass,
    items: [
      { name: '10Hz RFID Telemetry', href: '/ngs-telemetry', badge: '10Hz', description: 'Kinematic acceleration & vector paths' },
      { name: 'Route Tree Field Canvas', href: '/route-tree-canvas', badge: 'Zones', description: '9-zone target density vs coverage shells' },
      { name: 'Route Separation', href: '/route-separation', description: 'Catch-point cushion vs press-man' },
      { name: 'Air Yards & tRACR', href: '/air-yards-regression', description: 'Unrealized air yards & DPI regression' },
      { name: 'Cornerback Shadows', href: '/cornerback-shadow', description: 'WR1 shadow rates & slot escape' },
      { name: 'Trench Warfare', href: '/trench-warfare', description: 'Pass block vs pass rush win rates' },
      { name: 'Defensive Funnels', href: '/funnel-defense', description: 'Run vs pass funnel coverage schemes' },
      { name: 'QB Contain Geometry', href: '/qb-contain-geometry', description: 'Scramble lane angles & escape rates' }
    ]
  },
  {
    label: 'DFS & Tournaments',
    icon: Trophy,
    items: [
      { name: "Pick'em Slip Optimizer", href: '/pickem-optimizer', badge: 'Pick', description: 'Underdog, PrizePicks & Sleeper picks' },
      { name: 'Post-Slate DFS Autopsy', href: '/dfs-autopsy', badge: 'Grade', description: 'Process vs. luck & stack ROI grader' },
      { name: '1-Click DFS Exporter', href: '/integrations', badge: 'Push', description: 'DraftKings & FanDuel bulk CSV dispatcher' },
      { name: '150-Max MME Portfolio', href: '/dfs-mme-generator', badge: 'MME', description: 'Contrarian solo winner lineup builder' },
      { name: '100k GPP Contest Sim', href: '/contest-sim', badge: '100k', description: 'Contest field equity & duplication risk' },
      { name: 'Chalk Fades & Pivots', href: '/dfs-pivot-leverage', description: 'High-ceiling contrarian leverage plays' },
      { name: 'Salary Topology', href: '/salary-topology', description: 'DK vs FD positional mispricings' },
      { name: 'DFS Home Dashboard', href: '/dfs', description: 'Player pool & custom lineup builder' }
    ]
  },
  {
    label: 'Odds & Betting',
    icon: Zap,
    items: [
      { name: 'Live Odds Bloomberg Terminal', href: '/live-odds-terminal', badge: 'Live', description: 'SSE real-time odds, steam & drive expect' },
      { name: 'Sharp Weather & RLM Radar', href: '/sharp-weather-radar', badge: 'RLM', description: 'Public ticket% vs sharp money% & wind' },
      { name: 'SGP Covariance Pricer', href: '/sgp-covariance', badge: 'SGP', description: '5x5 prop correlation & true-odds pricer' },
      { name: 'Sharp Alert Bot Builder', href: '/alert-bots', badge: 'Bots', description: 'Discord, Telegram & SMS webhook triggers' },
      { name: '2026 Tax-Ready P&L Ledger', href: '/tax-ledger', badge: 'Tax', description: 'Multi-site ROI & 1099-MISC CSV export' },
      { name: 'Live Odds Steam Radar', href: '/odds-stream', description: 'Sub-second sharp money & RLM alerts' },
      { name: '+EV Prop Scanner', href: '/ev-scanner', badge: '+EV', description: 'Devigged fair values & Kelly bankroll' },
      { name: 'Correlation SGP Matrix', href: '/correlation', description: 'Same-game parlay synergistic boosts' },
      { name: 'Cash Out EV Forecaster', href: '/cashout-ev', description: 'Hold vs cash out expected value' },
      { name: 'Referee Penalty Bias', href: '/referee-bias', description: 'Crew-adjusted xDPI flags & air yards' },
      { name: 'Steam Radar Feed', href: '/steam-radar', description: 'Sportsbook consensus drift detection' }
    ]
  },
  {
    label: 'In-Season & Leagues',
    icon: RefreshCw,
    items: [
      { name: 'Universal League Sync', href: '/league-sync', badge: 'Sync', description: 'Sleeper, ESPN, Yahoo & CBS sync' },
      { name: 'Sunday Inactive War Room', href: '/inactive-war-room', badge: 'Crunch', description: '90-min kickoff cascade & emergency swaps' },
      { name: 'Sunday AI Audio Briefing', href: '/audio-briefing', badge: 'Audio', description: '11:35 AM voice brief for your synced rosters' },
      { name: 'Live Draft Room Copilot', href: '/draft-copilot', badge: 'Draft', description: 'Markov positional runs & auction inflation' },
      { name: 'League-Wide Ripple Sim', href: '/ripple-simulator', badge: '50k', description: 'What-if injury & trade playoff equity' },
      { name: '3-Way Trade Hub', href: '/three-way-trade', badge: 'Pareto', description: 'Circular multi-team win-win trades' },
      { name: 'FAAB Bidder Matrix', href: '/faab', description: 'Nash-equilibrium waiver wire pricing' },
      { name: 'Roster Surgeon Diagnostic', href: '/roster-surgeon', description: 'Depth charts & playoff schedule audit' },
      { name: 'Dynasty Calculator', href: '/dynasty', description: 'Multi-year age curve valuations' }
    ]
  },
  {
    label: 'Quant Lab & MLOps',
    icon: Brain,
    items: [
      { name: 'Game Day Live Simulator', href: '/admin/gameday-simulator', badge: 'Live', description: 'Admin event dispatcher & QA control deck' },
      { name: 'Store Assets Generator', href: '/admin/store-assets', badge: 'App', description: 'App Store & Google Play marketing cards' },
      { name: '100k WebGPU Simulator', href: '/webgpu-sim', badge: 'GPU', description: 'Zero-latency local client-side GPU math' },
      { name: 'Syndicate Portfolio Hub', href: '/syndicate-portfolio', badge: 'Risk', description: 'Multi-platform exposure & Sharpe ratio' },
      { name: 'Automated MLOps Center', href: '/mlops', badge: 'Auto', description: 'Continuous drift self-healing & referee models' },
      { name: '5-Model ML Ensemble', href: '/ml-ensemble', badge: 'Stack', description: 'XGBoost, LightGBM, CatBoost, BART, TGNN' },
      { name: '10k Live Monte Carlo', href: '/live-monte-carlo', badge: '10k', description: 'In-game play-by-play micro-simulations' },
      { name: 'Copula Tail Modeling', href: '/copula-modeling', badge: 'New', description: 'Gaussian vs Student-t joint tail risk' },
      { name: 'Stadium Aerodynamics', href: '/stadium-aerodynamics', badge: 'Wind', description: 'NOAA Doppler crossfield wind vectors' },
      { name: 'Tuesday Reconciliation', href: '/admin/reconciliation', badge: 'Audit', description: 'Post-game MAE, RMSE & PSI drift audit' },
      { name: 'Accuracy Backtest Audit', href: '/calibration-backtest', description: 'Brier score ledger & MAE proof' },
      { name: 'Quant Dictionary', href: '/dictionary', badge: 'Docs', description: '30+ metrics & interactive UI tooltips' }
    ]
  }
];

export default function CategorizedMegaNavbar() {
  const pathname = usePathname();
  const { locale, setLocale } = useLocale();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 text-slate-100 font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          {/* Logo & Category Dropdowns */}
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 text-xl tracking-tight shrink-0 flex items-center gap-1.5"
            >
              <Sparkles size={18} className="text-cyan-400" />
              <span>FQ.</span>
            </Link>

            {/* Desktop Mega Nav Dropdowns */}
            <nav className="hidden lg:flex items-center gap-1">
              {NAV_GROUPS.map((group) => {
                const Icon = group.icon;
                const isCurrentGroupActive = group.items.some((i) => i.href === pathname);
                const isOpen = activeDropdown === group.label;

                return (
                  <div
                    key={group.label}
                    className="relative"
                    onMouseEnter={() => setActiveDropdown(group.label)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <button
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        isCurrentGroupActive
                          ? 'bg-slate-800 text-white font-bold'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                    >
                      <Icon size={14} className={isCurrentGroupActive ? 'text-cyan-400' : 'text-slate-500'} />
                      <span>{group.label}</span>
                      <ChevronDown
                        size={12}
                        className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-cyan-400' : ''}`}
                      />
                    </button>

                    {/* Mega Dropdown Menu */}
                    {isOpen && (
                      <div className="absolute top-full left-0 mt-1 w-80 p-3 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
                        <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest px-2 pb-2 mb-1 border-b border-slate-800 flex items-center justify-between">
                          <span>{group.label}</span>
                          <span className="text-cyan-400 font-bold">{group.items.length} Engines</span>
                        </div>

                        <div className="space-y-1">
                          {group.items.map((item) => {
                            const isItemActive = pathname === item.href;
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setActiveDropdown(null)}
                                className={`flex items-start justify-between p-2 rounded-xl transition-all ${
                                  isItemActive
                                    ? 'bg-cyan-950/50 text-cyan-300 font-bold border border-cyan-800/40'
                                    : 'hover:bg-slate-800/60 text-slate-300 hover:text-white'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold">{item.name}</span>
                                    {item.badge && (
                                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                                        {item.badge}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-slate-500 font-normal block leading-tight mt-0.5">
                                    {item.description}
                                  </span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right Header Actions: Command Palette, Locale/RTL, Dictionary, Share */}
          <div className="flex items-center gap-2 shrink-0">
            <CommandPalette />

            <button
              type="button"
              onClick={() => setLocale(locale === 'en' ? 'es' : locale === 'es' ? 'ar' : 'en')}
              aria-label="Switch language and layout direction"
              className="hidden md:flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-mono transition-all uppercase"
              title="Toggle Locale (EN / ES / AR RTL)"
            >
              <Globe size={12} className="text-cyan-400" />
              <span>{locale}</span>
            </button>

            <Link
              href="/dictionary"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-mono transition-all"
              title="Quant Terminology Dictionary"
            >
              <BookOpen size={13} className="text-cyan-400" />
              <span>Dictionary</span>
            </Link>

            <button
              onClick={() => setIsShareOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 rounded-xl text-xs font-semibold transition-all shadow-sm"
            >
              <Share2 size={13} />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>
      </header>

      <ShareRosterModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
    </>
  );
}
