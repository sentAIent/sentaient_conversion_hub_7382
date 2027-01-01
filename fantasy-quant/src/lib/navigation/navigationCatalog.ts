export type NavCategoryId =
  | 'scouting'
  | 'dfs'
  | 'odds'
  | 'leagues'
  | 'quant'
  | 'account';

export interface NavigationItem {
  title: string;
  href: string;
  category: NavCategoryId;
  categoryLabel: string;
  description: string;
  badge?: string;
  featured?: boolean;
}

export interface DynamicQuickLink {
  title: string;
  href: string;
  description: string;
  badge?: string;
}

export const NAV_CATEGORY_META: Record<
  NavCategoryId,
  {
    id: NavCategoryId;
    label: string;
    shortLabel: string;
    tagline: string;
    accent: string;
  }
> = {
  scouting: {
    id: 'scouting',
    label: 'Scouting & Matchups',
    shortLabel: 'Scouting',
    tagline: '10Hz telemetry, route trees, YAC/YBC, trenches & Nth-degree matchup dossiers',
    accent: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  },
  dfs: {
    id: 'dfs',
    label: 'DFS & Tournaments',
    shortLabel: 'DFS & Pickem',
    tagline: '150-max MME lineups, GPP sims, pickem slips, leverage & post-slate autopsies',
    accent: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
  },
  odds: {
    id: 'odds',
    label: 'Odds & Betting',
    shortLabel: 'Odds & Ledger',
    tagline: 'Week 15 lines & props, +EV scanners, Student-t Copulas, RLM steam & paper trading',
    accent: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  },
  leagues: {
    id: 'leagues',
    label: 'In-Season & Leagues',
    shortLabel: 'Leagues',
    tagline: 'Sleeper/ESPN/Yahoo sync, FAAB Nash matrix, 3-way trades, dynasty & war room',
    accent: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
  },
  quant: {
    id: 'quant',
    label: 'Quant Lab & Telemetry',
    shortLabel: 'Quant Lab',
    tagline: '100k WebGPU sims, 5-model ensembles, stadium wind vectors, verification & AI chat',
    accent: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
  },
  account: {
    id: 'account',
    label: 'Home, Directory & Account',
    shortLabel: 'Home & Account',
    tagline: 'All-views directory, pricing tiers, account export, privacy & authentication',
    accent: 'text-slate-300 border-slate-700 bg-slate-800/60',
  },
};

