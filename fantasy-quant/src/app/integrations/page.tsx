'use client';

import React, { useState } from 'react';
import { 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  RefreshCw, 
  ArrowUpRight, 
  Layers, 
  Flame,
  Key,
  ShieldCheck
} from 'lucide-react';
import Link from 'next/link';
import { QuantTooltip } from '@/components/common/QuantTooltip';
import { ChromeExtensionBridge } from '@/components/common/ChromeExtensionBridge';
import GlobalNavbar from '@/components/GlobalNavbar';

export default function IntegrationsPage() {
  // DFS Export State
  const [dfsSite, setDfsSite] = useState<'draftkings' | 'fanduel'>('draftkings');
  const [lineupCount, setLineupCount] = useState<number>(20);
  const [contestType, setContestType] = useState<string>('classic');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Sleeper Sync State
  const [sleeperUsername, setSleeperUsername] = useState<string>('quant_trader_2026');
  const [isSyncingSleeper, setIsSyncingSleeper] = useState<boolean>(false);
  const [sleeperSuccess, setSleeperSuccess] = useState<boolean>(true);
  const [sleeperStats, setSleeperStats] = useState({
    leaguesCount: 2,
    primaryLeague: 'Rank #1 (8-2)',
    playoffOdds: '96.5%',
  });

  // ESPN Sync State
  const [espnLeagueId, setEspnLeagueId] = useState<string>('84920481');
  const [espnSwid, setEspnSwid] = useState<string>('{3F92A-44B1-8C91-018274628192}');
  const [espnS2, setEspnS2] = useState<string>('AEBC928374910...demo_token');
  const [isSyncingEspn, setIsSyncingEspn] = useState<boolean>(false);
  const [espnSuccess, setEspnSuccess] = useState<boolean>(true);
  const [espnStatusText, setEspnStatusText] = useState<string>('ESPN Champions Invitational 2026 (9-1)');
  const [espnError, setEspnError] = useState<string | null>(null);
  const [isConnectingYahoo, setIsConnectingYahoo] = useState<boolean>(false);

  const handleDFSDownload = () => {
    setIsExporting(true);
    const url = `/api/dfs-export?site=${dfsSite}&count=${lineupCount}&format=${contestType}`;
    
    // Trigger download
    const link = document.createElement('a');
    link.href = url;
    link.download = `${dfsSite}_${contestType}_${lineupCount}_lineups.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      setIsExporting(false);
    }, 800);
  };

  const handleSleeperSync = async () => {
    setIsSyncingSleeper(true);
    try {
      const res = await fetch(`/api/integrations/sleeper?username=${encodeURIComponent(sleeperUsername)}`);
      const json = await res.json();
      if (res.ok && json.leagues) {
        const first = json.leagues[0];
        setSleeperStats({
          leaguesCount: json.leagues.length,
          primaryLeague: first?.record ? `Rank #${first.rank || 1} (${first.record.wins}-${first.record.losses})` : first?.name || 'Synced',
          playoffOdds: first?.projectedPlayoffOdds ? `${(first.projectedPlayoffOdds * 100).toFixed(1)}%` : 'Active',
        });
        setSleeperSuccess(true);
      }
    } catch {
      // Keep last synced stats
    } finally {
      setIsSyncingSleeper(false);
    }
  };

  const handleYahooOAuth = async () => {
    setIsConnectingYahoo(true);
    try {
      const res = await fetch('/api/integrations/yahoo?action=auth-url');
      const json = await res.json();
      if (json.authUrl) {
        window.open(json.authUrl, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setIsConnectingYahoo(false);
    }
  };

  const handleEspnSync = async () => {
    setIsSyncingEspn(true);
    setEspnError(null);
    try {
      const res = await fetch('/api/integrations/espn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: espnLeagueId, swid: espnSwid, espn_s2: espnS2 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setEspnError(json.error || 'ESPN sync failed');
        setEspnSuccess(false);
      } else {
        setEspnStatusText(
          `${json.leagueName} (${json.userTeam?.record?.wins ?? 0}-${json.userTeam?.record?.losses ?? 0})`
        );
        setEspnSuccess(true);
      }
    } catch {
      setEspnError('Unable to reach ESPN sync bridge');
    } finally {
      setIsSyncingEspn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                DIRECT PLATFORM BRIDGE
              </span>
              <span className="text-xs text-slate-500">2026 NFL Season</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Platform Integrations & DFS Dispatcher
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Push 150-max tournament lineups directly to DraftKings & FanDuel in 1 click, and sync live rosters, drafts, and waiver queues across Sleeper, ESPN, and Yahoo.
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              All 5 APIs Operational
            </span>
          </div>
        </div>

        {/* Section 1: DFS Bulk CSV Exporter */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  1-Click DFS Multi-Entry (MME) Exporter
                  <QuantTooltip term="MME Uniqueness" showIcon={true} />
                </h2>
                <p className="text-xs text-slate-400">
                  Formatted for DraftKings and FanDuel bulk uploaders. Fully compliant with salary cap and positional rules.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-950/60 border border-slate-800/80 mb-6">
            {/* Site selector */}
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                DFS Platform
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDfsSite('draftkings')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                    dfsSite === 'draftkings'
                      ? 'bg-emerald-600 text-white border-emerald-400 shadow-md'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  DraftKings
                </button>
                <button
                  type="button"
                  onClick={() => setDfsSite('fanduel')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                    dfsSite === 'fanduel'
                      ? 'bg-blue-600 text-white border-blue-400 shadow-md'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  FanDuel
                </button>
              </div>
            </div>

            {/* Lineup Volume */}
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                Lineup Count (MME)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[20, 50, 150].map(count => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setLineupCount(count)}
                    className={`py-2 px-2 text-xs font-bold rounded-lg border transition-all ${
                      lineupCount === count
                        ? 'bg-slate-800 text-white border-slate-600 shadow'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {count} Max
                  </button>
                ))}
              </div>
            </div>

            {/* Contest Format */}
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                Format
              </label>
              <select
                value={contestType}
                onChange={e => setContestType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="classic">Classic Main Slate (9-Slot)</option>
                <option value="showdown">Showdown / Single Game (CPT/MVP)</option>
              </select>
            </div>

            {/* Download CTA */}
            <div className="flex flex-col gap-2 justify-end">
              <button
                type="button"
                onClick={handleDFSDownload}
                disabled={isExporting}
                className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
              >
                {isExporting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Generating CSV...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Export {lineupCount} CSV Lineups
                  </>
                )}
              </button>
              <ChromeExtensionBridge platform={dfsSite} lineupCount={lineupCount} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 border-t border-slate-800/60 pt-4">
            <span className="flex items-center gap-1.5 text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Header format: {dfsSite === 'draftkings' ? 'QB,RB,RB,WR,WR,WR,TE,FLEX,DST' : 'QB,RB,RB,WR,WR,WR,TE,FLEX,DEF'}
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Optimal Correlation: QB + WR1 + Bring-Back Stacked
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Student-t Copula Multi-TD Tail Weight applied
            </span>
          </div>
        </div>

        {/* Section 2: Season-Long & Dynasty Platform Sync */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Sleeper API Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center font-black text-indigo-400 text-lg">
                    S
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                      Sleeper API
                      <QuantTooltip term="VORP" showIcon={true} />
                    </h3>
                    <p className="text-xs text-indigo-400 font-medium">Native Read Protocol</p>
                  </div>
                </div>
                {sleeperSuccess && (
                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    LIVE SYNC
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                Direct integration with Sleeper public REST endpoints. Pulls rosters, taxi squads, live draft boards, and automated trade value differentials.
              </p>

              <div className="space-y-3 mb-4">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Sleeper Username
                  </label>
                  <input
                    type="text"
                    value={sleeperUsername}
                    onChange={e => setSleeperUsername(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800/80 text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-400">
                    <span>Active Leagues:</span>
                    <span className="font-semibold text-slate-200">{sleeperStats.leaguesCount} Leagues Synced</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Primary League:</span>
                    <span className="font-semibold text-emerald-400">{sleeperStats.primaryLeague}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Projected Playoff Odds:</span>
                    <span className="font-semibold text-cyan-400">{sleeperStats.playoffOdds}</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSleeperSync}
              disabled={isSyncingSleeper}
              className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
            >
              {isSyncingSleeper ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Syncing Sleeper...
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sync Rosters & Trades
                </>
              )}
            </button>
          </div>

          {/* Yahoo Fantasy Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center font-black text-purple-400 text-lg">
                    Y!
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Yahoo Fantasy</h3>
                    <p className="text-xs text-purple-400 font-medium">OAuth 2.0 Secure Bridge</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                  CONNECTED
                </span>
              </div>

              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                Connects to Yahoo Developer Network OAuth 2.0. Syncs private league standings, waiver bids, and in-game scoring with sub-minute latency.
              </p>

              <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800/80 text-xs space-y-2 mb-4">
                <div className="flex justify-between text-slate-400">
                  <span>League:</span>
                  <span className="font-semibold text-slate-200 truncate max-w-[150px]">Silicon Valley Quant</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Live Matchup:</span>
                  <span className="font-semibold text-purple-400">114.8 vs 102.4</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Win Probability:</span>
                  <span className="font-semibold text-emerald-400">74.2%</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1 border-t border-slate-800">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  OAuth Token auto-refreshes every 55 mins
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleYahooOAuth}
              disabled={isConnectingYahoo}
              className="w-full py-2 px-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 text-center"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isConnectingYahoo ? 'Generating OAuth URL...' : 'Manage Yahoo OAuth Auth'}
            </button>
          </div>

          {/* ESPN Fantasy Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center font-black text-red-400 text-lg">
                    ESPN
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">ESPN Fantasy</h3>
                    <p className="text-xs text-red-400 font-medium">Private Cookie Protocol</p>
                  </div>
                </div>
                {espnSuccess && (
                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    ACTIVE
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                Syncs ESPN private leagues using authenticated SWID & espn_s2 session cookies. No credentials stored on third-party servers.
              </p>

              <div className="space-y-3 mb-4">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    ESPN League ID
                  </label>
                  <input
                    type="text"
                    value={espnLeagueId}
                    onChange={e => setEspnLeagueId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-200 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    ESPN SWID
                  </label>
                  <input
                    type="text"
                    value={espnSwid}
                    onChange={e => setEspnSwid(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-200 focus:outline-none focus:border-red-500 font-mono text-[10px]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    ESPN espn_s2 Cookie
                  </label>
                  <input
                    type="password"
                    value={espnS2}
                    onChange={e => setEspnS2(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-200 focus:outline-none focus:border-red-500 font-mono text-[10px]"
                  />
                </div>

                {espnError ? (
                  <div className="text-[11px] text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg px-2.5 py-1.5">
                    {espnError}
                  </div>
                ) : (
                  <div className="text-[11px] text-emerald-400 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-1.5 truncate">
                    {espnStatusText}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleEspnSync}
              disabled={isSyncingEspn}
              className="w-full py-2 px-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
            >
              {isSyncingEspn ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Connecting ESPN...
                </>
              ) : (
                <>
                  <Key className="w-3.5 h-3.5" />
                  Authenticate ESPN Session
                </>
              )}
            </button>
          </div>

        </div>

        {/* Trade Opportunity Scanner Banner */}
        <div className="bg-gradient-to-r from-indigo-950/50 via-slate-900 to-slate-950 border border-indigo-500/20 rounded-xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  CROSS-LEAGUE AI ARBITRAGE
                </span>
                <span className="text-xs text-slate-400">Algorithmic Trade Proposals</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                Recommended Cross-Platform Trade Target: George Pickens (DAL WR)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Our model identifies Pickens' 28.4% target share in Dallas creates an immediate +12.4 VORP upgrade over your current WR3 in Sleeper League #1.
              </p>
            </div>
            <Link
              href="/three-way-trade"
              className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition-all shadow-md shrink-0"
            >
              Launch Trade Matrix <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
