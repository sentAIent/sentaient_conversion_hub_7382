'use client';

import React, { useState, useMemo } from 'react';
import { 
  Search, 
  TrendingUp, 
  Sparkles, 
  Flame, 
  ChevronDown, 
  ChevronUp, 
  Zap, 
  DollarSign, 
  Target, 
  Activity, 
  Layers,
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';

export interface WaiverPlayer {
  id: string;
  name: string;
  team: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  rosteredPct: number;
  projPts: number;
  ceilingPts: number;
  floorPts: number;
  mlConfidence: number;
  faabRecommended: string;
  priorityTier: 'PRIORITY ADD' | 'HIGH-UPSIDE STASH' | 'FLEX FLYER' | 'TD STREAMER' | 'MONITOR ONLY';
  keyMetric: string;
  routesRunPct: string;
  targetShare: string;
  redZoneUsage: string;
  yprr: string;
  coachingIntel: string;
  depthChartContext: string;
  playoffOutlook: string;
}

const WAIVER_TARGETS: WaiverPlayer[] = [
  {
    id: 'barner-aj-sea',
    name: 'AJ Barner',
    team: 'SEA',
    position: 'TE',
    rosteredPct: 18,
    projPts: 12.8,
    ceilingPts: 18.5,
    floorPts: 8.2,
    mlConfidence: 89,
    faabRecommended: '15-22%',
    priorityTier: 'PRIORITY ADD',
    keyMetric: '86% Snap Share • 2nd in Team Routes (76)',
    routesRunPct: '78.4%',
    targetShare: '16.5%',
    redZoneUsage: '1-yd Rush TD ("Tush Push" goal line role)',
    yprr: '1.48 YPRR',
    coachingIntel: 'Seahawks coaching staff is deliberately utilizing Barner at the "F" spot and fullback to manufacture mismatches in the Shanahan scheme. Sam Darnold consistently relies on him as the primary underneath progression.',
    depthChartContext: 'Undisputed TE1. Out-snapping Eric Saubert and Elijah Arroyo by over 40% margin.',
    playoffOutlook: 'Weeks 15-17 feature matchups against bottom-10 defenses vs tight ends. Top TE priority of the season.'
  },
  {
    id: 'wilson-roman-pit',
    name: 'Roman Wilson',
    team: 'PIT',
    position: 'WR',
    rosteredPct: 24,
    projPts: 10.4,
    ceilingPts: 17.2,
    floorPts: 5.1,
    mlConfidence: 82,
    faabRecommended: '6-10%',
    priorityTier: 'HIGH-UPSIDE STASH',
    keyMetric: '6.0 Targets/Gm Baseline • 38-yd TD Explosiveness',
    routesRunPct: '64.2%',
    targetShare: '17.8%',
    redZoneUsage: '14.3% RZ Target Share',
    yprr: '1.85 YPRR',
    coachingIntel: 'Arthur Smith praised Wilson\'s vertical separation speed, but cautioned on ball security after a Week 3 drop-INT gave Germie Bernard fourth-quarter slot snaps. Staff views him as their primary slot speedster.',
    depthChartContext: 'WR3/Primary Slot behind DK Metcalf (acquired 2025) and Michael Pittman Jr. (acquired March 2026).',
    playoffOutlook: 'High-variance flex play with massive ceiling if either Metcalf or Pittman commands double-coverage.'
  },
  {
    id: 'watkins-jordan-sf',
    name: 'Jordan Watkins',
    team: 'SF',
    position: 'WR',
    rosteredPct: 9,
    projPts: 9.6,
    ceilingPts: 16.0,
    floorPts: 4.2,
    mlConfidence: 77,
    faabRecommended: '4-8%',
    priorityTier: 'FLEX FLYER',
    keyMetric: '30.0 YPRR on Debut • 2 Rec / 60 Yds',
    routesRunPct: '42.0%',
    targetShare: '12.0%',
    redZoneUsage: '0 RZ Targets (downfield burner role)',
    yprr: '30.0 YPRR (Sample: 2 routes)',
    coachingIntel: 'Kyle Shanahan noted Watkins\' seamless grasp of motion pre-snap assignments during Mike Evans\' rib injury and Demarcus Robinson\'s high-ankle sprain IR designation.',
    depthChartContext: 'Elevated from healthy scratch to WR3 rotation during active receiver injury wave.',
    playoffOutlook: 'Short-term ceiling play. High-octane offense creates open looks, but role will compress when veterans return.'
  },
  {
    id: 'mitchell-keaton-lac',
    name: 'Keaton Mitchell',
    team: 'LAC',
    position: 'RB',
    rosteredPct: 31,
    projPts: 7.2,
    ceilingPts: 19.0,
    floorPts: 2.0,
    mlConfidence: 74,
    faabRecommended: '3-6% (Stash)',
    priorityTier: 'HIGH-UPSIDE STASH',
    keyMetric: '8.4 YPC Career Burst • Ankle Boot Recovery',
    routesRunPct: '28.5%',
    targetShare: '8.5%',
    redZoneUsage: '12% of inside-the-10 touches',
    yprr: '1.92 YPRR',
    coachingIntel: 'Jim Harbaugh affirmed Mitchell is "progressing on schedule" after being spotted in a walking boot. Team is preserving his dynamic change-of-pace gear behind rookie Omarion Hampton and Kimani Vidal.',
    depthChartContext: 'Signed 2-year $9.25M free agent deal with Chargers in March 2026. Explosive committee weapon.',
    playoffOutlook: 'Pure lotto ticket. If he returns to full health for late season, his home-run ability can win playoff weeks in 10-12 touches.'
  },
  {
    id: 'teslaa-isaac-det',
    name: 'Isaac TeSlaa',
    team: 'DET',
    position: 'WR',
    rosteredPct: 14,
    projPts: 8.5,
    ceilingPts: 15.4,
    floorPts: 3.5,
    mlConfidence: 79,
    faabRecommended: '3-5%',
    priorityTier: 'FLEX FLYER',
    keyMetric: '71% Snap Rate • 18.4 Yards/Catch',
    routesRunPct: '68.0%',
    targetShare: '11.4%',
    redZoneUsage: '22% 4th-Down & Red-Zone package rate',
    yprr: '1.62 YPRR',
    coachingIntel: 'Dan Campbell singled out TeSlaa\'s blocking and size at the catch point on high-leverage downs. Role is heavily situation-driven in high-scoring offense.',
    depthChartContext: 'WR3 behind Amon-Ra St. Brown and Jameson Williams. Competes with Sam LaPorta and Tyler Conklin for intermediate targets.',
    playoffOutlook: 'Viable deep league bye-week streamer with multi-touchdown upside in shootouts.'
  },
  {
    id: 'fant-noah-no',
    name: 'Noah Fant',
    team: 'NO',
    position: 'TE',
    rosteredPct: 42,
    projPts: 7.9,
    ceilingPts: 14.5,
    floorPts: 2.0,
    mlConfidence: 71,
    faabRecommended: '2-4%',
    priorityTier: 'TD STREAMER',
    keyMetric: '3 Touchdowns • 5.1 aDOT Red-Zone Weapon',
    routesRunPct: '45.2%',
    targetShare: '13.2%',
    redZoneUsage: '33% Team Red-Zone Target Share',
    yprr: '1.24 YPRR',
    coachingIntel: 'Klint Kubiak frequently schemed Fant into red-zone sprintouts and goal-line seam routes with QB Tyler Shough, despite Juwan Johnson leading total routes.',
    depthChartContext: 'TE2 behind Juwan Johnson. Strictly a touchdown-dependent red-zone weapon.',
    playoffOutlook: 'Boom-or-bust streamer. Floor is 0 points without a touchdown; ceiling is 2 scores.'
  },
  {
    id: 'horton-tory-sea',
    name: 'Tory Horton',
    team: 'SEA',
    position: 'WR',
    rosteredPct: 7,
    projPts: 4.8,
    ceilingPts: 12.0,
    floorPts: 1.0,
    mlConfidence: 68,
    faabRecommended: '0-2%',
    priorityTier: 'MONITOR ONLY',
    keyMetric: '16.0 YPC • 100% Catch Rate (3/3 for 48 yds)',
    routesRunPct: '22.0%',
    targetShare: '6.5%',
    redZoneUsage: '0% RZ Share',
    yprr: '2.18 YPRR',
    coachingIntel: 'Mike Macdonald highlighted Horton\'s special teams gunner play and poise on 3rd down conversions, but reiterated JSN, Shaheed, and Cooper Kupp dominate 3-WR sets.',
    depthChartContext: 'WR4 / Return Specialist. Requires injury to Kupp or Shaheed to unlock 50%+ route share.',
    playoffOutlook: 'Dynasty stash only. Do not spend meaningful FAAB in redraft leagues.'
  }
];

export default function WaiverWire() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPos, setSelectedPos] = useState<string>('ALL');
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>('barner-aj-sea');

  const filteredPlayers = useMemo(() => {
    return WAIVER_TARGETS.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.team.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPos = selectedPos === 'ALL' || p.position === selectedPos;
      const matchTier = selectedTier === 'ALL' || p.priorityTier === selectedTier;
      return matchSearch && matchPos && matchTier;
    });
  }, [searchQuery, selectedPos, selectedTier]);

  const toggleExpand = (id: string) => {
    setExpandedPlayer(prev => prev === id ? null : id);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
              <Sparkles size={12} /> PyTorch Quant Models
            </span>
            <span className="text-xs text-slate-500 font-mono">Week 10 Live Wire</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Algorithmic Waiver Wire Wiretap
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Synthesizing 2026 coaching schemes, snap counts, and route shares into high-conviction FAAB recommendations.
          </p>
        </div>

        {/* Search & Quick Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search player or team..." 
              className="bg-black/50 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 w-52 sm:w-64 transition-all"
            />
          </div>

          {/* Positional Filter Pills */}
          <div className="flex bg-black/40 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'WR', 'RB', 'TE'].map(pos => (
              <button
                key={pos}
                onClick={() => setSelectedPos(pos)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  selectedPos === pos 
                    ? 'bg-indigo-600 text-white shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Priority Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs text-slate-400 border-b border-slate-800/60">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-300">Filter by Tier:</span>
          <select 
            value={selectedTier}
            onChange={e => setSelectedTier(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1 text-xs focus:outline-none"
          >
            <option value="ALL">All Priority Tiers</option>
            <option value="PRIORITY ADD">Priority Add (High FAAB)</option>
            <option value="HIGH-UPSIDE STASH">High-Upside Stash</option>
            <option value="FLEX FLYER">Flex Flyer</option>
            <option value="TD STREAMER">TD Streamer</option>
            <option value="MONITOR ONLY">Monitor Only</option>
          </select>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Priority Add</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> Upside Stash</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500"></span> TD Streamer</span>
        </div>
      </div>

      {/* Players List Table */}
      <div className="mt-4 space-y-3">
        {filteredPlayers.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <ShieldAlert size={36} className="mx-auto mb-2 opacity-50 text-slate-400" />
            <p>No waiver wire targets match the current filter criteria.</p>
          </div>
        ) : (
          filteredPlayers.map(player => {
            const isExpanded = expandedPlayer === player.id;
            const isPriority = player.priorityTier === 'PRIORITY ADD';
            const isStash = player.priorityTier === 'HIGH-UPSIDE STASH';

            return (
              <div 
                key={player.id}
                className={`border rounded-xl transition-all duration-200 overflow-hidden ${
                  isPriority 
                    ? 'border-emerald-500/30 bg-emerald-950/10 hover:border-emerald-500/50' 
                    : isStash 
                      ? 'border-indigo-500/30 bg-indigo-950/10 hover:border-indigo-500/50' 
                      : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                }`}
              >
                {/* Header Row */}
                <div 
                  onClick={() => toggleExpand(player.id)}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer select-none"
                >
                  {/* Left: Player Identity */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-white border border-white/5 shadow-inner">
                      {player.position}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-white hover:text-indigo-400 transition-colors">
                          {player.name}
                        </span>
                        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                          {player.team}
                        </span>
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                          isPriority 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                            : isStash 
                              ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' 
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {player.priorityTier}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 font-medium flex items-center gap-2">
                        <span>{player.keyMetric}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Quant Metrics & FAAB */}
                  <div className="flex items-center justify-between md:justify-end gap-6">
                    <div className="text-left md:text-right">
                      <div className="text-xs text-slate-500">Proj / Ceiling</div>
                      <div className="text-sm font-bold text-white font-mono">
                        {player.projPts} <span className="text-xs font-normal text-slate-500">/ {player.ceilingPts} pts</span>
                      </div>
                    </div>

                    <div className="text-left md:text-right">
                      <div className="text-xs text-slate-500">FAAB Bid</div>
                      <div className="text-sm font-bold text-amber-400 font-mono flex items-center md:justify-end gap-0.5">
                        <DollarSign size={13} className="text-amber-500 -mr-0.5" />
                        {player.faabRecommended}
                      </div>
                    </div>

                    <div className="text-left md:text-right hidden sm:block">
                      <div className="text-xs text-slate-500">Rostered</div>
                      <div className="text-sm font-medium text-slate-300 font-mono">
                        {player.rosteredPct}%
                      </div>
                    </div>

                    <div className="p-1 rounded-lg bg-slate-800/60 text-slate-400">
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>
                </div>

                {/* Expanded Deep Dive Drawer */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-800/80 bg-black/30 space-y-4 text-sm">
                    {/* Stat Badges Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                      <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Activity size={12} className="text-indigo-400" /> Route Share
                        </div>
                        <div className="text-base font-bold text-white font-mono">{player.routesRunPct}</div>
                      </div>

                      <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Target size={12} className="text-emerald-400" /> Target Share
                        </div>
                        <div className="text-base font-bold text-white font-mono">{player.targetShare}</div>
                      </div>

                      <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Zap size={12} className="text-amber-400" /> Efficiency (YPRR)
                        </div>
                        <div className="text-base font-bold text-white font-mono">{player.yprr}</div>
                      </div>

                      <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                        <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Sparkles size={12} className="text-fuchsia-400" /> ML Confidence
                        </div>
                        <div className="text-base font-bold text-fuchsia-400 font-mono">{player.mlConfidence}%</div>
                      </div>
                    </div>

                    {/* Red Zone & Depth Chart Section */}
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="bg-slate-900/50 p-3.5 rounded-xl border border-slate-800/80">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                          <Flame size={13} className="text-red-400" /> Red Zone Utilization
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed">{player.redZoneUsage}</p>
                      </div>

                      <div className="bg-slate-900/50 p-3.5 rounded-xl border border-slate-800/80">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                          <Layers size={13} className="text-blue-400" /> 2026 Depth Chart Status
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed">{player.depthChartContext}</p>
                      </div>
                    </div>

                    {/* Coaching Intel & Scheme Fit */}
                    <div className="bg-indigo-950/20 p-4 rounded-xl border border-indigo-500/20">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1 flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-indigo-400" /> Coaching Comments & Scheme Fit
                      </h4>
                      <p className="text-xs text-slate-200 leading-relaxed italic">
                        "{player.coachingIntel}"
                      </p>
                    </div>

                    {/* Playoff Outlook */}
                    <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                      <div>
                        <span className="font-semibold text-slate-300">Playoff Schedule Outlook (Weeks 15-17): </span>
                        <span>{player.playoffOutlook}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
