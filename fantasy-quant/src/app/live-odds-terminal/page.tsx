'use client';

import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  Activity, 
  Flame, 
  TrendingUp, 
  ShieldCheck, 
  RefreshCw, 
  AlertCircle,
  Radio,
  Sliders,
  DollarSign
} from 'lucide-react';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import GlobalNavbar from '@/components/GlobalNavbar';

interface LiveSteamEvent {
  id: string;
  player: string;
  market: string;
  consensusOdds: number;
  deviggedFairOdds: number;
  sharpEdgePct: number;
  steamVelocityMph: number;
  isRLM: boolean;
  kellyFractionPct: number;
  timestamp: string;
}

interface GameTick {
  gameId: string;
  matchup: string;
  score: { sea: number; ari: number };
  quarter: number;
  timeRemaining: string;
  downAndDistance: string;
  fieldPosition: string;
  possession: string;
  winProbability: { sea: number; ari: number };
  driveExpectancyPoints: number;
}

export default function LiveOddsTerminalPage() {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [bankroll, setBankroll] = useState<number>(10000);
  const [gameTick, setGameTick] = useState<GameTick | null>({
    gameId: 'sea-ari-2026',
    matchup: 'Seattle Seahawks @ Arizona Cardinals',
    score: { sea: 24, ari: 20 },
    quarter: 3,
    timeRemaining: '06:14',
    downAndDistance: '3rd & 2',
    fieldPosition: 'ARI 22',
    possession: 'SEA',
    winProbability: { sea: 0.724, ari: 0.276 },
    driveExpectancyPoints: 4.85,
  });

  const [steamFeed, setSteamFeed] = useState<LiveSteamEvent[]>([
    {
      id: 'stm-init-1',
      player: 'George Pickens (DAL)',
      market: 'Receiving Yards Over 72.5',
      consensusOdds: -110,
      deviggedFairOdds: -128,
      sharpEdgePct: 6.4,
      steamVelocityMph: 9.2,
      isRLM: true,
      kellyFractionPct: 2.4,
      timestamp: '19:04:12 EST',
    },
    {
      id: 'stm-init-2',
      player: 'Sam Darnold (SEA)',
      market: 'Passing Yards Over 242.5',
      consensusOdds: -115,
      deviggedFairOdds: -134,
      sharpEdgePct: 5.8,
      steamVelocityMph: 8.1,
      isRLM: true,
      kellyFractionPct: 2.1,
      timestamp: '19:03:55 EST',
    },
    {
      id: 'stm-init-3',
      player: 'Bijan Robinson (ATL)',
      market: 'Rushing Yards Over 84.5',
      consensusOdds: -112,
      deviggedFairOdds: -125,
      sharpEdgePct: 4.9,
      steamVelocityMph: 6.7,
      isRLM: false,
      kellyFractionPct: 1.8,
      timestamp: '19:02:40 EST',
    },
  ]);

  // Connect to SSE Stream
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/ws/live-feed');

      eventSource.addEventListener('connect', () => {
        setIsConnected(true);
      });

      eventSource.addEventListener('tick', (e) => {
        try {
          const parsed = JSON.parse(e.data);
          if (parsed.game) {
            setGameTick(parsed.game);
          }
          if (parsed.steamAlert) {
            setSteamFeed(prev => [
              { ...parsed.steamAlert, timestamp: new Date().toLocaleTimeString() },
              ...prev.slice(0, 7),
            ]);
          }
        } catch {
          // ignore parse errors
        }
      });

      eventSource.onerror = () => {
        setIsConnected(false);
      };
    } catch {
      setIsConnected(false);
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Terminal Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-cyan-400 animate-pulse" />
                BLOOMBERG TERMINAL V4.2
              </span>
              <span className="text-xs text-slate-500 font-mono">Institutional Odds Steam & Drive Expectancy</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Sub-Second Live Odds & Drive Expectancy Terminal
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Real-time Server-Sent Events (SSE) streaming sharp money velocity, Devigged Fair Value, Reverse Line Movement (RLM), and in-game drive expectancy.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Bankroll Size</div>
                <input
                  type="number"
                  value={bankroll}
                  onChange={(e) => setBankroll(Number(e.target.value))}
                  className="w-24 bg-transparent font-mono font-bold text-sm text-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
              <span className="font-mono text-slate-300">
                {isConnected ? 'LIVE FEED (12ms)' : 'STANDBY READY'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Game In-Game Drive Expectancy Card */}
        {gameTick && (
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black uppercase tracking-wider animate-pulse">
                    Q{gameTick.quarter} {gameTick.timeRemaining}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {gameTick.downAndDistance} at {gameTick.fieldPosition}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-white">
                  {gameTick.matchup}
                </h2>
                <div className="text-sm font-mono text-cyan-400 mt-1">
                  Current Score: SEA {gameTick.score.sea} - {gameTick.score.ari} ARI
                </div>
              </div>

              {/* Real-time Math Counters */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-center">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold mb-0.5">Drive Expectancy</div>
                  <div className="text-xl font-black text-emerald-400 font-mono">
                    +{gameTick.driveExpectancyPoints.toFixed(2)} pts
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">82.4% TD/FG conversion</div>
                </div>

                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-center">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold mb-0.5">Win Probability</div>
                  <div className="text-xl font-black text-cyan-400 font-mono">
                    {(gameTick.winProbability.sea * 100).toFixed(1)}% SEA
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">27.6% ARI</div>
                </div>

                <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-center col-span-2 sm:col-span-1">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold mb-0.5">In-Game PACE</div>
                  <div className="text-xl font-black text-purple-400 font-mono">
                    23.8s / play
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">+4.2 plays over avg</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Real-Time Institutional Steam Radar Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-400" />
                Institutional Sharp Steam & RLM Radar
                <QuantTooltip term="Steam Velocity" showIcon={true} />
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Detects aggressive market movements across sharp syndicates (Pinnacle/Circa) prior to public retail books updating.
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
              Auto-Streaming Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Player & Market</th>
                  <th className="py-3 px-3">
                    <span className="flex items-center gap-1">
                      Consensus Line
                    </span>
                  </th>
                  <th className="py-3 px-3">
                    <span className="flex items-center gap-1">
                      Devigged Fair Value
                      <QuantTooltip term="Devigged Odds" showIcon={true} />
                    </span>
                  </th>
                  <th className="py-3 px-3">Sharp Edge</th>
                  <th className="py-3 px-3">
                    <span className="flex items-center gap-1">
                      RLM Signal
                      <QuantTooltip term="RLM" showIcon={true} />
                    </span>
                  </th>
                  <th className="py-3 px-3">
                    <span className="flex items-center gap-1">
                      Kelly Stake
                      <QuantTooltip term="Kelly Criterion" showIcon={true} />
                    </span>
                  </th>
                  <th className="py-3 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {steamFeed.map((item) => {
                  const stakeDollars = Math.round((bankroll * (item.kellyFractionPct / 100)) * 100) / 100;

                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-sans">
                        <div className="font-bold text-white text-sm">{item.player}</div>
                        <div className="text-slate-400 text-xs font-mono">{item.market}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-300 font-bold">
                        {item.consensusOdds > 0 ? `+${item.consensusOdds}` : item.consensusOdds}
                      </td>
                      <td className="py-3 px-3 text-cyan-400 font-bold">
                        {item.deviggedFairOdds > 0 ? `+${item.deviggedFairOdds}` : item.deviggedFairOdds}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                          +{item.sharpEdgePct.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-3 font-sans">
                        {item.isRLM ? (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px] border border-amber-500/40">
                            RLM DETECTED
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Normal Drift</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <div className="font-bold text-emerald-400 font-mono">
                          ${stakeDollars.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          ({item.kellyFractionPct}% bankroll)
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px]">
                        {item.timestamp}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
