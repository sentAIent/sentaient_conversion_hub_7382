import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, AreaChart, Area
} from 'recharts';
import { 
  Activity, Clock, Globe, Compass, AlertTriangle, MessageSquare, Mail, 
  Send, RefreshCw, CheckCircle2, ChevronRight, UserCheck, ShieldAlert, Cpu,
  Layers, Sparkles, Play, ExternalLink, Trash2, Loader2, SlidersHorizontal, Copy, Check, RotateCcw, Calendar, Landmark, Plug, Download, Radio
} from 'lucide-react';
import analytics from '../../services/ComprehensiveAnalytics';
import { MAYA_AVATAR_PRESETS } from '../../services/mayaEngine';
import {
  ADMIN_INTEGRATION_CONNECTORS,
  getAdminConnector,
  getConnectorsForMode,
  loadAdminWorkspaceMode,
  saveAdminWorkspaceMode,
  loadConnectorConfigs,
  saveConnectorConfig,
  disconnectConnector,
  fetchServerIntegrationStatus,
  executeAdminIntegration,
} from '../../services/mayaAdminIntegrations';
import {
  MAYA_FEATURE_DEFINITIONS,
  SPECIALIZED_CLIENT_ROLES,
  EXTERNAL_CLIENT_DEFAULT_CONFIG,
  SENTAIENT_APP_EMBED_PRESETS,
  getSpecializedRoleTemplate,
  loadSentaientSiteConfig,
  saveSentaientSiteConfig,
  resetSentaientSiteConfig,
  buildEmbedPreviewUrl,
  generateClientEmbedSnippet,
  generateSentaientAppSnippet,
} from '../../services/mayaWidgetConfig';
import {
  getAppLauncherDefaults,
  getAppLauncherOverride,
  saveAppLauncherOverride,
  resetAppLauncherOverride,
} from '../../services/mayaLauncherConfig';
import MayaLauncherPlacementControls from '../../components/ecosystem/MayaLauncherPlacementControls';
import {
  resolveEmbedSourceLabel,
} from '../../mindwave/embedAnalytics';
import {
  recordMayaEmbedStandaloneEvent,
  resolveMayaEmbedSourceLabel,
} from '../../services/mayaEmbedAnalytics';
import {
  ECOSYSTEM_APPS,
  orchestrateMultiAppGoal,
  loadWebsiteOrchestrationHistory,
  clearWebsiteOrchestrationHistory,
} from '../../services/ecosystemBridge';

const ADMIN_PLAYBOOKS = [
  {
    id: 'site-health-digest',
    label: 'Full Website & Ops Health Digest',
    appIds: ['lightspeed', 'matrix', 'autopilot', 'legal'],
    goal: 'Audit live sentAIent website telemetry, active crash logs, edge latency SLA, and growth funnel conversion opportunities.',
  },
  {
    id: 'legal-sphinx-liquid',
    label: 'Legal + Real Estate Deal Audit',
    appIds: ['sphinx', 'legal', 'liquid'],
    goal: 'Evaluate a commercial multifamily real estate acquisition across Sphinx zoning/cap-rate models, Legal Eagle contract redlines, and Liquid GAAP/Cap-Ex.',
  },
  {
    id: 'contango-liquid-hedge',
    label: 'Quant Market + Tax-Loss Hedge',
    appIds: ['contango', 'liquid'],
    goal: 'Analyze VIX term structure & equity portfolio drawdown limits in Contango Quant and reconcile tax-loss harvesting lots in Liquid.',
  },
  {
    id: 'fantasy-kelly-bankroll',
    label: 'FantasyQuant + Kelly Bankroll',
    appIds: ['fantasy', 'contango', 'liquid'],
    goal: 'Compute weekly PPR fantasy football lineup EV in FantasyQuant, size exposure using Contango fractional-Kelly risk bands, and update Liquid ledger caps.',
  },
  {
    id: 'compliant-marketing-launch',
    label: 'Compliant Marketing Launch',
    appIds: ['autopilot', 'legal', 'maya'],
    goal: 'Build an omnichannel SEO + ad campaign in Autopilot, validate FTC/SEC disclosures in Legal Eagle, and configure Maya onboarding outreach.',
  },
];

