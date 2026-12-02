import React, { useState, useEffect, useCallback } from 'react';
import {
  Radar,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Clock,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Package,
} from 'lucide-react';

export default function IntelligenceRadarPanel({ onOpenCompetitive, onOpenChecklists }) {
  const [radar, setRadar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'policy' | 'sota' | 'competitors'
  const [error, setError] = useState(null);

  const loadRadar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/matrix/radar');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setRadar(await res.json());
    } catch (err) {
      setError(`Radar API unavailable (${err.message})`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRadar();
  }, [loadRadar]);

  const runLiveSweep = async () => {
    setSweeping(true);
    setError(null);
    try {
      const res = await fetch('/api/matrix/radar/sweep', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setRadar(await res.json());
    } catch (err) {
      setError(`Sweep failed: ${err.message}`);
    } finally {
      setSweeping(false);
    }
  };

  if (loading && !radar) {
    return (
      <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center gap-3 text-cyan-400 font-mono text-sm">
        <RefreshCw size={16} className="animate-spin" />
        Loading Autonomous Policy, SOTA &amp; Competitor Intelligence Radar...
      </div>
    );
  }

  const deadlines = radar?.deadlines || [];
  const policyFeeds = radar?.storePolicyFeeds || [];
  const mirzaCommits = radar?.mirzaComplianceCommits || [];
  const sotaSignals = radar?.sotaTechSignals || [];
  const npmWatch = radar?.npmPackageWatch || [];
  const compWatch = radar?.competitorWatch || [];
  const compAlerts = radar?.competitorAlerts || [];

  const showSection = (k) => activeTab === 'all' || activeTab === k;

  return (
    <div className="bg-slate-950/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-200">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Radar size={18} />
            </span>
            <h2 className="text-base sm:text-xl font-bold text-white">
              Ongoing Store Policy, SOTA Tech &amp; Competitor Change Radar
            </h2>
            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              Auto-Sweeps Every {radar?.scheduleHours || 6}h + GitHub Cron
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Continuously monitors Apple Developer News, Android Developers Blog, mjmirza/app-store-compliance updates, arXiv/HN SOTA AI &amp; npm drift, and live competitor pricing/feature pages.
          </p>
          <div className="text-[11px] font-mono text-slate-500">
            Last Sweep:{' '}
            <span className="text-slate-300">
              {radar?.lastSweepAt ? new Date(radar.lastSweepAt).toLocaleString() : 'Not run yet — click Run Live Sweep'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runLiveSweep}
            disabled={sweeping}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-cyan-950/40"
          >
            <RefreshCw size={14} className={sweeping ? 'animate-spin' : ''} />
            {sweeping ? 'Sweeping Live Feeds...' : 'Run Live Radar Sweep Now'}
          </button>

          {onOpenChecklists && (
            <button
              type="button"
              onClick={onOpenChecklists}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
            >
              Apps Checklists
            </button>
          )}
          {onOpenCompetitive && (
            <button
              type="button"
              onClick={onOpenCompetitive}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-semibold text-amber-200"
            >
              Competitor Matrix
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="m-4 p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="px-5 py-3 border-b border-slate-800 bg-slate-900/50 flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Intelligence Streams' },
          { id: 'policy', label: `Store Policies & Deadlines (${deadlines.length})` },
          { id: 'sota', label: `SOTA Tech & Stack Drift (${sotaSignals.length + npmWatch.length})` },
          { id: 'competitors', label: `Competitor Watchdog (${compWatch.length} Rivals)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === t.id
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* STREAM 1: Store Policy Deadlines + Apple/Google/Mirza Feeds */}
        {showSection('policy') && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400 font-mono flex items-center gap-2">
              <ShieldAlert size={14} />
              1. App Store &amp; Google Play 2026–2027 Regulatory Deadlines &amp; Live Policy Feeds
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {deadlines.map((d) => (
                <div
                  key={d.id}
                  className={`p-3.5 rounded-xl border space-y-1.5 ${
                    d.status === 'enforced'
                      ? 'bg-rose-950/20 border-rose-500/40'
                      : d.status === 'imminent'
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-bold text-cyan-300">{d.scope}</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        d.daysRemaining <= 0
                          ? 'bg-rose-500/20 text-rose-300'
                          : d.daysRemaining <= 90
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {d.date} ({d.daysRemaining <= 0 ? 'ENFORCED' : `${d.daysRemaining}d`})
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-white leading-snug">{d.title}</div>
                  <div className="text-[10px] font-mono text-slate-400">
                    Scope: {d.affectedApps.join(', ')}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-slate-200 font-mono uppercase">
                  Live Apple &amp; Android Developer RSS Updates
                </div>
                {policyFeeds.length === 0 ? (
                  <p className="text-xs text-slate-400">Click "Run Live Radar Sweep Now" to pull live Apple &amp; Android announcements.</p>
                ) : (
                  <ul className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
                    {policyFeeds.map((f, i) => (
                      <li key={i} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-cyan-400">
                          <span>{f.source}</span>
                          <span className="text-slate-500">{f.publishedAt?.slice(0, 16)}</span>
                        </div>
                        <a
                          href={f.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-100 hover:text-cyan-300 font-medium flex items-start justify-between gap-2"
                        >
                          <span>{f.title}</span>
                          <ExternalLink size={11} className="shrink-0 mt-0.5 text-slate-500" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-slate-200 font-mono uppercase">
                  mjmirza/app-store-compliance Live Playbook Tracker
                </div>
                {mirzaCommits.length === 0 ? (
                  <p className="text-xs text-slate-400">Click "Run Live Radar Sweep Now" to track upstream compliance playbook commits.</p>
                ) : (
                  <ul className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
                    {mirzaCommits.map((c, i) => (
                      <li key={i} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[10px] text-amber-300 mr-2">{c.sha}</span>
                          <span className="text-slate-200">{c.message}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">{c.date?.slice(0, 10)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STREAM 2: SOTA Tech & NPM Stack Drift */}
        {showSection('sota') && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 font-mono flex items-center gap-2">
              <Sparkles size={14} />
              2. State-of-the-Art Tech Frontier &amp; Core Stack Version Watch
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-slate-200 font-mono uppercase flex items-center gap-1.5">
                  <Package size={13} className="text-purple-400" />
                  Tracked Matrix NPM Stack vs. Latest
                </div>
                {npmWatch.length === 0 ? (
                  <p className="text-xs text-slate-400">Run live sweep to check latest npm versions.</p>
                ) : (
                  <div className="space-y-1.5 text-xs">
                    {npmWatch.map((p) => (
                      <div key={p.package} className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-mono text-slate-200">{p.package}</span>
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <span className="text-slate-400">{p.installed}</span>
                          <span className="text-slate-600">→</span>
                          <span className={p.upToDate ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                            {p.latest}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-slate-200 font-mono uppercase">
                  arXiv cs.SE &amp; Hacker News SOTA AI Engineering Signals
                </div>
                {sotaSignals.length === 0 ? (
                  <p className="text-xs text-slate-400">Run live sweep to fetch latest SOTA AI/engineering research &amp; launches.</p>
                ) : (
                  <ul className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
                    {sotaSignals.map((s, i) => (
                      <li key={i} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono text-purple-300">
                          <span>{s.source}</span>
                          {s.points ? <span>{s.points} pts</span> : null}
                        </div>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-100 hover:text-cyan-300 font-medium flex items-start justify-between gap-2"
                        >
                          <span>{s.title}</span>
                          <ExternalLink size={11} className="shrink-0 mt-0.5 text-slate-500" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STREAM 3: Competitor Feature & Pricing Watchdog */}
        {showSection('competitors') && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono flex items-center gap-2">
              <TrendingUp size={14} />
              3. Live Competitor Pricing &amp; Feature Change Watchdog
            </h3>

            {compAlerts.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-1.5">
                <div className="text-xs font-bold text-amber-300 font-mono">
                  Detected Competitor Pricing / Tier Shifts ({compAlerts.length})
                </div>
                {compAlerts.slice(0, 5).map((al) => (
                  <div key={al.id} className="text-xs text-amber-100">
                    • <strong>{al.competitor}</strong>: {al.summary}
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900/40">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950 text-[10px] font-mono uppercase text-slate-400">
                    <th className="py-2.5 px-4">Competitor</th>
                    <th className="py-2.5 px-4">Space</th>
                    <th className="py-2.5 px-4">Stored Baseline</th>
                    <th className="py-2.5 px-4">Live Detected Price Tokens</th>
                    <th className="py-2.5 px-4">Detected Tier/Feature Keywords</th>
                    <th className="py-2.5 px-4">Probe Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {compWatch.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 px-4 text-center text-slate-400">
                        Click "Run Live Radar Sweep Now" to probe live competitor pricing pages &amp; diff against baseline.
                      </td>
                    </tr>
                  ) : (
                    compWatch.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-900/60">
                        <td className="py-2.5 px-4 font-bold text-white whitespace-nowrap">{c.name}</td>
                        <td className="py-2.5 px-4 font-mono text-cyan-300">{c.appId}</td>
                        <td className="py-2.5 px-4 text-slate-300">{c.baselineSummary}</td>
                        <td className="py-2.5 px-4 font-mono text-amber-300">
                          {c.detectedPrices?.length ? c.detectedPrices.join(', ') : 'JS-rendered / N/A'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-300">
                          {c.detectedKeywords?.length ? c.detectedKeywords.join(', ') : '—'}
                        </td>
                        <td className="py-2.5 px-4 font-mono">
                          {c.httpStatus >= 200 && c.httpStatus < 400 ? (
                            <span className="text-emerald-400">HTTP {c.httpStatus}</span>
                          ) : (
                            <span className="text-rose-400">{c.error || `HTTP ${c.httpStatus}`}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
