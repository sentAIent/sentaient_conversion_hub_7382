import React, { useState, useEffect, useMemo } from 'react';
import MayaSportsNetworkDrawer from '../components/ecosystem/MayaSportsNetworkDrawer';

export default function SportsAnalytics() {
  const [data, setData] = useState([]);
  const [dataSource, setDataSource] = useState('loading');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('projections'); // 'projections' | 'wiretap' | 'sync'
  const [selectedPos, setSelectedPos] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [modelEngine, setModelEngine] = useState('pytorch'); // 'pytorch' | 'xgboost' | 'monte-carlo'
  const [trendingAdds, setTrendingAdds] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [sleeperUsername, setSleeperUsername] = useState('');
  const [sleeperLeagues, setSleeperLeagues] = useState([]);
  const [sleeperSyncError, setSleeperSyncError] = useState('');
  const [sleeperSyncing, setSleeperSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState({
    sleeper: 'READY TO CONNECT',
    espn: 'OPEN PORTAL',
    yahoo: 'OPEN PORTAL',
    cbs: 'OPEN PORTAL',
  });

  useEffect(() => {
    const fetchProjections = async () => {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (supabaseUrl && supabaseAnonKey && !/dummy\.supabase\.co/i.test(supabaseUrl)) {
        try {
          const res = await fetch(`${supabaseUrl}/rest/v1/nfl_projections?select=*&order=ppg.desc&limit=50`, {
            headers: {
              apikey: supabaseAnonKey,
              Authorization: `Bearer ${supabaseAnonKey}`,
            },
          });
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json) && json.length > 0) {
              setData(json);
              setDataSource('supabase');
              setIsLoading(false);
              return;
            }
          }
        } catch (err) {
          console.warn('[FantasyQuant] Supabase projections lookup skipped:', err?.message);
        }
      }

      // Live public read-only Sleeper NFL trending feed (real live NFL waiver velocity)
      try {
        setTrendingLoading(true);
        const trendRes = await fetch('https://api.sleeper.app/v1/players/nfl/trending/add?lookback_hours=24&limit=25');
        if (trendRes.ok) {
          const trendJson = await trendRes.json();
          if (Array.isArray(trendJson) && trendJson.length > 0) {
            setTrendingAdds(
              trendJson.map((item, idx) => ({
                id: item.player_id,
                player: `Sleeper ID #${item.player_id}`,
                team: 'NFL',
                position: 'WAIVER',
                ppg: Number(item.count || 0),
                ceiling: null,
                floor: null,
                rank: idx + 1,
                adds24h: Number(item.count || 0),
              }))
            );
            setDataSource('sleeper_trending');
            setIsLoading(false);
            setTrendingLoading(false);
            return;
          }
        }
      } catch (err) {
        setError(err?.message || 'Unable to load live projections feed.');
      } finally {
        setTrendingLoading(false);
      }

      setDataSource('unconfigured');
      setIsLoading(false);
    };

    fetchProjections();
  }, []);

  const handleSleeperSync = async (e) => {
    e.preventDefault();
    const handle = sleeperUsername.trim();
    if (!handle) {
      setSleeperSyncError('Enter your Sleeper username to load your live NFL leagues.');
      return;
    }
    setSleeperSyncError('');
    setSleeperSyncing(true);
    try {
      const userRes = await fetch(`https://api.sleeper.app/v1/user/${encodeURIComponent(handle)}`);
      if (!userRes.ok) throw new Error('Sleeper user not found.');
      const user = await userRes.json();
      if (!user?.user_id) throw new Error('Sleeper user not found.');
      const year = new Date().getFullYear();
      let leaguesRes = await fetch(`https://api.sleeper.app/v1/user/${user.user_id}/leagues/nfl/${year}`);
      let leagues = leaguesRes.ok ? await leaguesRes.json() : [];
      if (!Array.isArray(leagues) || leagues.length === 0) {
        leaguesRes = await fetch(`https://api.sleeper.app/v1/user/${user.user_id}/leagues/nfl/${year - 1}`);
        leagues = leaguesRes.ok ? await leaguesRes.json() : [];
      }
      setSleeperLeagues(Array.isArray(leagues) ? leagues : []);
      setSyncStatus((prev) => ({
        ...prev,
        sleeper: `CONNECTED (${Array.isArray(leagues) ? leagues.length : 0} LEAGUES)`,
      }));
    } catch (err) {
      setSleeperSyncError(err?.message || 'Unable to connect to Sleeper API.');
    } finally {
      setSleeperSyncing(false);
    }
  };

  const activeRows = data.length > 0 ? data : trendingAdds;

  const filteredData = useMemo(() => {
    return activeRows.filter((item) => {
      const matchPos = selectedPos === 'ALL' || item.position === selectedPos;
      const matchSearch =
        item.player?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.team?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchPos && matchSearch;
    });
  }, [activeRows, selectedPos, searchQuery]);

  return (
    <div className="min-h-screen bg-[#07090e] text-white p-6 md:p-12 font-sans selection:bg-emerald-500/30">
      {/* Top Navigation & Status Bar */}
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-white/10 pb-6 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {dataSource === 'supabase'
                  ? 'LIVE SUPABASE PROJECTIONS'
                  : dataSource === 'sleeper_trending'
                  ? 'LIVE SLEEPER MARKET FEED'
                  : 'FEED STANDBY'}
              </span>
              <span className="text-xs text-slate-400 font-mono">FantasyQuant Engine</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight uppercase">
              Fantasy Quant Engine
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Multi-platform synchronization, live Sleeper league ingestion, and quantitative waiver velocity.
            </p>
          </div>

          {/* Module Switcher Tabs */}
          <div className="flex bg-slate-900/80 p-1 rounded-xl border border-white/10 text-xs font-mono">
            <button
              onClick={() => setActiveTab('projections')}
              className={`px-4 py-2 rounded-lg font-bold transition-all ${
                activeTab === 'projections' ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              PROJECTIONS
            </button>
            <button
              onClick={() => setActiveTab('wiretap')}
              className={`px-4 py-2 rounded-lg font-bold transition-all ${
                activeTab === 'wiretap' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              LIVE WAIVER VELOCITY
            </button>
            <button
              onClick={() => setActiveTab('sync')}
              className={`px-4 py-2 rounded-lg font-bold transition-all ${
                activeTab === 'sync' ? 'bg-fuchsia-600 text-white shadow-lg shadow-fuchsia-600/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              LEAGUE SYNC
            </button>
            <button
              onClick={() => setActiveTab('network')}
              data-testid="sports-analytics-network-tab"
              className={`px-4 py-2 rounded-lg font-bold transition-all ${
                activeTab === 'network' ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              MAYA SPORTS NETWORK
            </button>
          </div>
        </header>

        {/* Live Feed Status */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-900/40 border border-white/5 font-mono text-xs">
          <div>
            <div className="text-slate-500 uppercase tracking-widest text-[10px]">Active ML Model</div>
            <div className="text-emerald-400 font-bold mt-0.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              {modelEngine.toUpperCase()}
            </div>
          </div>
          <div>
            <div className="text-slate-500 uppercase tracking-widest text-[10px]">Data Source</div>
            <div className="text-white font-bold mt-0.5">{dataSource.replace(/_/g, ' ').toUpperCase()}</div>
          </div>
          <div>
            <div className="text-slate-500 uppercase tracking-widest text-[10px]">Records Loaded</div>
            <div className="text-amber-400 font-bold mt-0.5">{activeRows.length}</div>
          </div>
          <div>
            <div className="text-slate-500 uppercase tracking-widest text-[10px]">Sleeper API</div>
            <div className="text-indigo-400 font-bold mt-0.5">{syncStatus.sleeper}</div>
          </div>
        </div>

        {error && (
          <div className="bg-red-900/20 border border-red-500/50 text-red-400 p-4 rounded-xl font-mono text-sm">
            [ERROR]: {error}
          </div>
        )}

        {/* TAB 1: PROJECTIONS PIPELINE */}
        {activeTab === 'projections' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* Search & Positional Filters */}
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex bg-slate-900/80 p-1 rounded-xl border border-white/10 text-xs font-mono">
                  {['ALL', 'QB', 'RB', 'WR', 'TE'].map(pos => (
                    <button
                      key={pos}
                      onClick={() => setSelectedPos(pos)}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                        selectedPos === pos ? 'bg-white/20 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter player or team..."
                  className="bg-black/50 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 w-full sm:w-64"
                />
              </div>

              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-24 space-y-4">
                  <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                  <div className="font-mono text-emerald-400 text-xs tracking-widest animate-pulse">
                    LOADING LIVE QUANT DATA...
                  </div>
                </div>
              ) : filteredData.length === 0 ? (
                <div className="bg-[#0b0e14] border border-white/10 rounded-2xl p-8 text-center text-sm text-slate-400">
                  No player records matched your filter or `nfl_projections` table is not populated yet. Connect your Sleeper username in the <strong>League Sync</strong> tab to inspect live leagues.
                </div>
              ) : (
                <div className="bg-[#0b0e14] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-white/5 text-slate-400 text-xs uppercase tracking-wider font-mono">
                        <th className="p-4 border-b border-white/10">Rank</th>
                        <th className="p-4 border-b border-white/10">Player</th>
                        <th className="p-4 border-b border-white/10">Pos</th>
                        <th className="p-4 border-b border-white/10 text-center">Floor - Ceiling</th>
                        <th className="p-4 border-b border-white/10 text-right">
                          {dataSource === 'sleeper_trending' ? '24h Adds' : 'Proj. PPG'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredData.map((player, idx) => (
                        <tr key={player.id || idx} className="hover:bg-white/[0.02] transition-colors group">
                          <td className="p-4 font-mono text-slate-500 group-hover:text-emerald-400 transition-colors">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="p-4">
                            <div className="font-bold text-white group-hover:text-emerald-400 transition-colors">
                              {player.player}
                            </div>
                            <div className="text-xs text-slate-500 font-mono mt-0.5">{player.team}</div>
                          </td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 bg-white/10 rounded text-xs font-mono font-bold">
                              {player.position}
                            </span>
                          </td>
                          <td className="p-4 text-center font-mono text-xs text-slate-400">
                            {player.floor ? `${player.floor} - ${player.ceiling}` : '—'}
                          </td>
                          <td className="p-4 text-right font-mono text-emerald-400 font-bold text-base">
                            {dataSource === 'sleeper_trending'
                              ? `+${Number(player.adds24h || player.ppg).toLocaleString()}`
                              : Number(player.ppg).toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Side Analytics & Engine Config Panel */}
            <div className="space-y-6">
              <div className="bg-[#0b0e14] border border-white/10 rounded-2xl p-6 shadow-2xl space-y-6">
                <h3 className="text-sm font-mono uppercase tracking-widest text-slate-400 font-bold border-l-4 border-emerald-500 pl-3">
                  ML Inference Config
                </h3>

                <div>
                  <div className="text-slate-500 text-xs font-mono uppercase mb-2">Model Architecture</div>
                  <div className="grid grid-cols-3 gap-2">
                    {['pytorch', 'xgboost', 'monte-carlo'].map(eng => (
                      <button
                        key={eng}
                        onClick={() => setModelEngine(eng)}
                        className={`py-2 px-2 text-[10px] font-mono font-bold rounded-lg border uppercase transition-all ${
                          modelEngine === eng
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                            : 'bg-black/40 text-slate-400 border-white/5 hover:text-white'
                        }`}
                      >
                        {eng}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <a
                    href="https://fantasyquant.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="block text-center w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold font-mono text-xs tracking-wider uppercase py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
                  >
                    Open Full FantasyQuant App →
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE WAIVER VELOCITY */}
        {activeTab === 'wiretap' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight">24-Hour Live Sleeper Waiver Velocity</h2>
              <p className="text-xs text-slate-400 font-mono mt-1">
                Real-time add counts pulled directly from Sleeper&apos;s public NFL trending API.
              </p>
            </div>

            {trendingLoading ? (
              <div className="text-sm text-slate-400 font-mono">Fetching live Sleeper trending feed...</div>
            ) : trendingAdds.length === 0 ? (
              <div className="bg-[#0b0e14] border border-white/10 rounded-2xl p-6 text-sm text-slate-400">
                Live Sleeper trending adds are available when browsing with direct network access to `api.sleeper.app`.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trendingAdds.slice(0, 12).map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#0b0e14] border border-white/10 hover:border-indigo-500/40 rounded-2xl p-5 transition-all space-y-2 shadow-xl"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-slate-400">#{item.rank} Trending</span>
                      <span className="text-xs font-mono font-bold text-emerald-400">+{item.adds24h.toLocaleString()} adds</span>
                    </div>
                    <div className="font-bold text-white text-base">{item.player}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LEAGUE SYNC PORTAL */}
        {activeTab === 'sync' && (
          <div className="bg-[#0b0e14] border border-white/10 rounded-2xl p-8 space-y-6 shadow-2xl max-w-4xl mx-auto">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Live Sleeper League Sync &amp; Portal Links</h2>
              <p className="text-sm text-slate-400 mt-1">
                Connect your real Sleeper handle below to inspect your active leagues, or launch FantasyQuant for full multi-platform sync.
              </p>
            </div>

            <form onSubmit={handleSleeperSync} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={sleeperUsername}
                onChange={(e) => setSleeperUsername(e.target.value)}
                placeholder="Enter Sleeper username..."
                className="flex-1 bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={sleeperSyncing}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-mono text-xs font-bold rounded-xl cursor-pointer"
              >
                {sleeperSyncing ? 'FETCHING LEAGUES...' : 'LOAD SLEEPER LEAGUES'}
              </button>
            </form>

            {sleeperSyncError && (
              <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/35 rounded-xl p-3">
                {sleeperSyncError}
              </div>
            )}

            {sleeperLeagues.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sleeperLeagues.map((lg) => (
                  <div key={lg.league_id} className="p-4 rounded-xl bg-black/40 border border-emerald-500/30">
                    <div className="font-bold text-white text-sm">{lg.name}</div>
                    <div className="text-xs font-mono text-emerald-400 mt-1">
                      Season {lg.season} · {lg.total_rosters} teams · {lg.status}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { name: 'Sleeper', status: syncStatus.sleeper, btnClass: 'bg-emerald-600 hover:bg-emerald-500' },
                { name: 'ESPN Fantasy', status: syncStatus.espn, btnClass: 'bg-[#CC0000] hover:bg-[#AA0000]' },
                { name: 'Yahoo Sports', status: syncStatus.yahoo, btnClass: 'bg-[#7B00DB] hover:bg-[#5A00A0]' },
                { name: 'CBS Sports', status: syncStatus.cbs, btnClass: 'bg-[#002B49] hover:bg-[#001D33] border border-blue-500/30' },
              ].map((plat) => (
                <div key={plat.name} className="bg-black/40 border border-white/10 rounded-xl p-5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white text-base">{plat.name}</div>
                    <div className="text-xs font-mono text-slate-400">Status: {plat.status}</div>
                  </div>
                  <a
                    href="https://fantasyquant.com/"
                    target="_blank"
                    rel="noreferrer"
                    className={`px-4 py-2 ${plat.btnClass} text-white font-mono text-xs font-bold rounded-lg transition-colors`}
                  >
                    Open App
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: LIVE SCHEDULED MAYA SPORTS BROADCAST NETWORK */}
        {activeTab === 'network' && (
          <MayaSportsNetworkDrawer inline isOpen />
        )}
      </div>
    </div>
  );
}