export default function AdminAnalyticsDashboard() {
  const [data, setData] = useState(() => analytics.getAllAnalyticsData());
  const [dataSource, setDataSource] = useState('local');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'audience' | 'worlds' | 'apps' | 'errors' | 'feedback' | 'email'
  const [recipientEmail, setRecipientEmail] = useState('bleonard@sentaient.com');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());
  const [adminGoal, setAdminGoal] = useState('');
  const [selectedAdminApps, setSelectedAdminApps] = useState([]);
  const [isOrchestrating, setIsOrchestrating] = useState(false);
  const [latestOrchestration, setLatestOrchestration] = useState(() => {
    const existing = loadWebsiteOrchestrationHistory();
    return existing[0] || null;
  });
  const [orchestrationHistory, setOrchestrationHistory] = useState(() =>
    loadWebsiteOrchestrationHistory()
  );
  const [siteMayaConfig, setSiteMayaConfig] = useState(() => loadSentaientSiteConfig());
  const [selectedEcoApp, setSelectedEcoApp] = useState('sentaient');
  const [ecoAppLauncher, setEcoAppLauncher] = useState(() =>
    getAppLauncherOverride('sentaient') || loadSentaientSiteConfig().launcher || getAppLauncherDefaults('sentaient')
  );
  const [copiedEcoSnippet, setCopiedEcoSnippet] = useState(false);
  const [clientEmbedDraft, setClientEmbedDraft] = useState(() => EXTERNAL_CLIENT_DEFAULT_CONFIG);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [adminScopeMode, setAdminScopeMode] = useState(() => loadAdminWorkspaceMode());
  const [connectorCreds, setConnectorCreds] = useState(() => loadConnectorConfigs());
  const [serverIntegrationStatus, setServerIntegrationStatus] = useState({});
  const [selectedIntConnector, setSelectedIntConnector] = useState('liquid_banking');
  const [selectedIntOp, setSelectedIntOp] = useState('create_plaid_link_token');
  const [intParams, setIntParams] = useState({ to: '', title: '', body: '', startIso: '', amount: '' });
  const [intResult, setIntResult] = useState(null);
  const [intBusy, setIntBusy] = useState(false);

  useEffect(() => {
    fetchServerIntegrationStatus().then(setServerIntegrationStatus).catch(() => {});
  }, []);

  const refreshData = async () => {
    setData(analytics.getAllAnalyticsData());
    setLastRefreshed(new Date());
    const remote = await analytics.fetchRemoteAnalyticsData();
    if (remote) {
      setData(remote);
      setDataSource(remote.dataSource || 'local');
    }
  };

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 10000); // refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const handleSendDigest = async () => {
    setIsSendingEmail(true);
    setSendResult(null);
    try {
      const res = await analytics.sendDailyDigest(recipientEmail);
      setSendResult({
        success: true,
        message: res.message || `Daily analytics report generated and sent to ${recipientEmail}!`
      });
    } catch (e) {
      setSendResult({
        success: false,
        message: `Failed to dispatch email: ${e.message}`
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const formatSeconds = (secs) => {
    if (!secs) return '0s';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const { kpis, audience = {}, worlds, apps, features, errors, feedback, sessions, abExperiments = {}, favoriteVotes = {}, mindwaveEmbed = {}, sphinxEmbed = {}, mayaEmbed = {}, mayaByApp = {} } = data;

  // Transform world data for charts
  const worldChartData = Object.entries(worlds)
    .map(([name, stat]) => ({
      name,
      totalSeconds: stat.totalSeconds || 0,
      visitCount: stat.visitCount || 0,
      avgSeconds: stat.avgSeconds || 0
    }))
    .sort((a, b) => b.totalSeconds - a.totalSeconds);

  // Transform app data for charts
  const appChartData = Object.entries(apps)
    .map(([name, stat]) => ({
      name,
      totalSeconds: stat.totalSeconds || 0,
      visitCount: stat.visitCount || 0,
      avgSeconds: stat.avgSeconds || 0
    }))
    .sort((a, b) => b.totalSeconds - a.totalSeconds);

  // Transform feature usage for charts
  const featureChartData = Object.values(features)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const COLORS = ['#38bdf8', '#00f0ff', '#10b981', '#a855f7', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6'];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans p-4 md:p-8">
      {/* Top Header */}
      <div className="max-w-7xl mx-auto mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs uppercase tracking-widest font-semibold mb-1">
            <Activity className="w-4 h-4 animate-pulse" />
            <span>sentAIent Telemetry OS // Admin Analytics</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white flex flex-wrap items-center gap-3">
            <span>Executive Performance Dashboard</span>
            <span className={`text-xs font-mono font-medium px-2.5 py-0.5 rounded-full border ${
              dataSource === 'supabase'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            }`}>
              {dataSource === 'supabase' ? 'LIVE MULTI-VISITOR (SUPABASE)' : 'LOCAL BROWSER PREVIEW'}
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={refreshData}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-mono border border-slate-700/80 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refreshed: {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
          </button>

          <button
            onClick={() => setActiveTab('email')}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white rounded-lg text-xs font-bold tracking-wider uppercase shadow-lg shadow-cyan-900/30 transition-all active:scale-95"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Daily Email Digest</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Total Visitors</span>
              <UserCheck className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-black text-white">{kpis.totalSessions || 1}</div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">Unique recorded sessions</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Avg Time on Site</span>
              <Clock className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-blue-400">{formatSeconds(kpis.avgSecondsOnSite)}</div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">Across all journeys</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Top World</span>
              <Globe className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-black text-emerald-400 truncate">
              {worldChartData[0]?.name || 'MindWave'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">
              {formatSeconds(worldChartData[0]?.totalSeconds)} dwell
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Inferred Affinity</span>
              <Compass className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl font-black text-purple-400">
              {kpis.avgEngagementScore || 78}/100
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">Interaction depth score</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>User CSAT</span>
              <MessageSquare className="w-4 h-4 text-yellow-400" />
            </div>
            <div className="text-2xl font-black text-yellow-400">{kpis.csatScore} ★</div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">{kpis.totalFeedback} reviews submitted</div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              <span>Crash Alerts</span>
              <AlertTriangle className={`w-4 h-4 ${kpis.totalErrors > 0 ? 'text-red-400' : 'text-slate-500'}`} />
            </div>
            <div className={`text-2xl font-black ${kpis.totalErrors > 0 ? 'text-red-400' : 'text-slate-200'}`}>
              {kpis.totalErrors || 0}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 font-mono">Broken feature incidents</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 overflow-x-auto pb-1">
          {[
            { id: 'overview', label: 'Overview & Visuals', icon: Activity },
            { id: 'audience', label: 'Audience & Intent', icon: UserCheck },
            { id: 'worlds', label: 'World Dwell Times', icon: Globe },
            { id: 'apps', label: 'App Usage & Features', icon: Cpu },
            { id: 'mindwave_embed', label: 'MindWave Embed', icon: Radio },
            { id: 'sphinx_embed', label: 'Sphinx Embed', icon: ShieldAlert },
            { id: 'maya_embed', label: 'Maya Embed', icon: Sparkles },
            { id: 'ab_tests', label: 'A/B Experiments', icon: SlidersHorizontal },
            { id: 'errors', label: `Broken Features / Crashes (${errors.length})`, icon: ShieldAlert },
            { id: 'feedback', label: `User Feedback & Voice (${feedback.length})`, icon: MessageSquare },
            { id: 'email', label: 'Daily Analytics Email', icon: Mail },
            { id: 'digital_admin', label: 'Maya Digital Admin', icon: Sparkles }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-testid={`admin-tab-${tab.id.replace(/_/g, '-')}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold tracking-wide uppercase whitespace-nowrap transition-all border-b-2 ${
                  isActive
                    ? 'border-cyan-400 text-cyan-400 bg-slate-900/40'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 3D World Dwell Time Bar Chart */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white">World Dwell Times (Seconds)</h3>
                  <p className="text-xs text-slate-400 font-mono">Time spent per world station</p>
                </div>
                <Globe className="w-5 h-5 text-cyan-400" />
              </div>
              <div className="h-64">
                {worldChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={worldChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="name" type="category" stroke="#94a3b8" tick={{ fontSize: 11 }} width={100} />
                      <Tooltip 
                        contentStyle={{ background: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                        formatter={(val) => [`${formatSeconds(val)}`, 'Total Dwell']}
                      />
                      <Bar dataKey="totalSeconds" radius={[0, 4, 4, 0]}>
                        {worldChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                    Navigate through app worlds to record live dwell telemetry
                  </div>
                )}
              </div>
            </div>

            {/* In-App Feature Usage Leaderboard */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white">Feature Engagement Ranking</h3>
                  <p className="text-xs text-slate-400 font-mono">Most triggered in-app actions</p>
                </div>
                <Cpu className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="h-64">
                {featureChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={featureChartData} margin={{ left: 10, right: 10 }}>
                      <XAxis dataKey="feature" stroke="#64748b" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={50} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                      <Tooltip 
                        contentStyle={{ background: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                        formatter={(val) => [`${val} times`, 'Actions']}
                      />
                      <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                    Interact with app tools and controls to populate feature telemetry
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: 3D Worlds Dwell Times */}
        {activeTab === 'worlds' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-white">Complete World Dwell Telemetry</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-xs font-mono uppercase tracking-wider">
                    <th className="py-3 px-4">World Name</th>
                    <th className="py-3 px-4">Total Time Spent</th>
                    <th className="py-3 px-4">Station Visits</th>
                    <th className="py-3 px-4">Avg Dwell / Visit</th>
                    <th className="py-3 px-4">Last Visited</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {worldChartData.length > 0 ? (
                    worldChartData.map((row) => (
                      <tr key={row.name} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-semibold text-white flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                          <span>{row.name}</span>
                        </td>
                        <td className="py-3 px-4 text-cyan-400 font-mono font-bold">
                          {formatSeconds(row.totalSeconds)}
                        </td>
                        <td className="py-3 px-4 text-slate-300 font-mono">{row.visitCount} visits</td>
                        <td className="py-3 px-4 text-slate-400 font-mono">{formatSeconds(row.avgSeconds)}</td>
                        <td className="py-3 px-4 text-slate-500 text-xs">
                          {worlds[row.name]?.lastVisited ? new Date(worlds[row.name].lastVisited).toLocaleTimeString() : 'N/A'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-slate-500 font-mono text-xs">
                        No world dwell telemetry recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Apps & Features */}
        {activeTab === 'apps' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-white">Sub-App Dwell & In-App Feature Usage</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* App Dwell Time */}
              <div>
                <h4 className="text-sm font-semibold text-cyan-400 mb-2 font-mono uppercase">Time Spent in Apps</h4>
                <div className="space-y-2">
                  {appChartData.length > 0 ? (
                    appChartData.map((app) => (
                      <div key={app.name} className="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-slate-200">{app.name}</div>
                          <div className="text-xs text-slate-500 font-mono">{app.visitCount} visits • Avg {formatSeconds(app.avgSeconds)}</div>
                        </div>
                        <div className="text-base font-mono font-bold text-cyan-400">{formatSeconds(app.totalSeconds)}</div>
                      </div>
                    ))
                  ) : (
                    <div className="text-slate-500 text-xs font-mono p-4">No app dwell records yet.</div>
                  )}
                </div>
              </div>

              {/* Feature Actions */}
              <div>
                <h4 className="text-sm font-semibold text-emerald-400 mb-2 font-mono uppercase">In-App Feature Interactions</h4>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {Object.values(features).length > 0 ? (
                    Object.values(features).sort((a,b) => b.count - a.count).map((f, idx) => (
                      <div key={idx} className="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-slate-200">{f.feature}</div>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-400">{f.app}</span>
                        </div>
                        <div className="text-sm font-mono font-bold text-emerald-400">{f.count} actions</div>
                      </div>
                    ))
                  ) : (
                    <div className="text-slate-500 text-xs font-mono p-4">No feature actions recorded yet.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab: MindWave Embed Usage & Cross-Site Analytics */}
        {activeTab === 'mindwave_embed' && (() => {
          const mw = mindwaveEmbed || {};
          const byHost = Array.isArray(mw.byHostDomain) ? mw.byHostDomain : [];
          const byPreset = Array.isArray(mw.byPreset) ? mw.byPreset : [];
          const byVisual = Array.isArray(mw.byVisual) ? mw.byVisual : [];
          const bySoundscape = Array.isArray(mw.bySoundscape) ? mw.bySoundscape : [];
          const byAudioMode = Array.isArray(mw.byAudioMode) ? mw.byAudioMode : [];
          const byWindow = mw.byWindowMode || { minimized: 0, compact: 0, fullscreen: 0 };
          const recent = Array.isArray(mw.recentEvents) ? mw.recentEvents : [];
          const fsRate = mw.totalOpens > 0 ? Math.round(((mw.totalFullscreenOpens || 0) / mw.totalOpens) * 100) : 0;

          const renderRankList = (title, items, accentClass, emptyLabel) => (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <h4 className={`text-xs font-bold font-mono uppercase tracking-wider ${accentClass}`}>{title}</h4>
              {items.length > 0 ? (
                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-200 font-medium truncate">{item.label || item.id}</span>
                      <span className="font-mono text-slate-400 shrink-0">{item.count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] font-mono text-slate-500">{emptyLabel}</div>
              )}
            </div>
          );

          return (
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Radio className="w-5 h-5 text-cyan-400" />
                    MindWave Embed Usage & Cross-Site Telemetry
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Live utilization across sentAIent.com, /embed/mindwave, and every external site loading /mindwave-embed.js
                  </p>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300">
                  {mw.totalEvents || 0} tracked events
                </span>
              </div>

              {/* 5 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Impressions / Loads</div>
                  <div className="text-2xl font-black text-white mt-1">{mw.totalImpressions || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{mw.uniqueSessions || 0} sessions</div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Opens / Fullscreen</div>
                  <div className="text-2xl font-black text-cyan-400 mt-1">{mw.totalOpens || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {mw.totalFullscreenOpens || 0} fullscreen ({fsRate}%)
                  </div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Plays / Listen Time</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">{mw.totalPlays || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {formatSeconds(mw.totalListenSeconds)} total • Avg {formatSeconds(mw.avgSessionListenSeconds)}
                  </div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Active Host Domains</div>
                  <div className="text-2xl font-black text-indigo-400 mt-1">{mw.uniqueHosts || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {mw.totalMinimizes || 0} minimizes
                  </div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Growth Actions</div>
                  <div className="text-2xl font-black text-purple-400 mt-1">{mw.studioClickthroughs || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    Studio clicks • {mw.snippetCopies || 0} snippet copies
                  </div>
                </div>
              </div>

              {/* Utilization by Host Domain */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-semibold text-cyan-400 font-mono uppercase">Utilization by Host Domain</h4>
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 text-slate-400 font-mono uppercase text-[10px]">
                      <tr>
                        <th className="px-3 py-2.5">Domain</th>
                        <th className="px-3 py-2.5">Source</th>
                        <th className="px-3 py-2.5 text-right">Impressions</th>
                        <th className="px-3 py-2.5 text-right">Opens</th>
                        <th className="px-3 py-2.5 text-right">Fullscreen</th>
                        <th className="px-3 py-2.5 text-right">Plays</th>
                        <th className="px-3 py-2.5 text-right">Listen Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 bg-slate-950/40">
                      {byHost.length > 0 ? (
                        byHost.map((host) => (
                          <tr key={host.domain} className="hover:bg-slate-800/40">
                            <td className="px-3 py-2.5 font-mono font-semibold text-white">{host.domain}</td>
                            <td className="px-3 py-2.5">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-cyan-300 border border-slate-700">
                                {resolveEmbedSourceLabel(host.embedSource)}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">{host.impressions}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">{host.opens}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">{host.fullscreenOpens}</td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-400">{host.plays}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-cyan-300">{formatSeconds(host.listenSeconds)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="px-4 py-6 text-center text-slate-500 font-mono">
                            No MindWave embed host activity recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {renderRankList('Top Presets', byPreset, 'text-cyan-400', 'No preset selections yet.')}
                {renderRankList('Top Visuals', byVisual, 'text-indigo-400', 'No visual selections yet.')}
                {renderRankList('Top Soundscapes', bySoundscape, 'text-emerald-400', 'No soundscapes toggled yet.')}
                {renderRankList('Audio Modes', byAudioMode, 'text-purple-400', 'No audio mode data yet.')}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                  <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-amber-400">Window States</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Minimized (Logo)</span>
                      <span className="font-mono text-slate-200">{byWindow.minimized || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Compact Window</span>
                      <span className="font-mono text-slate-200">{byWindow.compact || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Fullscreen</span>
                      <span className="font-mono text-slate-200">{byWindow.fullscreen || 0}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity Feed */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-semibold text-slate-300 font-mono uppercase">Recent MindWave Embed Events</h4>
                <div className="max-h-72 overflow-y-auto border border-slate-800 rounded-xl divide-y divide-slate-800/70 bg-slate-950/40">
                  {recent.length > 0 ? (
                    recent.map((ev, idx) => (
                      <div key={`${ev.timestamp || idx}-${ev.eventName}`} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px] font-bold">
                            {ev.eventName}
                          </span>
                          <span className="font-mono text-slate-300 truncate">{ev.hostDomain}</span>
                          {ev.presetId && <span className="text-slate-500 font-mono text-[10px]">{ev.presetId}</span>}
                          {ev.visualId && <span className="text-slate-500 font-mono text-[10px]">• {ev.visualId}</span>}
                          {ev.toMode && <span className="text-amber-300 font-mono text-[10px]">→ {ev.toMode}</span>}
                          {ev.listenSeconds > 0 && (
                            <span className="text-emerald-300 font-mono text-[10px]">+{formatSeconds(ev.listenSeconds)}</span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">
                          {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center text-xs font-mono text-slate-500">
                      Interact with MindWave on sentaient.com or any embed host to stream events here.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Tab: Sphinx Embed Usage & Cross-Site Analytics */}
        {activeTab === 'sphinx_embed' && (() => {
          const spx = sphinxEmbed || {};
          const byHost = Array.isArray(spx.byHostDomain) ? spx.byHostDomain : [];
          const byTab = Array.isArray(spx.byTab) ? spx.byTab : [];
          const byWindow = spx.byWindowMode || { minimized: 0, compact: 0, fullscreen: 0 };
          const recent = Array.isArray(spx.recentEvents) ? spx.recentEvents : [];
          const sphinxBots = mayaByApp?.sphinx?.byBot || mayaByApp?.sphinx_embed?.byBot || {};
          const botRows = Object.values(sphinxBots);

          return (
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-cyan-400" />
                    Sphinx Embed Usage &amp; Chatbot Telemetry
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Live utilization across sentAIent.com, /sphinx/embed/, /embed/sphinx, and external sites loading /sphinx-embed.js
                  </p>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300">
                  {spx.totalEvents || 0} tracked events
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Impressions / Loads</div>
                  <div className="text-2xl font-black text-white mt-1">{spx.totalImpressions || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{spx.uniqueSessions || 0} sessions</div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Opens / Fullscreen</div>
                  <div className="text-2xl font-black text-cyan-400 mt-1">{spx.totalOpens || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{spx.totalFullscreenOpens || 0} fullscreen</div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Location / Profile Saves</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">{spx.profileSaves || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{spx.locationUpdates || 0} location updates</div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Dwell / Full App</div>
                  <div className="text-2xl font-black text-indigo-400 mt-1">{formatSeconds(spx.totalDwellSeconds)}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{spx.fullAppClickthroughs || 0} full launches</div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Active Host Domains</div>
                  <div className="text-2xl font-black text-amber-400 mt-1">{spx.uniqueHosts || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{spx.totalMinimizes || 0} minimizes</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/40">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-950/80 text-slate-400 font-mono uppercase text-[10px]">
                      <tr>
                        <th className="px-3 py-2.5">Host Domain</th>
                        <th className="px-3 py-2.5">Source</th>
                        <th className="px-3 py-2.5 text-right">Impr.</th>
                        <th className="px-3 py-2.5 text-right">Opens</th>
                        <th className="px-3 py-2.5 text-right">Locations</th>
                        <th className="px-3 py-2.5 text-right">Saves</th>
                        <th className="px-3 py-2.5 text-right">Dwell</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {byHost.length > 0 ? byHost.map((host) => (
                        <tr key={host.domain}>
                          <td className="px-3 py-2 font-mono text-white">{host.domain}</td>
                          <td className="px-3 py-2 text-slate-400">{host.embedSource}</td>
                          <td className="px-3 py-2 text-right font-mono">{host.impressions}</td>
                          <td className="px-3 py-2 text-right font-mono text-cyan-300">{host.opens}</td>
                          <td className="px-3 py-2 text-right font-mono">{host.locationUpdates}</td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-400">{host.profileSaves}</td>
                          <td className="px-3 py-2 text-right font-mono text-indigo-300">{formatSeconds(host.dwellSeconds)}</td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={7} className="px-4 py-6 text-center text-slate-500 font-mono">
                            No Sphinx embed host activity recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3">
                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
                    <h4 className="text-xs font-bold font-mono uppercase text-cyan-400">Top Tabs</h4>
                    {byTab.length > 0 ? byTab.map((t) => (
                      <div key={t.id} className="flex justify-between text-xs">
                        <span className="text-slate-200 capitalize">{t.label || t.id}</span>
                        <span className="font-mono text-slate-400">{t.count}</span>
                      </div>
                    )) : <div className="text-[11px] font-mono text-slate-500">No tab switches yet.</div>}
                  </div>
                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
                    <h4 className="text-xs font-bold font-mono uppercase text-amber-400">Window States</h4>
                    <div className="flex justify-between text-xs"><span className="text-slate-300">Minimized</span><span className="font-mono">{byWindow.minimized || 0}</span></div>
                    <div className="flex justify-between text-xs"><span className="text-slate-300">Compact</span><span className="font-mono">{byWindow.compact || 0}</span></div>
                    <div className="flex justify-between text-xs"><span className="text-slate-300">Fullscreen</span><span className="font-mono">{byWindow.fullscreen || 0}</span></div>
                  </div>
                </div>
              </div>

              {botRows.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-300 font-mono uppercase">Embedded Chatbot Breakdown</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {botRows.map((b) => (
                      <div key={b.botId} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
                        <div className="font-mono font-bold text-cyan-300 truncate">{b.botId}</div>
                        <div className="flex justify-between text-slate-300"><span>Queries</span><span className="font-mono">{b.queries || 0}</span></div>
                        <div className="flex justify-between text-slate-300"><span>Turns</span><span className="font-mono">{b.completedTurns || 0}</span></div>
                        <div className="flex justify-between text-slate-300"><span>Avg Latency</span><span className="font-mono">{b.avgLatencyMs || 0} ms</span></div>
                        <div className="flex justify-between text-slate-300"><span>Actions / Errors</span><span className="font-mono">{b.actionsExecuted || 0} / {b.errors || 0}</span></div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <h4 className="text-sm font-semibold text-slate-300 font-mono uppercase">Recent Sphinx Embed Events</h4>
                <div className="max-h-72 overflow-y-auto border border-slate-800 rounded-xl divide-y divide-slate-800/70 bg-slate-950/40">
                  {recent.length > 0 ? recent.map((ev, idx) => (
                    <div key={`${ev.timestamp || idx}-${ev.eventName}`} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px] font-bold">
                          {ev.eventName}
                        </span>
                        <span className="font-mono text-slate-300 truncate">{ev.hostDomain}</span>
                        {ev.activeTab && <span className="text-slate-500 font-mono text-[10px]">{ev.activeTab}</span>}
                        {ev.locationLabel && <span className="text-emerald-300 font-mono text-[10px]">• {ev.locationLabel}</span>}
                        {ev.toMode && <span className="text-amber-300 font-mono text-[10px]">→ {ev.toMode}</span>}
                        {ev.dwellSeconds > 0 && <span className="text-indigo-300 font-mono text-[10px]">+{formatSeconds(ev.dwellSeconds)}</span>}
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                      </span>
                    </div>
                  )) : (
                    <div className="px-4 py-6 text-center text-xs font-mono text-slate-500">
                      Interact with Sphinx on sentaient.com or any embed host to stream events here.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Tab: Maya Embed Usage & Cross-Site Chatbot Telemetry */}
        {activeTab === 'maya_embed' && (() => {
          const me = mayaEmbed || {};
          const byHost = Array.isArray(me.byHostDomain) ? me.byHostDomain : [];
          const byApp = Array.isArray(me.byApp) ? me.byApp : [];
          const bySource = Array.isArray(me.byEmbedSource) ? me.byEmbedSource : [];
          const byAvatar = Array.isArray(me.byAvatar) ? me.byAvatar : [];
          const byWorkflow = Array.isArray(me.byWorkflowMode) ? me.byWorkflowMode : [];
          const byLanguage = Array.isArray(me.byLanguage) ? me.byLanguage : [];
          const byFeature = Array.isArray(me.byFeature) ? me.byFeature : [];
          const byPos = Array.isArray(me.byLauncherPosition) ? me.byLauncherPosition : [];
          const byState = Array.isArray(me.byLauncherState) ? me.byLauncherState : [];
          const recent = Array.isArray(me.recentEvents) ? me.recentEvents : [];

          const firstPartyEvents = bySource
            .filter((s) => s.source === 'sentaient_site' || s.source === 'first_party_embed' || s.source === 'standalone_studio')
            .reduce((acc, s) => acc + (s.events || 0), 0);
          const externalEvents = bySource
            .filter((s) => s.source === 'external_embed')
            .reduce((acc, s) => acc + (s.events || 0), 0);

          const renderMayaRankList = (title, items, labelKey, accentClass, emptyLabel) => (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <h4 className={`text-xs font-bold font-mono uppercase tracking-wider ${accentClass}`}>{title}</h4>
              {items.length > 0 ? (
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {items.slice(0, 12).map((item, idx) => (
                    <div key={`${item[labelKey] || idx}`} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-200 font-medium truncate">{item[labelKey] || 'unknown'}</span>
                      <span className="font-mono text-slate-400 shrink-0">{item.count ?? item.events ?? 0}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] font-mono text-slate-500">{emptyLabel}</div>
              )}
            </div>
          );

          return (
            <div data-testid="maya-embed-analytics-panel" className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    Maya Embed Usage &amp; Cross-Site Chatbot Telemetry
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Live analytics across sentAIent.com, all 14 ecosystem apps, /embed/maya, Maya Studio, and external /maya-concierge.js hosts
                  </p>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-purple-500/15 border border-purple-500/35 text-purple-200">
                  {me.totalEvents || 0} tracked events
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Impressions / Loads</div>
                  <div data-testid="maya-kpi-impressions" className="text-2xl font-black text-white mt-1">{me.totalImpressions || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{me.uniqueSessions || 0} sessions</div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Opens / Lotus Min</div>
                  <div data-testid="maya-kpi-opens" className="text-2xl font-black text-purple-400 mt-1">{me.totalOpens || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {me.openRatePct || 0}% open • {me.totalMinimizes || 0} min / {me.totalExpands || 0} exp
                  </div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Turns / Active Chat</div>
                  <div data-testid="maya-kpi-turns" className="text-2xl font-black text-cyan-400 mt-1">{me.totalTurns || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    Avg {me.avgLatencyMs || 0}ms • {formatSeconds(me.totalActiveSeconds)} active
                  </div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Active Host Domains</div>
                  <div data-testid="maya-kpi-hosts" className="text-2xl font-black text-indigo-400 mt-1">{me.uniqueHosts || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {firstPartyEvents} 1st-party • {externalEvents} external
                  </div>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Conversions &amp; Growth</div>
                  <div data-testid="maya-kpi-leads" className="text-2xl font-black text-emerald-400 mt-1">{me.totalLeads || 0}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {me.totalDemoClicks || 0} demos • {me.studioClickthroughs || 0} studio • {me.snippetCopies || 0} copies
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-sm font-semibold text-purple-300 font-mono uppercase">Utilization by Host Domain &amp; App</h4>
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 text-slate-400 font-mono uppercase text-[10px]">
                      <tr>
                        <th className="px-3 py-2.5">Domain</th>
                        <th className="px-3 py-2.5">App</th>
                        <th className="px-3 py-2.5">Source</th>
                        <th className="px-3 py-2.5 text-right">Impr.</th>
                        <th className="px-3 py-2.5 text-right">Opens</th>
                        <th className="px-3 py-2.5 text-right">Min.</th>
                        <th className="px-3 py-2.5 text-right">Turns</th>
                        <th className="px-3 py-2.5 text-right">Voice</th>
                        <th className="px-3 py-2.5 text-right">Leads</th>
                        <th className="px-3 py-2.5 text-right">Active Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 bg-slate-950/40">
                      {byHost.length > 0 ? (
                        byHost.map((host) => (
                          <tr key={`${host.domain}::${host.appId}`} className="hover:bg-slate-800/40">
                            <td className="px-3 py-2.5 font-mono font-semibold text-white">{host.domain}</td>
                            <td className="px-3 py-2.5 font-mono text-cyan-300">{host.appId}</td>
                            <td className="px-3 py-2.5">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-purple-200 border border-slate-700">
                                {resolveMayaEmbedSourceLabel(host.embedSource)}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">{host.impressions}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">{host.opens}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-amber-300">{host.minimizes}</td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-cyan-400">{host.turns}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-indigo-300">{host.voiceTurns}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-emerald-400">{host.leads}</td>
                            <td className="px-3 py-2.5 text-right font-mono text-purple-300">{formatSeconds(host.activeSeconds)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={10} className="px-4 py-6 text-center text-slate-500 font-mono">
                            No Maya embed host activity recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {renderMayaRankList('Top Apps', byApp, 'appId', 'text-cyan-400', 'No app usage yet.')}
                {renderMayaRankList('Top Avatars', byAvatar, 'avatarId', 'text-purple-400', 'No avatar selections yet.')}
                {renderMayaRankList('Top Events / Features', byFeature, 'feature', 'text-indigo-400', 'No events yet.')}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                  <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-emerald-400">Workflows &amp; Languages</h4>
                  <div className="space-y-1.5 text-xs">
                    {byWorkflow.slice(0, 4).map((w) => (
                      <div key={w.workflowMode} className="flex justify-between gap-2">
                        <span className="text-slate-200 truncate">{w.workflowMode}</span>
                        <span className="font-mono text-slate-400">{w.count}</span>
                      </div>
                    ))}
                    {byLanguage.length > 0 && (
                      <div className="pt-1.5 mt-1.5 border-t border-slate-800 space-y-1">
                        {byLanguage.slice(0, 4).map((l) => (
                          <div key={l.language} className="flex justify-between gap-2 text-[11px]">
                            <span className="text-cyan-300 font-mono truncate">{l.language}</span>
                            <span className="font-mono text-slate-400">{l.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {byWorkflow.length === 0 && byLanguage.length === 0 && (
                      <div className="text-[11px] font-mono text-slate-500">No workflow or language data yet.</div>
                    )}
                  </div>
                </div>
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                  <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-amber-400">Launcher States &amp; Placement</h4>
                  <div className="space-y-1.5 text-xs">
                    {byState.map((s) => (
                      <div key={s.state} className="flex justify-between gap-2">
                        <span className="text-slate-200 capitalize">{s.state}</span>
                        <span className="font-mono text-amber-300">{s.count}</span>
                      </div>
                    ))}
                    {byPos.length > 0 && (
                      <div className="pt-1.5 mt-1.5 border-t border-slate-800 space-y-1">
                        {byPos.slice(0, 5).map((p) => (
                          <div key={p.position} className="flex justify-between gap-2 text-[11px]">
                            <span className="text-slate-300 font-mono truncate">{p.position}</span>
                            <span className="font-mono text-slate-400">{p.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {byState.length === 0 && byPos.length === 0 && (
                      <div className="text-[11px] font-mono text-slate-500">No launcher telemetry yet.</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-sm font-semibold text-slate-300 font-mono uppercase">Recent Maya Embed Events</h4>
                <div className="max-h-72 overflow-y-auto border border-slate-800 rounded-xl divide-y divide-slate-800/70 bg-slate-950/40">
                  {recent.length > 0 ? (
                    recent.map((ev, idx) => (
                      <div key={`${ev.timestamp || idx}-${ev.eventName}`} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-200 font-mono text-[10px] font-bold">
                            {ev.eventName}
                          </span>
                          <span className="font-mono text-slate-200 truncate">{ev.hostDomain}</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px]">
                            {ev.appId}
                          </span>
                          <span className="text-slate-500 font-mono text-[10px]">
                            {resolveMayaEmbedSourceLabel(ev.embedSource)}
                          </span>
                          {ev.avatarId && <span className="text-purple-300 font-mono text-[10px]">• {ev.avatarId}</span>}
                          {ev.launcherState && <span className="text-amber-300 font-mono text-[10px]">[{ev.launcherState}]</span>}
                          {ev.latencyMs > 0 && <span className="text-cyan-300 font-mono text-[10px]">{ev.latencyMs}ms</span>}
                          {ev.activeSecondsDelta > 0 && (
                            <span className="text-emerald-300 font-mono text-[10px]">+{formatSeconds(ev.activeSecondsDelta)}</span>
                          )}
                          {ev.detail && <span className="text-slate-400 font-mono text-[10px]">({ev.detail})</span>}
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">
                          {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center text-xs font-mono text-slate-500">
                      Interact with Ask Maya on sentaient.com or any embed host to stream events here.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Tab 4: Broken Features & Errors */}
        {activeTab === 'errors' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-red-400" />
                  <span>Broken Features & Crash Incident Log</span>
                </h3>
                <p className="text-xs text-slate-400 font-mono">Immediate alerts when user interactions fail or crash</p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/30">
                {errors.length} incidents logged
              </span>
            </div>

            <div className="space-y-3">
              {errors.length > 0 ? (
                errors.map((err) => (
                  <div key={err.id} className="p-4 bg-slate-950/80 border border-red-900/50 rounded-xl space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${err.isWarning ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40' : 'bg-red-500/20 text-red-400 border border-red-500/40'}`}>
                          {err.type}
                        </span>
                        <span className="text-xs font-semibold text-slate-300">[{err.world || err.app || 'Global'}]</span>
                      </div>
                      <span className="text-xs font-mono text-slate-500">{new Date(err.timestamp).toLocaleString()}</span>
                    </div>

                    <div className="font-mono text-xs text-red-300 bg-red-950/30 p-2.5 rounded border border-red-900/40 break-all">
                      {err.message}
                    </div>

                    {err.stack && (
                      <details className="text-xs font-mono text-slate-400">
                        <summary className="cursor-pointer hover:text-white">View Full Stack Trace</summary>
                        <pre className="mt-2 p-2.5 bg-black/80 rounded text-[11px] overflow-x-auto text-slate-400">{err.stack}</pre>
                      </details>
                    )}

                    {err.breadcrumbs && err.breadcrumbs.length > 0 && (
                      <div className="text-[11px] text-slate-400 pt-1">
                        <span className="text-slate-500 font-semibold font-mono">Last User Actions Before Error: </span>
                        {err.breadcrumbs.map((b, i) => `${b.action}${b.data?.target ? ` (${b.data.target})` : ''}`).join(' → ')}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400 border border-dashed border-slate-800 rounded-xl">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <p className="font-semibold text-white">System 100% Operational</p>
                  <p className="text-xs text-slate-500 mt-1">Zero crash incidents or broken feature errors recorded.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: User Feedback & Suggestions */}
        {activeTab === 'feedback' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-yellow-400" />
                  <span>User Feedback & Improvement Suggestions</span>
                </h3>
                <p className="text-xs text-slate-400 font-mono">Direct responses submitted via the interactive feedback widget</p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">
                {feedback.length} submissions
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedback.length > 0 ? (
                feedback.map((fb, idx) => {
                  const safeRating = Math.max(
                    0,
                    Math.min(
                      5,
                      Math.round(
                        Number(fb.rating ?? (fb.nps_score != null ? (Number(fb.nps_score) / 10) * 4 + 1 : 5)) || 0
                      )
                    )
                  );
                  const displayApp = fb.app || fb.appName || 'Global';
                  const likedText = fb.liked || [
                    fb.experience ? `Experience: ${fb.experience}` : '',
                    fb.best_feature ? `Best feature: ${fb.best_feature}` : ''
                  ].filter(Boolean).join(' • ');
                  const suggestionText = fb.suggestions || fb.improvements || '';
                  return (
                  <div key={fb.id || `${fb.timestamp || 'fb'}-${idx}`} className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-yellow-400 font-bold">
                        <span>{'★'.repeat(safeRating)}{'☆'.repeat(5 - safeRating)}</span>
                        <span className="text-xs text-slate-400 font-normal ml-1">({displayApp})</span>
                        {fb.nps_score != null && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                            NPS {fb.nps_score}/10
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 font-mono">{fb.timestamp ? new Date(fb.timestamp).toLocaleDateString() : '—'}</span>
                    </div>

                    {likedText && (
                      <div className="text-xs text-slate-300">
                        <strong className="text-cyan-400">Liked:</strong> {likedText}
                      </div>
                    )}

                    {fb.favorite_visuals && (
                      <div className="text-xs text-slate-300">
                        <strong className="text-purple-400">Favorite Visuals:</strong> {fb.favorite_visuals}
                      </div>
                    )}

                    {suggestionText && (
                      <div className="text-xs text-slate-300 bg-slate-900 p-2.5 rounded border border-slate-800">
                        <strong className="text-emerald-400">Suggestion for Improvement:</strong>
                        <p className="mt-1 text-slate-200">{suggestionText}</p>
                      </div>
                    )}

                    {fb.userEmail && (
                      <div className="text-[11px] text-slate-500 font-mono">
                        User: <a href={`mailto:${fb.userEmail}`} className="text-cyan-400 hover:underline">{fb.userEmail}</a>
                      </div>
                    )}
                  </div>
                  );
                })
              ) : (
                <div className="col-span-2 p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No explicit feedback submitted yet. Users will be invited to share their thoughts via the floating widget.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 6: Daily Analytics Email */}
        {activeTab === 'email' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Mail className="w-5 h-5 text-cyan-400" />
                  <span>Daily Analytics Email Dispatcher</span>
                </h3>
                <p className="text-xs text-slate-400 font-mono">Automatic 24-hour summary rollup delivered to your inbox</p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  className="px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-cyan-400 w-64"
                  placeholder="recipient@example.com"
                />
                <button
                  onClick={handleSendDigest}
                  disabled={isSendingEmail}
                  className="flex items-center gap-2 px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-black font-bold text-xs uppercase tracking-wider rounded-lg shadow-lg shadow-cyan-500/25 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSendingEmail ? 'Sending...' : 'Send Digest Now'}</span>
                </button>
              </div>
            </div>

            {sendResult && (
              <div className={`p-4 rounded-lg text-xs font-mono flex items-center gap-2 ${sendResult.success ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300' : 'bg-red-950/60 border border-red-500/40 text-red-300'}`}>
                <CheckCircle2 className="w-4 h-4" />
                <span>{sendResult.message}</span>
              </div>
            )}

            {/* Live HTML Email Preview Frame */}
            <div>
              <div className="text-xs font-mono text-slate-400 mb-2 font-semibold uppercase flex items-center justify-between">
                <span>Live Email Preview (Recipient: {recipientEmail})</span>
                <span className="text-cyan-400 text-[11px]">Matches Netlify Scheduled Email Format</span>
              </div>
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                <iframe
                  title="Daily Email Preview"
                  srcDoc={analytics.generateDailyEmailHtml(recipientEmail)}
                  className="w-full h-[600px] border-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Audience, Firmographics, Technographics & Intent Tab */}
        {activeTab === 'audience' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-mono uppercase text-slate-400">Avg Buyer Intent Score</div>
                <div className="text-2xl font-black text-emerald-400 mt-1">{kpis.avgIntentScore ?? 20}/100</div>
                <div className="text-[11px] text-slate-500 mt-1">Scroll depth, worlds visited & high-intent actions</div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-mono uppercase text-slate-400">Hot / Sales-Ready Sessions</div>
                <div className="text-2xl font-black text-amber-400 mt-1">{kpis.highIntentSessions ?? 0}</div>
                <div className="text-[11px] text-slate-500 mt-1">Intent score 70+ across sessions</div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-mono uppercase text-slate-400">Corporate Email Accounts</div>
                <div className="text-2xl font-black text-cyan-400 mt-1">{kpis.corporateAccounts ?? 0}</div>
                <div className="text-[11px] text-slate-500 mt-1">Non-free domain firmographic captures</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { title: 'Acquisition Channels (Demographics / GEO)', items: audience.byChannel || [] },
                { title: 'Timezones & Regions', items: audience.byTimezone || [] },
                { title: 'Inferred Buyer Personas', items: audience.byPersona || [] },
                { title: 'Intent Tiers (Cold / Warm / Hot)', items: audience.byIntentTier || [] },
                { title: 'Firmographics — Industries & Stacks', items: [...(audience.byIndustry || []), ...(audience.byStack || [])] },
                { title: 'Technographics — OS & Browsers', items: [...(audience.byOS || []), ...(audience.byBrowser || [])] },
              ].map((panel) => (
                <div key={panel.title} className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">{panel.title}</h3>
                  {panel.items.length === 0 ? (
                    <div className="text-xs text-slate-500 font-mono">Waiting for session signals...</div>
                  ) : (
                    <div className="space-y-2">
                      {panel.items.map((item, idx) => (
                        <div key={`${item.name}-${idx}`} className="flex items-center justify-between text-xs bg-slate-950/60 px-3 py-2 rounded-lg border border-slate-800/80">
                          <span className="text-slate-200 truncate">{item.name}</span>
                          <span className="font-mono font-bold text-cyan-400 ml-2">{item.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 flex flex-wrap gap-6 text-xs font-mono text-slate-300">
              <span>WebGL2 Capable Sessions: <strong className="text-emerald-400">{audience.webgl2Count ?? 0}</strong></span>
              <span>WebGPU Capable Sessions: <strong className="text-sky-400">{audience.webgpuCount ?? 0}</strong></span>
            </div>
          </div>
        )}

        {/* Maya Digital Admin Multi-App Orchestrator Tab */}
        {activeTab === 'digital_admin' && (() => {
          const activeApps = ECOSYSTEM_APPS.filter((a) => a.id !== 'sentaient');
          const liveContextSummary = `Sessions: ${kpis.totalSessions ?? 0}, Total Events: ${kpis.totalEvents ?? 0}, Crashes/Errors: ${errors.length}, User Feedback Items: ${feedback.length}, Avg Intent: ${kpis.avgIntentScore ?? 20}/100`;

          const executeAdminGoal = async (goalText, overrideApps) => {
            const cleanGoal = String(goalText || '').trim();
            if (!cleanGoal) return;
            setIsOrchestrating(true);
            try {
              const explicit =
                overrideApps && overrideApps.length > 0
                  ? overrideApps
                  : selectedAdminApps.length > 0
                  ? selectedAdminApps
                  : undefined;
              const result = await orchestrateMultiAppGoal({
                goal: cleanGoal,
                appIds: explicit,
                userTier: 'Admin',
                isAdmin: true,
                context: liveContextSummary,
              });
              setLatestOrchestration(result);
              setOrchestrationHistory(loadWebsiteOrchestrationHistory());
            } finally {
              setIsOrchestrating(false);
            }
          };

          const toggleAppSelection = (id) => {
            setSelectedAdminApps((prev) =>
              prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
            );
          };

          return (
            <div className="space-y-6">
              {/* Top Portal Links & Live Telemetry Context */}
              <div className="bg-slate-900/85 border border-cyan-500/30 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-base font-bold text-white">
                    <Layers className="w-5 h-5 text-cyan-400" />
                    <span>Maya Digital Admin &amp; Institutional 14-App Orchestrator</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Dispatch cohesive multi-app goals directly from the sentAIent website admin portal. Live Telemetry Injected:{' '}
                    <span className="font-mono text-cyan-300">{liveContextSummary}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href="/maya/admin"
                    className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    Open Maya Studio Admin <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="/maya/index.html"
                    className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    Launch Maya <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Directive Composer + One-Click Playbooks */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" /> Multi-App Digital Admin Directive
                    </h3>
                    {selectedAdminApps.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedAdminApps([])}
                        className="text-xs text-slate-400 hover:text-cyan-300 underline cursor-pointer"
                      >
                        Clear App Pins ({selectedAdminApps.length})
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    value={adminGoal}
                    onChange={(e) => setAdminGoal(e.target.value)}
                    placeholder="Enter an executive or operational directive (e.g. Audit advertiser compliance in Legal Eagle, generate launch hooks in Autopilot, and track budget attribution in Liquid)..."
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none p-3 text-sm text-white placeholder:text-slate-500"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-400 font-mono">
                      {selectedAdminApps.length > 0
                        ? `Pinned pipeline: ${selectedAdminApps.join(' -> ')}`
                        : 'Auto-routing enabled across all 14 connected sentAIent apps'}
                    </span>
                    <button
                      type="button"
                      disabled={isOrchestrating || !adminGoal.trim()}
                      onClick={() => executeAdminGoal(adminGoal)}
                      className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                    >
                      {isOrchestrating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Executing Across Apps...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current" /> Execute Digital Admin Plan
                        </>
                      )}
                    </button>
                  </div>

                  {/* Playbooks */}
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <div className="text-[11px] font-mono uppercase text-slate-400">
                      One-Click Compound Playbooks
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ADMIN_PLAYBOOKS.map((pb) => (
                        <button
                          key={pb.id}
                          type="button"
                          disabled={isOrchestrating}
                          onClick={() => {
                            setAdminGoal(pb.goal);
                            setSelectedAdminApps(pb.appIds);
                            executeAdminGoal(pb.goal, pb.appIds);
                          }}
                          className="text-left p-2.5 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-cyan-400/50 transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-cyan-300">{pb.label}</div>
                          <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                            {pb.appIds.join(' -> ')}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Execution Output */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                      Execution Result
                    </h3>
                    {latestOrchestration && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                        {latestOrchestration.source}
                      </span>
                    )}
                  </div>
                  {latestOrchestration ? (
                    <div className="space-y-3 flex-1 overflow-y-auto max-h-96 pr-1">
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {latestOrchestration.cohesiveBriefing}
                      </p>
                      <div className="space-y-2">
                        {(latestOrchestration.steps || []).map((step) => (
                          <div
                            key={`${step.stepNumber}-${step.appId}`}
                            className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-emerald-300">
                                {step.stepNumber}. {step.appName}
                              </span>
                              <a
                                href={step.appUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-cyan-400 hover:underline inline-flex items-center gap-0.5"
                              >
                                Open <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                            <div className="text-[11px] font-semibold text-slate-200">{step.action}</div>
                            <div className="text-[11px] text-slate-400">{step.summary}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-xs text-slate-500 font-mono text-center py-8">
                      Select a playbook or enter a goal directive to orchestrate connected apps.
                    </div>
                  )}
                </div>
              </div>

              {/* 14-App Interactive Selector Grid */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="text-xs font-mono uppercase text-slate-400 font-bold">
                  14 Connected sentAIent Apps (Click Card to Pin / Use Open Icon to Launch App)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  {activeApps.map((app) => {
                    const isPinned = selectedAdminApps.includes(app.id);
                    return (
                      <div
                        key={app.id}
                        onClick={() => toggleAppSelection(app.id)}
                        className={`p-2.5 rounded-lg border transition cursor-pointer flex flex-col justify-between gap-1 ${
                          isPinned
                            ? 'bg-cyan-500/15 border-cyan-400 text-white'
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold truncate">{app.name}</span>
                          <a
                            href={app.appUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-slate-400 hover:text-cyan-300"
                            title={`Open ${app.name}`}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <span className="text-[10px] text-slate-500 truncate">{app.category}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Website & External Client Maya Feature Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Card 1: sentAIent Website Live Feature Controls */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
                        sentAIent Website Maya Features (Live)
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Controls which capabilities appear in Maya on sentAIent. Translation is ON and Language Learning is OFF by default.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSiteMayaConfig(resetSentaientSiteConfig());
                        setEcoAppLauncher(resetAppLauncherOverride(selectedEcoApp));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Defaults
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Translation: {siteMayaConfig.features.translation ? 'ON' : 'OFF'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        siteMayaConfig.features.languageLearning
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      Language Learning: {siteMayaConfig.features.languageLearning ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-72 overflow-y-auto pr-1">
                    {MAYA_FEATURE_DEFINITIONS.map((def) => {
                      const enabled = Boolean(siteMayaConfig.features[def.key]);
                      return (
                        <label
                          key={def.key}
                          title={def.description}
                          className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition select-none ${
                            enabled
                              ? 'bg-cyan-500/10 border-cyan-400/40 text-white'
                              : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={() =>
                              setSiteMayaConfig(
                                saveSentaientSiteConfig({
                                  features: {
                                    ...siteMayaConfig.features,
                                    [def.key]: !enabled,
                                  },
                                })
                              )
                            }
                            className="mt-0.5 accent-cyan-400 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[11px] truncate">{def.label}</div>
                            <div className="text-[10px] text-slate-400 line-clamp-1">{def.description}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Live 14-App Ecosystem Ask Maya Button Placement & Lotus Minimize */}
                  <div className="pt-3 border-t border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <select
                        data-testid="admin-eco-app-select"
                        value={selectedEcoApp}
                        onChange={(e) => {
                          const nextApp = e.target.value;
                          setSelectedEcoApp(nextApp);
                          setEcoAppLauncher(
                            getAppLauncherOverride(nextApp) ||
                              (nextApp === 'sentaient' ? siteMayaConfig.launcher : getAppLauncherDefaults(nextApp))
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-500/40 text-cyan-100 text-[11px] font-semibold"
                      >
                        {Object.values(SENTAIENT_APP_EMBED_PRESETS).map((p) => (
                          <option key={p.appId} value={p.appId}>
                            {p.siteName} ({p.appId})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText?.(
                            generateSentaientAppSnippet(selectedEcoApp, undefined, ecoAppLauncher)
                          );
                          recordMayaEmbedStandaloneEvent('maya_snippet_copied', {
                            appId: selectedEcoApp,
                            embedSource: 'sentaient_site',
                            launcherPosition: ecoAppLauncher?.position || 'bottom-right',
                            launcherState: ecoAppLauncher?.defaultState || 'expanded',
                            detail: 'admin_14app_snippet',
                          });
                          setCopiedEcoSnippet(true);
                          setTimeout(() => setCopiedEcoSnippet(false), 1800);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedEcoSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedEcoSnippet ? 'Copied' : 'Copy App Snippet'}
                      </button>
                    </div>
                    <MayaLauncherPlacementControls
                      value={ecoAppLauncher}
                      accent="cyan"
                      onChange={(nextLauncher) => {
                        setEcoAppLauncher(nextLauncher);
                        saveAppLauncherOverride(selectedEcoApp, nextLauncher);
                        if (selectedEcoApp === 'sentaient') {
                          setSiteMayaConfig(
                            saveSentaientSiteConfig({
                              position: nextLauncher.position,
                              launcher: nextLauncher,
                            })
                          );
                        }
                      }}
                      onReset={() => {
                        const fresh = resetAppLauncherOverride(selectedEcoApp);
                        setEcoAppLauncher(fresh);
                        if (selectedEcoApp === 'sentaient') {
                          setSiteMayaConfig(
                            saveSentaientSiteConfig({
                              position: fresh.position,
                              launcher: fresh,
                            })
                          );
                        }
                      }}
                    />
                    <pre className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-cyan-200/80 overflow-x-auto max-h-20 whitespace-pre-wrap">
                      {generateSentaientAppSnippet(selectedEcoApp, undefined, ecoAppLauncher)}
                    </pre>
                  </div>
                </div>

                {/* Card 2: External Client Website Embed Generator */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Globe className="w-4 h-4 text-emerald-400" />
                        Client Website Maya Embed Builder
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        All avatars receive pose &amp; engine updates automatically while keeping each website&apos;s specialized role and feature set.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={buildEmbedPreviewUrl(clientEmbedDraft)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        Preview <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText?.(generateClientEmbedSnippet(clientEmbedDraft));
                          recordMayaEmbedStandaloneEvent('maya_snippet_copied', {
                            appId: 'external',
                            embedSource: 'sentaient_site',
                            siteName: clientEmbedDraft.siteName || 'Client Website',
                            launcherPosition: clientEmbedDraft.launcher?.position || 'bottom-right',
                            launcherState: clientEmbedDraft.launcher?.defaultState || 'expanded',
                            detail: 'admin_client_snippet',
                          });
                          setCopiedEmbed(true);
                          setTimeout(() => setCopiedEmbed(false), 1800);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedEmbed ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedEmbed ? 'Copied' : 'Copy Embed'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <input
                      type="text"
                      value={clientEmbedDraft.siteName}
                      onChange={(e) => setClientEmbedDraft((prev) => ({ ...prev, siteName: e.target.value }))}
                      placeholder="Client Website Name"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                    <select
                      value={clientEmbedDraft.specializedRole}
                      onChange={(e) => {
                        const tpl = getSpecializedRoleTemplate(e.target.value);
                        setClientEmbedDraft((prev) => ({
                          ...prev,
                          specializedRole: tpl.id,
                          roleTitle: tpl.roleTitle,
                          roleInstructions: tpl.instructions,
                          avatarUrl: tpl.defaultAvatarUrl,
                          welcomeGreeting: tpl.defaultGreeting,
                          features: {
                            ...prev.features,
                            languageLearning: tpl.enableLanguageLearning,
                          },
                        }));
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    >
                      {SPECIALIZED_CLIENT_ROLES.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={clientEmbedDraft.avatarUrl}
                      onChange={(e) => setClientEmbedDraft((prev) => ({ ...prev, avatarUrl: e.target.value }))}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    >
                      {MAYA_AVATAR_PRESETS.map((av) => (
                        <option key={av.id} value={av.id}>
                          {av.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={clientEmbedDraft.brandPrimaryColor}
                        onChange={(e) =>
                          setClientEmbedDraft((prev) => ({ ...prev, brandPrimaryColor: e.target.value }))
                        }
                        className="w-8 h-8 rounded bg-transparent border-0 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={clientEmbedDraft.calendlyUrl}
                        onChange={(e) => setClientEmbedDraft((prev) => ({ ...prev, calendlyUrl: e.target.value }))}
                        placeholder="Optional Calendly URL"
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={clientEmbedDraft.roleInstructions}
                    onChange={(e) => setClientEmbedDraft((prev) => ({ ...prev, roleInstructions: e.target.value }))}
                    placeholder="Specialized instructions for this client website..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />

                  <input
                    type="text"
                    value={Array.isArray(clientEmbedDraft.allowedOrigins) ? clientEmbedDraft.allowedOrigins.join(', ') : ''}
                    onChange={(e) =>
                      setClientEmbedDraft((prev) => ({
                        ...prev,
                        allowedOrigins: e.target.value
                          .split(/[\s,]+/)
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                    placeholder="Domain Lock Allowed Origins (e.g. https://client.com, https://*.client.com — empty = any)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/30 text-emerald-100 placeholder-slate-500 text-xs font-mono"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-28 overflow-y-auto pr-1">
                    {MAYA_FEATURE_DEFINITIONS.map((def) => {
                      const enabled = Boolean(clientEmbedDraft.features[def.key]);
                      return (
                        <label
                          key={def.key}
                          className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[10px] cursor-pointer select-none ${
                            enabled
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={() =>
                              setClientEmbedDraft((prev) => ({
                                ...prev,
                                features: {
                                  ...prev.features,
                                  [def.key]: !enabled,
                                },
                              }))
                            }
                            className="accent-emerald-400 cursor-pointer shrink-0"
                          />
                          <span className="truncate">{def.label}</span>
                        </label>
                      );
                    })}
                  </div>

                  <MayaLauncherPlacementControls
                    value={clientEmbedDraft.launcher}
                    accent="emerald"
                    onChange={(nextLauncher) =>
                      setClientEmbedDraft((prev) => ({
                        ...prev,
                        position: nextLauncher.position,
                        launcher: nextLauncher,
                      }))
                    }
                    onReset={() =>
                      setClientEmbedDraft((prev) => ({
                        ...prev,
                        position: EXTERNAL_CLIENT_DEFAULT_CONFIG.position,
                        launcher: { ...EXTERNAL_CLIENT_DEFAULT_CONFIG.launcher },
                      }))
                    }
                  />

                  <pre className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-300 overflow-x-auto max-h-24 whitespace-pre-wrap">
                    {generateClientEmbedSnippet(clientEmbedDraft)}
                  </pre>
                </div>
              </div>

              {/* Connected Calendar, Email, Liquid Banking & Software Admin Hub */}
              {(() => {
                const scopedConnectors = getConnectorsForMode(adminScopeMode);
                const activeSpec = getAdminConnector(selectedIntConnector) || scopedConnectors[0];
                const runWebsiteIntegration = async (approved = false) => {
                  setIntBusy(true);
                  try {
                    const res = await executeAdminIntegration({
                      connectorId: selectedIntConnector,
                      operation: selectedIntOp,
                      workspaceMode: adminScopeMode,
                      approved,
                      params: {
                        to: intParams.to || undefined,
                        title: intParams.title || undefined,
                        subject: intParams.title || undefined,
                        body: intParams.body || undefined,
                        startIso: intParams.startIso || undefined,
                        amount: intParams.amount || undefined,
                      },
                    });
                    setIntResult(res);
                  } finally {
                    setIntBusy(false);
                  }
                };
                return (
                  <div className="bg-slate-900/80 border border-emerald-500/30 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Plug className="w-4 h-4 text-emerald-400" />
                          Connected Calendar, Email, Liquid Banking &amp; Software Hub
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Connect Google/Outlook/Apple calendars, Gmail/Outlook/Resend email, Plaid bank &amp; treasury accounts via Liquid, Slack, CRM, Notion, Linear, and Webhooks.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {['personal', 'business'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setAdminScopeMode(saveAdminWorkspaceMode(m))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border cursor-pointer ${
                              adminScopeMode === m
                                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                                : 'bg-slate-950 text-slate-300 border-slate-700'
                            }`}
                          >
                            {m} Admin
                          </button>
                        ))}
                        <a
                          href="/liquid/banking"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Landmark className="w-3 h-3" /> Liquid Banking <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {scopedConnectors.map((conn) => {
                        const saved = connectorCreds[conn.id] || {};
                        const hasByok = Boolean(saved.accessToken || saved.apiKey || saved.webhookUrl || saved.plaidAccessToken || saved.accountLabel);
                        const srvLive =
                          (conn.id === 'google_calendar' && serverIntegrationStatus.google_calendar) ||
                          (conn.id === 'gmail' && serverIntegrationStatus.gmail) ||
                          ((conn.id === 'microsoft_calendar' || conn.id === 'outlook_mail') && serverIntegrationStatus.microsoft_graph) ||
                          (conn.id === 'transactional_email' && (serverIntegrationStatus.resend || serverIntegrationStatus.sendgrid)) ||
                          (conn.id === 'liquid_banking' && serverIntegrationStatus.plaid) ||
                          (conn.id === 'stripe_billing' && serverIntegrationStatus.stripe) ||
                          Boolean(serverIntegrationStatus[conn.id]);
                        return (
                          <div key={conn.id} className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-white">{conn.name}</span>
                              <span
                                className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                                  srvLive || hasByok
                                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                    : 'bg-slate-800 border-slate-700 text-slate-400'
                                }`}
                              >
                                {srvLive ? 'SERVER LIVE' : hasByok ? 'BYOK SAVED' : 'READY'}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 line-clamp-2">{conn.description}</p>
                            {conn.credentialFields.slice(0, 2).map((f) => (
                              <input
                                key={f.key}
                                type={f.secret ? 'password' : 'text'}
                                value={String(saved[f.key] || '')}
                                onChange={(e) => setConnectorCreds(saveConnectorConfig(conn.id, { [f.key]: e.target.value }))}
                                placeholder={f.placeholder}
                                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-white"
                              />
                            ))}
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedIntConnector(conn.id);
                                  if (conn.operations[0]) setSelectedIntOp(conn.operations[0].id);
                                }}
                                className="text-[10px] text-cyan-300 hover:underline font-semibold cursor-pointer"
                              >
                                Select in Console
                              </button>
                              {hasByok && (
                                <button
                                  type="button"
                                  onClick={() => setConnectorCreds(disconnectConnector(conn.id))}
                                  className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {activeSpec && (
                      <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                          <select
                            value={selectedIntConnector}
                            onChange={(e) => {
                              setSelectedIntConnector(e.target.value);
                              const nextSpec = getAdminConnector(e.target.value);
                              if (nextSpec?.operations[0]) setSelectedIntOp(nextSpec.operations[0].id);
                            }}
                            className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                          >
                            {scopedConnectors.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                          <select
                            value={selectedIntOp}
                            onChange={(e) => setSelectedIntOp(e.target.value)}
                            className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                          >
                            {activeSpec.operations.map((op) => (
                              <option key={op.id} value={op.id}>{op.label} ({op.riskLevel})</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={intParams.to}
                            onChange={(e) => setIntParams((p) => ({ ...p, to: e.target.value }))}
                            placeholder="Recipient / Account Email"
                            className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                          />
                          <input
                            type="text"
                            value={intParams.title}
                            onChange={(e) => setIntParams((p) => ({ ...p, title: e.target.value }))}
                            placeholder="Title / Subject / Amount"
                            className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={intParams.body}
                            onChange={(e) => setIntParams((p) => ({ ...p, body: e.target.value }))}
                            placeholder="Briefing message, meeting agenda, or transaction memo..."
                            className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                          />
                          <button
                            type="button"
                            disabled={intBusy}
                            onClick={() => runWebsiteIntegration(false)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                          >
                            {intBusy ? 'Running...' : 'Execute / Preview'}
                          </button>
                        </div>
                        {intResult && (
                          <div className="p-2.5 rounded bg-slate-900 border border-slate-700 space-y-2">
                            <div className="text-[11px] text-slate-200">{intResult.summary}</div>
                            <div className="flex flex-wrap gap-1.5">
                              {intResult.status === 'approval_required' && (
                                <button
                                  type="button"
                                  onClick={() => runWebsiteIntegration(true)}
                                  className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[11px] cursor-pointer"
                                >
                                  Approve &amp; Execute Now
                                </button>
                              )}
                              {intResult.artifacts?.icsContent && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const blob = new Blob([intResult.artifacts.icsContent], { type: 'text/calendar;charset=utf-8' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = 'maya-invite.ics';
                                    a.click();
                                    URL.revokeObjectURL(url);
                                  }}
                                  className="px-2.5 py-1 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-3 h-3" /> Download .ICS
                                </button>
                              )}
                              {intResult.artifacts?.liquidUrl && (
                                <a
                                  href={intResult.artifacts.liquidUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 text-[11px] inline-flex items-center gap-1"
                                >
                                  Open in Liquid <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Persistent Website Audit Log */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    Digital Admin Orchestration Audit Log ({orchestrationHistory.length})
                  </h3>
                  {orchestrationHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearWebsiteOrchestrationHistory();
                        setOrchestrationHistory([]);
                        setLatestOrchestration(null);
                      }}
                      className="text-xs text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Clear Log
                    </button>
                  )}
                </div>
                {orchestrationHistory.length === 0 ? (
                  <div className="text-xs text-slate-500 font-mono">
                    No website orchestrations recorded yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {orchestrationHistory.slice(0, 12).map((item) => (
                      <button
                        key={item.orchestrationId}
                        type="button"
                        onClick={() => setLatestOrchestration(item)}
                        className="text-left p-3 rounded-lg bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 text-xs space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white truncate">{item.goal}</span>
                          <span className="text-[10px] font-mono text-cyan-400 shrink-0">
                            {(item.appsUsed || []).join(' -> ')}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {item.cohesiveBriefing}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Tab: Multivariate A/B Experiments */}
        {activeTab === 'ab_tests' && (() => {
          const leaders = abExperiments.leaders || {};
          const byTint = Array.isArray(abExperiments.byTint) ? abExperiments.byTint : [];
          const byRing = Array.isArray(abExperiments.byRingRotation) ? abExperiments.byRingRotation : [];
          const byBgMode = Array.isArray(abExperiments.byBackgroundMode) ? abExperiments.byBackgroundMode : [];
          const byBgFlow = Array.isArray(abExperiments.byBackgroundFlow) ? abExperiments.byBackgroundFlow : [];
          const byTourPause = Array.isArray(abExperiments.byAutoTourPause) ? abExperiments.byAutoTourPause : [];
          const topCombos = Array.isArray(abExperiments.topCombinations) ? abExperiments.topCombinations : [];

          const confidenceBadge = (conf) => {
            if (conf === 'High') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
            if (conf === 'Medium') return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
            return 'bg-slate-700/40 text-slate-400 border-slate-600/50';
          };

          const renderFactorTable = (title, subtitle, rows, emptyLabel, isTour = false) => (
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{title}</h3>
                  <p className="text-[11px] text-slate-400">{subtitle}</p>
                </div>
                <span className="text-[10px] font-mono text-slate-500 uppercase">
                  {rows.length} active {rows.length === 1 ? 'arm' : 'arms'}
                </span>
              </div>
              {rows.length === 0 ? (
                <div className="text-xs font-mono text-slate-500 py-4">{emptyLabel}</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                        <th className="py-2 pr-3">Variant</th>
                        <th className="py-2 px-2">Sessions</th>
                        <th className="py-2 px-2">Avg Dwell</th>
                        <th className="py-2 px-2">Engage</th>
                        <th className="py-2 px-2">Keep %</th>
                        <th className="py-2 px-2">CSAT</th>
                        {isTour && (
                          <>
                            <th className="py-2 px-2">Starts</th>
                            <th className="py-2 px-2">Complete %</th>
                            <th className="py-2 px-2">Avg Worlds</th>
                            <th className="py-2 px-2">Skips</th>
                            <th className="py-2 px-2">Pauses</th>
                            <th className="py-2 px-2">Adj. Sec</th>
                          </>
                        )}
                        <th className="py-2 pl-2 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {rows.map((row) => (
                        <tr key={row.key} className={row.isLeader ? 'bg-cyan-500/5' : ''}>
                          <td className="py-2 pr-3 font-medium text-white whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span>{row.label}</span>
                              {row.isLeader && (
                                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                                  Leader
                                </span>
                              )}
                              <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded border ${confidenceBadge(row.confidence)}`}>
                                {row.confidence}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 px-2 font-mono text-slate-300">{row.sessions}</td>
                          <td className="py-2 px-2 font-mono text-blue-300">{formatSeconds(row.avgSecondsOnSite)}</td>
                          <td className="py-2 px-2 font-mono text-purple-300">{row.avgEngagementScore}</td>
                          <td className="py-2 px-2 font-mono text-emerald-300">{row.keepRatePct}%</td>
                          <td className="py-2 px-2 font-mono text-yellow-300">
                            {row.avgCsat != null ? `${row.avgCsat}★` : '—'}
                          </td>
                          {isTour && (
                            <>
                              <td className="py-2 px-2 font-mono text-slate-300">{row.tourStarts || 0}</td>
                              <td className="py-2 px-2 font-mono text-emerald-300">{row.completionRatePct || 0}%</td>
                              <td className="py-2 px-2 font-mono text-cyan-300">{row.avgWorldsViewed || 0}</td>
                              <td className="py-2 px-2 font-mono text-amber-300">{row.manualSkips || 0}</td>
                              <td className="py-2 px-2 font-mono text-slate-300">{row.pauses || 0}</td>
                              <td className="py-2 px-2 font-mono text-slate-200">
                                {row.avgAdjustedSeconds != null ? `${row.avgAdjustedSeconds}s` : '—'}
                              </td>
                            </>
                          )}
                          <td className="py-2 pl-2 text-right font-mono font-bold text-cyan-300">
                            {row.compositeScore}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );

          const renderVoteList = (label, mapObj, accentClass) => {
            const entries = Object.entries(mapObj || {}).sort((a, b) => b[1] - a[1]);
            return (
              <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 space-y-2">
                <div className={`text-xs font-bold uppercase tracking-wider ${accentClass}`}>{label}</div>
                {entries.length === 0 ? (
                  <div className="text-[11px] font-mono text-slate-500">No votes recorded yet</div>
                ) : (
                  <div className="space-y-1">
                    {entries.slice(0, 8).map(([name, count]) => (
                      <div key={name} className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 truncate pr-2">{name}</span>
                        <span className="font-mono text-cyan-300 font-semibold">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          };

          return (
            <div className="space-y-6">
              {/* Overview Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Experiment Sessions</div>
                  <div className="text-2xl font-black text-white mt-1">{abExperiments.totalExperimentSessions || 0}</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">v1 orthogonal split</div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Combo Space</div>
                  <div className="text-2xl font-black text-cyan-400 mt-1">330</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">10 Tint × 3 Ring × 11 BG</div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Leading Tint</div>
                  <div className="text-base font-bold text-cyan-300 mt-1.5 truncate">
                    {leaders.tint?.label || 'Collecting...'}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    {leaders.tint ? `Score ${leaders.tint.compositeScore} • ${leaders.tint.keepRatePct}% kept` : 'No data yet'}
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Leading Ring</div>
                  <div className="text-base font-bold text-emerald-300 mt-1.5 truncate">
                    {leaders.ringRotation?.label || 'Collecting...'}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    {leaders.ringRotation ? `Score ${leaders.ringRotation.compositeScore} • ${leaders.ringRotation.keepRatePct}% kept` : 'No data yet'}
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Leading Background</div>
                  <div className="text-base font-bold text-purple-300 mt-1.5 truncate">
                    {leaders.backgroundVariant?.label || leaders.backgroundMode?.label || 'Collecting...'}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    {leaders.backgroundMode ? `Mode: ${leaders.backgroundMode.label}` : 'No data yet'}
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Leading Tour Pause</div>
                  <div className="text-base font-bold text-amber-300 mt-1.5 truncate">
                    {leaders.autoTourPause?.label || '4s·6s·8s·12s·16s'}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    {leaders.autoTourPause ? `${leaders.autoTourPause.completionRatePct || 0}% complete` : 'No data yet'}
                  </div>
                </div>
              </div>

              {/* Per-Factor Tables */}
              {renderFactorTable(
                'Tint Color Performance',
                'Off vs Rainbow Cycle (varied start hue) vs all 8 preset swatches',
                byTint,
                'Waiting for visitor sessions assigned to tint variants...'
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {renderFactorTable(
                  'Ring Rotation Performance',
                  'Paused (fixed) vs Clockwise vs Counterclockwise',
                  byRing,
                  'Waiting for visitor sessions assigned to ring rotation variants...'
                )}

                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">Background Mode & Auto-Cycle Flow</h3>
                      <p className="text-[11px] text-slate-400">Static vs Auto-Cycle summary across all 6 WebGL backgrounds</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {byBgFlow.map((flow) => (
                      <div
                        key={flow.key}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono ${
                          flow.isLeader
                            ? 'bg-purple-500/15 border-purple-400/50 text-purple-200'
                            : 'bg-slate-950/70 border-slate-700 text-slate-300'
                        }`}
                      >
                        <span className="font-bold">{flow.label}</span>
                        <span>{flow.sessions} sess</span>
                        <span className="text-emerald-300">{flow.keepRatePct}% kept</span>
                        <span className="text-cyan-300">Score {flow.compositeScore}</span>
                      </div>
                    ))}
                  </div>
                  {byBgMode.length === 0 ? (
                    <div className="text-xs font-mono text-slate-500 py-3">Waiting for background variant sessions...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                            <th className="py-2 pr-3">Background</th>
                            <th className="py-2 px-2">Sessions</th>
                            <th className="py-2 px-2">Avg Dwell</th>
                            <th className="py-2 px-2">Engage</th>
                            <th className="py-2 px-2">Keep %</th>
                            <th className="py-2 pl-2 text-right">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {byBgMode.map((row) => (
                            <tr key={row.key} className={row.isLeader ? 'bg-purple-500/5' : ''}>
                              <td className="py-2 pr-3 font-medium text-white whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5">
                                  <span>{row.label}</span>
                                  {row.isLeader && (
                                    <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-purple-500/20 text-purple-300 border border-purple-500/40">
                                      Leader
                                    </span>
                                  )}
                                </span>
                              </td>
                              <td className="py-2 px-2 font-mono text-slate-300">{row.sessions}</td>
                              <td className="py-2 px-2 font-mono text-blue-300">{formatSeconds(row.avgSecondsOnSite)}</td>
                              <td className="py-2 px-2 font-mono text-purple-300">{row.avgEngagementScore}</td>
                              <td className="py-2 px-2 font-mono text-emerald-300">{row.keepRatePct}%</td>
                              <td className="py-2 pl-2 text-right font-mono font-bold text-cyan-300">{row.compositeScore}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {renderFactorTable(
                'Auto-Tour Pause Length Performance',
                'A/B test across 4s, 6s, 8s, 12s, and 16s dwell durations between worlds',
                byTourPause,
                'Waiting for auto-tour runs across pause-length variants...',
                true
              )}

              {/* Top Full Combinations */}
              {renderFactorTable(
                'Top Full Combinations (Tint × Ring × Background)',
                'Highest-scoring exact starting combinations (top 20)',
                topCombos.slice(0, 15),
                'Waiting for multi-factor combination data...'
              )}

              {/* Explicit User Quick Votes */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Explicit User Quick Votes (Feedback Modal)</h3>
                  <p className="text-[11px] text-slate-400">Compare stated visitor favorites against behavioral A/B leaders</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {renderVoteList('Favorite Tint Color', favoriteVotes.tintColor, 'text-cyan-400')}
                  {renderVoteList('Favorite Background', favoriteVotes.background, 'text-violet-400')}
                  {renderVoteList('Favorite Ecosystem App', favoriteVotes.app, 'text-emerald-400')}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
