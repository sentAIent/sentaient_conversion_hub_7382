'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  Globe,
  UserCheck,
  Menu,
  X,
  LayoutGrid,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import CommandPalette from '@/components/navigation/CommandPalette';
import ShareRosterModal from '@/components/social/ShareRosterModal';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { useAdminNavigation } from '@/hooks/useAdminNavigation';
import { getCategoryCounts, type NavCategoryId } from '@/lib/navigation/navigationCatalog';

interface NavGroup {
  id: NavCategoryId;
  label: string;
  icon: React.ElementType;
  items: {
    name: string;
    href: string;
    badge?: string;
    description: string;
  }[];
}

const CATEGORY_COUNTS = getCategoryCounts();

export default function CategorizedMegaNavbar() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useLocale();
  const { isAdmin, adminNavItems } = useAdminNavigation();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  const NAV_GROUPS: NavGroup[] = [
    {
      id: 'scouting',
      label: t.navScouting,
      icon: Compass,
      items: [
        { name: 'Nth-Degree Player Matchup Intel', href: '/player-matchup-intel', badge: 'Pro+', description: 'DC scheme, coverage shells, OL YBC/PBWR & P10–P90 player dossiers' },
        { name: 'Advanced Football Analytics', href: '/football-analytics', badge: 'Quant', description: 'YAC, YACo, O-Line YBC & QB WR/TE/RB accuracy splits' },
        { name: '10Hz RFID Telemetry', href: '/ngs-telemetry', badge: '10Hz', description: 'Kinematic acceleration & vector paths' },
        { name: 'Route Tree Field Canvas', href: '/route-tree-canvas', badge: 'Zones', description: '9-zone target density vs coverage shells' },
        { name: 'Route Separation', href: '/route-separation', description: 'Catch-point cushion vs press-man' },
        { name: 'Air Yards & tRACR', href: '/air-yards-regression', description: 'Unrealized air yards & DPI regression' },
        { name: 'Cornerback Shadows', href: '/cornerback-shadow', description: 'WR1 shadow rates & slot escape' },
        { name: 'Trench Warfare', href: '/trench-warfare', description: 'Pass block vs pass rush win rates' },
        { name: 'Defensive Funnels', href: '/funnel-defense', description: 'Run vs pass funnel coverage schemes' },
        { name: 'QB Contain Geometry', href: '/qb-contain-geometry', description: 'Scramble lane angles & escape rates' },
      ],
    },
    {
      id: 'dfs',
      label: t.navDfs,
      icon: Trophy,
      items: [
        { name: "Pick'em Slip Optimizer", href: '/pickem-optimizer', badge: 'Pick', description: 'Underdog, PrizePicks & Sleeper picks' },
        { name: 'Post-Slate DFS Autopsy', href: '/dfs-autopsy', badge: 'Grade', description: 'Process vs. luck & stack ROI grader' },
        { name: '1-Click DFS Exporter', href: '/integrations', badge: 'Push', description: 'DraftKings & FanDuel bulk CSV dispatcher' },
        { name: '150-Max MME Portfolio', href: '/dfs-mme-generator', badge: 'MME', description: 'Contrarian solo winner lineup builder' },
        { name: '100k GPP Contest Sim', href: '/contest-sim', badge: '100k', description: 'Contest field equity & duplication risk' },
        { name: 'Chalk Fades & Pivots', href: '/dfs-pivot-leverage', description: 'High-ceiling contrarian leverage plays' },
        { name: 'Salary Topology', href: '/salary-topology', description: 'DK vs FD positional mispricings' },
        { name: 'DFS Home Dashboard', href: '/dfs', description: 'Player pool & custom lineup builder' },
      ],
    },
    {
      id: 'odds',
      label: t.navOdds,
      icon: Zap,
      items: [
        { name: 'Quant Bet & Fantasy Ledger (Wk 15)', href: '/quant-ledger', badge: 'Live', description: 'All NFL Week 15 game lines, 48+ props & 5-format fantasy projections' },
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
        { name: 'Steam Radar Feed', href: '/steam-radar', description: 'Sportsbook consensus drift detection' },
      ],
    },
    {
      id: 'leagues',
      label: t.navLeagues,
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
        { name: 'Dynasty Calculator', href: '/dynasty', description: 'Multi-year age curve valuations' },
      ],
    },
    {
      id: 'quant',
      label: t.navQuantLab,
      icon: Brain,
      items: [
        { name: '100k WebGPU Simulator', href: '/webgpu-sim', badge: 'GPU', description: 'Zero-latency local client-side GPU math' },
        { name: 'Syndicate Portfolio Hub', href: '/syndicate-portfolio', badge: 'Risk', description: 'Multi-platform exposure & Sharpe ratio' },
        { name: 'Automated MLOps Center', href: '/mlops', badge: 'Auto', description: 'Continuous drift self-healing & referee models' },
        { name: '5-Model ML Ensemble', href: '/ml-ensemble', badge: 'Stack', description: 'XGBoost, LightGBM, CatBoost, BART, TGNN' },
        { name: '10k Live Monte Carlo', href: '/live-monte-carlo', badge: '10k', description: 'In-game play-by-play micro-simulations' },
        { name: 'Copula Tail Modeling', href: '/copula-modeling', badge: 'New', description: 'Gaussian vs Student-t joint tail risk' },
        { name: 'Stadium Aerodynamics', href: '/stadium-aerodynamics', badge: 'Wind', description: 'NOAA Doppler crossfield wind vectors' },
        { name: 'Accuracy Backtest Audit', href: '/calibration-backtest', description: 'Brier score ledger & MAE proof' },
        { name: 'Model Verification Ledger', href: '/verification', description: 'Immutable prediction timestamps & receipts' },
        { name: 'Executive Quant Dashboard', href: '/quant-dashboard', description: 'Unified KPI summary & edge signals' },
        { name: 'Quant Dictionary', href: '/dictionary', badge: 'Docs', description: '30+ metrics & interactive UI tooltips' },
      ],
    },
  ];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDropdown(null);
        setAccountOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  return (
    <>
      <header
        ref={navRef}
        className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 text-slate-100 font-sans"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14 gap-2">
          {/* Logo & Category Dropdowns */}
          <div className="flex items-center gap-3 lg:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle mobile navigation menu"
              className="lg:hidden p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white shrink-0"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>

            <Link
              href="/"
              className="font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 text-xl tracking-tight shrink-0 flex items-center gap-1.5"
            >
              <Sparkles size={18} className="text-cyan-400" />
              <span>FQ.</span>
            </Link>

            {/* Desktop Mega Nav Dropdowns (Click + Keyboard + Hover accessible) */}
            <nav aria-label="Main Categories" className="hidden lg:flex items-center gap-0.5">
              {NAV_GROUPS.map((group) => {
                const Icon = group.icon;
                const isCurrentGroupActive = group.items.some((i) => i.href === pathname);
                const isOpen = activeDropdown === group.id;
                const totalInCategory = CATEGORY_COUNTS[group.id] || group.items.length;

                return (
                  <div
                    key={group.id}
                    className="relative"
                    onMouseEnter={() => setActiveDropdown(group.id)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-haspopup="menu"
                      onClick={() => setActiveDropdown(isOpen ? null : group.id)}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                        isCurrentGroupActive
                          ? 'bg-slate-800 text-white font-bold'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                    >
                      <Icon size={13} className={isCurrentGroupActive ? 'text-cyan-400' : 'text-slate-500'} />
                      <span>{group.label}</span>
                      <ChevronDown
                        size={11}
                        className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-cyan-400' : ''}`}
                      />
                    </button>

                    {isOpen && (
                      <div
                        role="menu"
                        className="absolute top-full left-0 mt-1 w-80 max-h-[75vh] overflow-y-auto p-3 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
                      >
                        <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest px-2 pb-2 mb-1 border-b border-slate-800 flex items-center justify-between">
                          <span>{group.label}</span>
                          <span className="text-cyan-400 font-bold">{totalInCategory} Views</span>
                        </div>

                        <div className="space-y-1">
                          {group.items.map((item) => {
                            const isItemActive = pathname === item.href;
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                role="menuitem"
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

                        <Link
                          href={{ pathname: '/explore', query: { category: group.id } }}
                          onClick={() => setActiveDropdown(null)}
                          className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between px-2 py-1.5 rounded-xl text-[11px] font-mono text-cyan-300 hover:bg-slate-800/70 transition-colors"
                        >
                          <span>Browse all {totalInCategory} {group.label} views</span>
                          <ArrowRight size={12} />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* All-Views Directory CTA */}
              <Link
                href="/explore"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  pathname === '/explore'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-cyan-300/90 hover:text-cyan-200 hover:bg-slate-900'
                }`}
              >
                <LayoutGrid size={13} />
                <span>All Views</span>
              </Link>

              {/* Supreme Admin Consoles Dropdown (Strictly Hidden for Non-Admins) */}
              {isAdmin && adminNavItems.length > 0 && (
                <div
                  className="relative"
                  onMouseEnter={() => setActiveDropdown('admin')}
                  onMouseLeave={() => setActiveDropdown(null)}
                >
                  <button
                    type="button"
                    aria-expanded={activeDropdown === 'admin'}
                    aria-haspopup="menu"
                    onClick={() => setActiveDropdown(activeDropdown === 'admin' ? null : 'admin')}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                      adminNavItems.some((item) => item.href === pathname)
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-rose-950/40 text-rose-300 hover:bg-rose-900/50 border border-rose-500/30'
                    }`}
                  >
                    <ShieldAlert size={13} />
                    <span>Admin</span>
                    <ChevronDown
                      size={11}
                      className={`transition-transform duration-200 ${activeDropdown === 'admin' ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {activeDropdown === 'admin' && (
                    <div
                      role="menu"
                      className="absolute top-full left-0 mt-1 w-80 max-h-[75vh] overflow-y-auto p-3 rounded-2xl bg-slate-900 border border-rose-500/40 shadow-2xl shadow-rose-950/40 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
                    >
                      <div className="text-[10px] font-mono text-rose-300 uppercase tracking-widest px-2 pb-2 mb-1 border-b border-slate-800 flex items-center justify-between">
                        <span>Supreme Admin Consoles</span>
                        <span className="font-bold">{adminNavItems.length} Private</span>
                      </div>
                      <div className="space-y-1">
                        {adminNavItems.map((item) => {
                          const isItemActive = pathname === item.href;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              role="menuitem"
                              onClick={() => setActiveDropdown(null)}
                              className={`flex items-start justify-between p-2 rounded-xl transition-all ${
                                isItemActive
                                  ? 'bg-rose-950/60 text-rose-200 font-bold border border-rose-500/40'
                                  : 'hover:bg-slate-800/60 text-slate-200 hover:text-white'
                              }`}
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold">{item.title}</span>
                                  {item.badge && (
                                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-500/30">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-400 font-normal block leading-tight mt-0.5">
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
              )}
            </nav>
          </div>

          {/* Right Header Actions: Command Palette, Locale/RTL, Account, Dictionary, Maya, Share */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <CommandPalette />

            <button
              type="button"
              onClick={() => setLocale(locale === 'en' ? 'es' : locale === 'es' ? 'ar' : 'en')}
              aria-label="Switch language and layout direction"
              className="flex items-center gap-1 px-2 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-mono transition-all uppercase"
              title="Toggle Locale (EN / ES / AR RTL)"
            >
              <Globe size={12} className="text-cyan-400" />
              <span>{locale}</span>
            </button>

            <Link
              href="/dictionary"
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-mono transition-all"
              title="Quant Terminology Dictionary"
            >
              <BookOpen size={13} className="text-cyan-400" />
              <span>{t.navDictionary}</span>
            </Link>

            <div className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                onClick={() => setAccountOpen((p) => !p)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-mono transition-all"
              >
                <UserCheck size={13} className="text-emerald-400" />
                <span>{t.navAccount}</span>
              </button>
              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1 w-56 p-2 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl space-y-1 text-xs"
                >
                  <Link href="/explore" onClick={() => setAccountOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-slate-800 text-cyan-300 font-semibold">
                    All Views Directory
                  </Link>
                  <Link href="/settings/account" onClick={() => setAccountOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-slate-800 text-slate-200">
                    Account Settings &amp; Export
                  </Link>
                  <Link href="/profile" onClick={() => setAccountOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-slate-800 text-slate-200">
                    Profile &amp; Bankrolls
                  </Link>
                  <Link href="/pricing" onClick={() => setAccountOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-slate-800 text-slate-200">
                    {t.upgradeCta}
                  </Link>
                  <Link href="/login" onClick={() => setAccountOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-slate-800 text-cyan-300 font-semibold">
                    {t.navSignIn}
                  </Link>
                  <Link href="/account-deletion" onClick={() => setAccountOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-red-950/50 text-red-400">
                    {t.accountDeletion}
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('fq:toggle-maya'))}
              title="Toggle Maya Interactive Quant Concierge (Pro/Enterprise)"
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/35 text-cyan-300 border border-cyan-500/35 rounded-xl text-xs font-mono font-bold transition-all"
            >
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="hidden sm:inline">Maya</span>
              <Sparkles size={11} className="text-amber-300" />
            </button>

            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 rounded-xl text-xs font-semibold transition-all shadow-sm"
            >
              <Share2 size={13} />
              <span className="hidden md:inline">{t.navShare}</span>
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 bg-slate-950 max-h-[75vh] overflow-y-auto px-4 py-4 space-y-4">
            <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-800">
              <Link href="/explore" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-bold">
                All Views Directory
              </Link>
              <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-cyan-300 text-xs font-bold">
                {t.navSignIn}
              </Link>
              <Link href="/settings/account" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200">
                {t.navAccount}
              </Link>
              <Link href="/pricing" onClick={() => setMobileMenuOpen(false)} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-emerald-300">
                {t.upgradeCta}
              </Link>
            </div>

            {isAdmin && adminNavItems.length > 0 && (
              <div className="space-y-1.5 pb-3 border-b border-rose-500/30">
                <div className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-bold">
                  Supreme Admin Consoles ({adminNavItems.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {adminNavItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200 hover:border-rose-400"
                    >
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {NAV_GROUPS.map((group) => (
              <div key={group.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
                    {group.label}
                  </span>
                  <Link
                    href={{ pathname: '/explore', query: { category: group.id } }}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[10px] font-mono text-cyan-300 hover:underline"
                  >
                    All {CATEGORY_COUNTS[group.id] || group.items.length} →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {group.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-800/80 text-xs text-slate-200 hover:border-cyan-500/40"
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </header>

      <ShareRosterModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
    </>
  );
}