export const PUBLIC_NAVIGATION_ITEMS: readonly NavigationItem[] = [
  // ================= SCOUTING & MATCHUPS =================
  {
    title: 'Nth-Degree Player Matchup Intel',
    href: '/player-matchup-intel',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    badge: 'Pro+',
    featured: true,
    description: 'DC scheme, coverage shells, OL YBC/PBWR & 5-chart P10–P90 player dossiers',
  },
  {
    title: 'Full-Season Defense IR Audit',
    href: '/defense-injury-audit',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    badge: 'IR Audit',
    featured: true,
    description: '1-click 2026 starter IR/PUP & Week 17 injury severity audit with star highlights',
  },
  {
    title: 'Advanced Football Performance Analytics',
    href: '/football-analytics',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    badge: 'Quant',
    featured: true,
    description: 'YAC, YACo, O-Line YBC & QB WR/TE/RB CPOE accuracy splits with percentile rankings',
  },
  {
    title: '10Hz RFID Telemetry',
    href: '/ngs-telemetry',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    badge: '10Hz',
    featured: true,
    description: 'Kinematic acceleration, sprint velocity & vector paths',
  },
  {
    title: 'Route Tree Field Canvas',
    href: '/route-tree-canvas',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    badge: 'Zones',
    featured: true,
    description: '9-zone target density vs defensive coverage shells',
  },
  {
    title: 'Route Separation & Geometry',
    href: '/route-separation',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    featured: true,
    description: 'Catch-point cushion vs press-man & single-high looks',
  },
  {
    title: 'Air Yards & tRACR',
    href: '/air-yards-regression',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    featured: true,
    description: 'Unrealized air yards & DPI phantom value regression',
  },
  {
    title: 'Cornerback Shadow Tracker',
    href: '/cornerback-shadow',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    featured: true,
    description: 'WR1 shadow travel rates & slot escape vulnerabilities',
  },
  {
    title: 'Trench Warfare & Pressure',
    href: '/trench-warfare',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    featured: true,
    description: 'Pass block vs pass rush win-rate & stunt mismatches',
  },
  {
    title: 'Defensive Funnels Radar',
    href: '/funnel-defense',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    featured: true,
    description: 'Run vs pass funnel coverage schemes & EPA allowed',
  },
  {
    title: 'QB Contain Geometry',
    href: '/qb-contain-geometry',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    featured: true,
    description: 'Scramble lane angles, edge contain integrity & escape rates',
  },
  {
    title: 'Deep Analysis Hub',
    href: '/analysis',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Statistical matchup breakdowns & efficiency distributions',
  },
  {
    title: 'Coaching Tendencies PROE Matrix',
    href: '/coaching',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Play-caller pace, neutral Pass Rate Over Expectation & fourth-down aggression',
  },
  {
    title: 'Contract Incentives Tracker',
    href: '/contract-incentives',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Late-season yardage, reception & TD bonus escalators',
  },
  {
    title: 'Defensive Rankings Matrix',
    href: '/defenses',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Position-adjusted defensive points allowed & schedule ranks',
  },
  {
    title: 'Defensive Disguise Radar',
    href: '/defensive-disguise',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Pre-snap to post-snap safety shell rotation entropy',
  },
  {
    title: 'Historical Player Comps',
    href: '/historical-comps',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'K-nearest-neighbor NFL career & efficiency comparables',
  },
  {
    title: 'Injury Recovery Calibrator',
    href: '/injury-calibrator',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Position-specific post-injury efficiency & snap ramp curves',
  },
  {
    title: 'Kicker FGOM Indoor/Wind Model',
    href: '/kicker-fgom',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Field goal odds multiplier above expectation by venue',
  },
  {
    title: '10Hz Pre-Snap Motion Telemetry',
    href: '/motion-telemetry',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Motion rate boost to yards per route run & play-action separation',
  },
  {
    title: 'Pace Forecaster',
    href: '/pace-forecaster',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Neutral situation seconds-per-snap & play-volume projections',
  },
  {
    title: 'NFL Player Directory',
    href: '/players',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Searchable NFL player database & team depth links',
  },
  {
    title: 'Rookie Prospect Profiles',
    href: '/prospects',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Combine athleticism, Speed Score & college dominator ratings',
  },
  {
    title: 'Retro Matchup Analyzer',
    href: '/retro',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Historical scheme-vs-scheme performance & boxscore splits',
  },
  {
    title: 'Historical Matchup Simulator',
    href: '/retro-matchup',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Replay historical slates & team archetypes under 2026 rules',
  },
  {
    title: 'Offensive Scheme Explorer',
    href: '/schemes',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Shanahan, McVay, Air Raid & Spread play-action scheme metrics',
  },
  {
    title: 'QB Scramble Forecaster',
    href: '/scramble-forecaster',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Designed rush + broken-pocket scramble yards model',
  },
  {
    title: 'Short Week & TNF Fatigue',
    href: '/short-week-fatigue',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Thursday night short-rest & travel disadvantage impacts',
  },
  {
    title: 'Special Teams Field Position Synergy',
    href: '/special-teams-synergy',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Hidden starting-field yardage & DST return efficiency',
  },
  {
    title: 'Third Down Bailout Targets',
    href: '/third-down-bailout',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'High-leverage chain-mover & blitz-hot target earners',
  },
  {
    title: 'Two-Minute Drill Tempo',
    href: '/two-minute-tempo',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Hurry-up snap rates & trailing fantasy production boosts',
  },
  {
    title: 'NFL Weather Center',
    href: '/weather',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Live kickoff wind speed, precipitation, temperature & dome splits',
  },
  {
    title: 'Expected TD (xTD) Screener',
    href: '/xtd-screener',
    category: 'scouting',
    categoryLabel: 'Scouting & Matchups',
    description: 'Red-zone & goal-line touchdown regression candidates',
  },

  // ================= DFS & TOURNAMENTS =================
  {
    title: "Pick'em Slip Optimizer",
    href: '/pickem-optimizer',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    badge: 'Pick',
    featured: true,
    description: 'Underdog, PrizePicks & Sleeper correlated higher/lower slips',
  },
  {
    title: 'Post-Slate DFS Autopsy',
    href: '/dfs-autopsy',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    badge: 'Grade',
    featured: true,
    description: 'Process vs. luck attribution & tournament stack ROI grader',
  },
  {
    title: '1-Click DFS Exporter & Integrations',
    href: '/integrations',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    badge: 'Push',
    featured: true,
    description: 'DraftKings & FanDuel bulk CSV dispatcher & platform integrations',
  },
  {
    title: '150-Max MME Portfolio',
    href: '/dfs-mme-generator',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    badge: 'MME',
    featured: true,
    description: 'Contrarian solo-winner DraftKings & FanDuel lineup builder',
  },
  {
    title: '100k GPP Contest Simulator',
    href: '/contest-sim',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    badge: '100k',
    featured: true,
    description: 'Contest field equity, top-heavy payouts & duplication risk',
  },
  {
    title: 'Chalk Fades & Pivot Leverage',
    href: '/dfs-pivot-leverage',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    featured: true,
    description: 'Low-owned contrarian leverage plays with high ceiling equity',
  },
  {
    title: 'Salary Topology Heatmap',
    href: '/salary-topology',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    featured: true,
    description: 'DraftKings vs FanDuel positional pricing mispricings',
  },
  {
    title: 'DFS Home Dashboard',
    href: '/dfs',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    featured: true,
    description: 'Core workspace with Draft Mode, DFS Lineup Builder & Scenario Engine',
  },
  {
    title: 'GPP Ownership Leverage',
    href: '/leverage',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    description: 'Ceiling probability minus projected ownership differential finder',
  },
  {
    title: 'Weekly Slate Recap',
    href: '/recap',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    description: 'Post-week slate winners, busts & optimal ownership recap',
  },
  {
    title: 'DFS Syndicates Hub',
    href: '/syndicates',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    description: 'Collaborative coin pooling & shared MME tournament lineups',
  },
  {
    title: 'Strategy Whiteboard',
    href: '/whiteboard',
    category: 'dfs',
    categoryLabel: 'DFS & Tournaments',
    description: 'Interactive Excalidraw canvas for roster & game-stack mapping',
  },

  // ================= ODDS & BETTING =================
  {
    title: 'Week 17 Vegas Game Scripts',
    href: '/game-scripts',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: 'Vegas Script',
    featured: true,
    description: 'Live spreads, O/Us, implied team totals, 1H→2H score scripts & prop alignment',
  },
  {
    title: 'Quant Bet & Fantasy Ledger (Wk 15)',
    href: '/quant-ledger',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: 'Live',
    featured: true,
    description: 'All NFL Week 15 game lines, 48+ props & 5-format fantasy projections',
  },
  {
    title: 'Live Odds Bloomberg Terminal',
    href: '/live-odds-terminal',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: 'Live',
    featured: true,
    description: 'SSE real-time odds, sharp steam ticks & drive expectancy',
  },
  {
    title: 'Sharp Weather & RLM Radar',
    href: '/sharp-weather-radar',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: 'RLM',
    featured: true,
    description: 'Public ticket% vs sharp money%, wind vectors & injury cascade',
  },
  {
    title: 'SGP Covariance Pricer',
    href: '/sgp-covariance',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: 'SGP',
    featured: true,
    description: '5x5 pairwise prop correlation matrix & true-odds SGP pricer',
  },
  {
    title: 'Sharp Alert Bot Builder',
    href: '/alert-bots',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: 'Bots',
    featured: true,
    description: 'Discord, Telegram & SMS webhook triggers on line moves',
  },
  {
    title: '2026 Tax-Ready P&L Ledger',
    href: '/tax-ledger',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: 'Tax',
    featured: true,
    description: 'Multi-site ROI tracking & 1099-MISC Schedule C CSV export',
  },
  {
    title: 'Live Odds Steam Radar',
    href: '/odds-stream',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    featured: true,
    description: 'Sub-second sharp money & reverse-line-movement alerts',
  },
  {
    title: '+EV Prop Scanner',
    href: '/ev-scanner',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    badge: '+EV',
    featured: true,
    description: 'Devigged fair-value player prop edges with Kelly bankroll sizing',
  },
  {
    title: 'Correlation SGP Matrix',
    href: '/correlation',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    featured: true,
    description: 'Same-game parlay synergistic boosts & negative-correlation warnings',
  },
  {
    title: 'Cash Out EV Forecaster',
    href: '/cashout-ev',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    featured: true,
    description: 'Sportsbook hold vs cash-out expected value comparator',
  },
  {
    title: 'Referee Penalty Bias',
    href: '/referee-bias',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    featured: true,
    description: 'Officiating crew-adjusted xDPI flags & hidden air yards',
  },
  {
    title: 'Steam Radar Feed',
    href: '/steam-radar',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    featured: true,
    description: 'Cross-book sportsbook consensus drift detection',
  },
  {
    title: 'Live Vegas Props & Odds Board',
    href: '/odds',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    description: 'Game spreads, totals, alternate lines & player prop markets',
  },
  {
    title: 'Paper Trading Simulator',
    href: '/paper-trading',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    description: 'Risk-free simulated bankroll wagering & verification ledger',
  },
  {
    title: 'Simulated Pickem Paper Slip',
    href: '/paper-trading/pickem',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    description: 'Multi-leg Pickem paper-trading simulator & payout verifier',
  },
  {
    title: 'Portfolio Cash Hedge',
    href: '/portfolio-hedge',
    category: 'odds',
    categoryLabel: 'Odds & Betting',
    description: 'Mean-variance bankroll hedge optimizer across futures & slates',
  },

  // ================= IN-SEASON & LEAGUES =================
  {
    title: 'Universal League Sync',
    href: '/league-sync',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    badge: 'Sync',
    featured: true,
    description: 'Bi-directional Sleeper, ESPN, Yahoo & CBS league sync',
  },
  {
    title: 'Sunday Inactive War Room',
    href: '/inactive-war-room',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    badge: 'Crunch',
    featured: true,
    description: '90-min kickoff inactive cascades & emergency waiver swaps',
  },
  {
    title: 'Sunday AI Audio Briefing',
    href: '/audio-briefing',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    badge: 'Audio',
    featured: true,
    description: '11:35 AM voice briefing tailored to your synced rosters',
  },
  {
    title: 'Live Draft Room Copilot',
    href: '/draft-copilot',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    badge: 'Draft',
    featured: true,
    description: 'Markov positional run forecaster & auction inflation tracker',
  },
  {
    title: 'League-Wide Ripple Simulator',
    href: '/ripple-simulator',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    badge: '50k',
    featured: true,
    description: '50k-run what-if injury & trade playoff equity simulator',
  },
  {
    title: '3-Way Circular Trade Hub',
    href: '/three-way-trade',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    badge: 'Pareto',
    featured: true,
    description: 'Pareto-optimal multi-team win-win trade proposals',
  },
  {
    title: 'FAAB Bidder Matrix',
    href: '/faab',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    featured: true,
    description: 'Nash-equilibrium waiver wire bid pricing matrix',
  },
  {
    title: 'Roster Surgeon Diagnostic',
    href: '/roster-surgeon',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    featured: true,
    description: 'Depth charts, bye-week conflicts & playoff schedule audit',
  },
  {
    title: 'Dynasty Age-Curve Calculator',
    href: '/dynasty',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    featured: true,
    description: 'Multi-year age-curve VORP & rookie pick valuations',
  },
  {
    title: 'All-Play Power Rankings',
    href: '/allplay-rankings',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Schedule-independent all-play win percentage power rankings',
  },
  {
    title: 'Backup RB Touch Cascade',
    href: '/backup-cascade',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Handcuff & vacated backfield touch reallocation modeling',
  },
  {
    title: 'Contingent Value Matrix',
    href: '/contingent-value',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Zero-RB & injury-upside bench stash valuations',
  },
  {
    title: 'Guillotine & Survivor Optimizer',
    href: '/guillotine-survivor',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Weekly floor-first survival probability maximization',
  },
  {
    title: 'Draft Pick Arbitrage',
    href: '/pick-arbitrage',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Trade-down & rookie draft pick surplus value calculator',
  },
  {
    title: 'Playoff Stash Finder',
    href: '/playoff-stash',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Weeks 15–17 dome & funnel-matchup playoff stashes',
  },
  {
    title: 'Playoff Fantasy Calculator',
    href: '/playoffs',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Postseason bracket advancement odds & cumulative fantasy EV',
  },
  {
    title: 'Sunday Quant Briefing',
    href: '/quant-briefing',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Automated Sunday slate weather, injury & +EV action digest',
  },
  {
    title: 'Scoring Format Arbitrage',
    href: '/scoring-arbitrage',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Half-PPR vs Full-PPR vs TE-Premium value delta finder',
  },
  {
    title: 'Live Social Syndicate Feed',
    href: '/social',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Verified slips, public leaderboard & community strategy chatter',
  },
  {
    title: 'Strength of Schedule Matrix',
    href: '/sos',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Team positional matchup difficulty calendar',
  },
  {
    title: 'Full Season SOS Heatmap',
    href: '/sos-heatmap',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Weeks 1–17 positional matchup difficulty heat matrix',
  },
  {
    title: 'Sunday Live Sweat Meter',
    href: '/sweat-meter',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Real-time head-to-head matchup win probability tracker',
  },
  {
    title: 'Taxi Squad Optimizer',
    href: '/taxi-squad-optimizer',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Dynasty roster stash upside & roster spot efficiency',
  },
  {
    title: 'Fair Trade Arbitrator',
    href: '/trade-arbitrator',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Instant multi-player dynasty & redraft trade fairness audit',
  },
  {
    title: 'Dynasty Trade Finder',
    href: '/trade-finder',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Automated leaguemate roster-fit trade proposal generator',
  },
  {
    title: 'Waiver Freeze Trap Detector',
    href: '/waiver-freeze-trap',
    category: 'leagues',
    categoryLabel: 'In-Season & Leagues',
    description: 'Bye-week & Thursday-lock waiver freeze timing arbitrage',
  },

  // ================= QUANT LAB & TELEMETRY =================
  {
    title: 'Week 17 Interactive Maya Broadcast',
    href: '/week17-broadcast',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'VIDEO',
    featured: true,
    description: 'Interactive Maya 3D avatar broadcast with instant skip to every player, team, matchup & prop',
  },
  {
    title: 'Maya Sports Broadcast Network',
    href: '/maya-network',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'LIVE STUDIO',
    featured: true,
    description: '12 sports media analysts across Podcasts, Debate Panels, Play-by-Play Booths, Sideline & Publications',
  },
  {
    title: '100k WebGPU Simulator',
    href: '/webgpu-sim',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'GPU',
    featured: true,
    description: 'Zero-latency client-side WebGPU Monte Carlo simulations',
  },
  {
    title: 'Syndicate Portfolio Hub',
    href: '/syndicate-portfolio',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'Risk',
    featured: true,
    description: 'Multi-platform exposure guardrails, Sharpe & Sortino ledger',
  },
  {
    title: 'Automated MLOps Center',
    href: '/mlops',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'Auto',
    featured: true,
    description: 'Continuous PSI drift telemetry & automated recalibration hooks',
  },
  {
    title: '5-Model ML Ensemble',
    href: '/ml-ensemble',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'Stack',
    featured: true,
    description: 'XGBoost, LightGBM, CatBoost, BART & TGNN stacked pipeline',
  },
  {
    title: '10k Live Monte Carlo',
    href: '/live-monte-carlo',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: '10k',
    featured: true,
    description: 'In-game play-by-play distribution micro-simulations',
  },
  {
    title: 'Copula Tail Modeling',
    href: '/copula-modeling',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'Copula',
    featured: true,
    description: 'Gaussian vs Student-t joint tail dependency modeling',
  },
  {
    title: 'Stadium Aerodynamics',
    href: '/stadium-aerodynamics',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'Wind',
    featured: true,
    description: 'NOAA Doppler crossfield wind vectors across 30 NFL venues',
  },
  {
    title: 'Accuracy Backtest Audit',
    href: '/calibration-backtest',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    featured: true,
    description: 'Public Brier score ledger & projection MAE verification',
  },
  {
    title: 'Quant Dictionary',
    href: '/dictionary',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    badge: 'Docs',
    featured: true,
    description: '30+ statistical formula definitions & interactive UI tooltips',
  },
  {
    title: 'Bust Probability Autopsy',
    href: '/bust-autopsy',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Historical bust risk profiles & floor decay diagnostics',
  },
  {
    title: 'J.A.R.V.I.S. Quant Chat Terminal',
    href: '/chat',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Full-screen AI SQL & quantitative research assistant',
  },
  {
    title: 'Clock Bleed Simulator',
    href: '/clock-bleed',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Late-game kneel-down & 4-minute offense variance engine',
  },
  {
    title: 'NFL Data Explorer',
    href: '/data',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Raw play-by-play & advanced metrics dataset explorer',
  },
  {
    title: 'Interactive Data Explorer',
    href: '/data-explorer',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Filterable player telemetry, target share & efficiency explorer',
  },
  {
    title: 'Developer API Gateway',
    href: '/developer',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'REST endpoints, API keys, OpenAPI specs & rate limits',
  },
  {
    title: 'Drive Expectancy Engine',
    href: '/drive-expectancy',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Expected points & yard-line Markov drive progression states',
  },
  {
    title: 'Halftime Adjustments Tracker',
    href: '/halftime-adjustments',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: '3rd-quarter EPA & play-calling pivot differentials',
  },
  {
    title: 'Executive Quant Dashboard',
    href: '/quant-dashboard',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Unified KPI summary of projections, lines & edge signals',
  },
  {
    title: 'Model Verification Ledger',
    href: '/verification',
    category: 'quant',
    categoryLabel: 'Quant Lab & Telemetry',
    description: 'Immutable prediction timestamp proofs & SHA audit receipts',
  },

  // ================= HOME, DIRECTORY & ACCOUNT =================
  {
    title: 'All Views Directory',
    href: '/explore',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    badge: 'All',
    featured: true,
    description: 'Browse, filter & launch every dashboard, model & simulator in FantasyQuant',
  },
  {
    title: 'FantasyQuant Home',
    href: '/',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    featured: true,
    description: 'Main landing page, interactive simulator & quick-launch hub',
  },
  {
    title: 'Pricing & Subscriptions',
    href: '/pricing',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    featured: true,
    description: 'Pro, Max & Syndicate tiers with purchase restoration',
  },
  {
    title: 'Account Settings & GDPR Export',
    href: '/settings/account',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Password, ensemble weights, billing portal & full GDPR export',
  },
  {
    title: 'User Profile & Bankrolls',
    href: '/profile',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Tracked bankroll ledger & personal performance metrics',
  },
  {
    title: 'Sign In / Sign in with Apple',
    href: '/login',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Authenticate with Email, Apple, or Google',
  },
  {
    title: 'Create Account',
    href: '/register',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Register a new FantasyQuant account',
  },
  {
    title: 'Password Recovery',
    href: '/forgot-password',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Request a password reset verification email',
  },
  {
    title: 'Reset Password',
    href: '/reset-password',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Complete password update with recovery token',
  },
  {
    title: 'Parental Controls & Locker Room Mode',
    href: '/parental-controls',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    badge: 'Safety',
    featured: true,
    description: 'Age-appropriate content ratings, Guardian PIN lock & 18+ Locker Room Mode verification',
  },
  {
    title: 'Account Deletion & Portability',
    href: '/account-deletion',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Public data archive download & permanent account deletion',
  },
  {
    title: 'Privacy Policy',
    href: '/privacy',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Data privacy, third-party AI disclosure & user rights',
  },
  {
    title: 'Terms of Service & EULA',
    href: '/terms',
    category: 'account',
    categoryLabel: 'Home, Directory & Account',
    description: 'Analytics disclaimer & subscription terms',
  },
] as const;

export const DYNAMIC_QUICK_LINKS: readonly DynamicQuickLink[] = [
  {
    title: 'Cowboys Player Deep Dive (DAL)',
    href: '/players/DAL',
    badge: 'Team',
    description: 'Sample dynamic player/team breakdown route (/players/[id])',
  },
  {
    title: 'QB Strength of Schedule',
    href: '/strength-of-schedule/QB',
    badge: 'SOS',
    description: 'Position-specific QB schedule difficulty (/strength-of-schedule/[position])',
  },
  {
    title: 'RB Strength of Schedule',
    href: '/strength-of-schedule/RB',
    badge: 'SOS',
    description: 'Position-specific RB schedule difficulty matrix',
  },
  {
    title: 'WR Strength of Schedule',
    href: '/strength-of-schedule/WR',
    badge: 'SOS',
    description: 'Position-specific WR schedule difficulty matrix',
  },
  {
    title: 'TE Strength of Schedule',
    href: '/strength-of-schedule/TE',
    badge: 'SOS',
    description: 'Position-specific TE schedule difficulty matrix',
  },
] as const;

export function getItemsByCategory(
  category: NavCategoryId,
  items: readonly NavigationItem[] = PUBLIC_NAVIGATION_ITEMS
): NavigationItem[] {
  return items.filter((item) => item.category === category);
}

export function getFeaturedItemsByCategory(
  category: NavCategoryId,
  items: readonly NavigationItem[] = PUBLIC_NAVIGATION_ITEMS
): NavigationItem[] {
  return items.filter((item) => item.category === category && item.featured);
}

export function searchNavigationItems(
  items: readonly NavigationItem[],
  query: string,
  category?: NavCategoryId | 'all'
): NavigationItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category && category !== 'all' && item.category !== category) {
      return false;
    }
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      item.href.toLowerCase().includes(q) ||
      (item.badge ? item.badge.toLowerCase().includes(q) : false)
    );
  });
}

export function getCategoryCounts(
  items: readonly NavigationItem[] = PUBLIC_NAVIGATION_ITEMS
): Record<NavCategoryId, number> {
  const counts: Record<NavCategoryId, number> = {
    scouting: 0,
    dfs: 0,
    odds: 0,
    leagues: 0,
    quant: 0,
    account: 0,
  };
  for (const item of items) {
    counts[item.category] += 1;
  }
  return counts;
}
