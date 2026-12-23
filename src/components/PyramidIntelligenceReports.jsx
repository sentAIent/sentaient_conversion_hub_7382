import React, { useState, useEffect } from 'react';
import Icon from './AppIcon';
import { apiUrl } from '../config/api';
import { fetchFullBusinessReport } from '../services/pyramidAnalyticsBridge';

export default function PyramidIntelligenceReports({ onAskMaya }) {
  const [subTab, setSubTab] = useState('overview'); // overview | apps | pages_features | audience | export
  const [report, setReport] = useState(null);
  const [selectedAppId, setSelectedAppId] = useState('legaleagle');
  const [appDeepDive, setAppDeepDive] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [exportOutput, setExportOutput] = useState('');
  const [digestEmail, setDigestEmail] = useState('bleonard@sentaient.com');
  const [digestNotice, setDigestNotice] = useState('');

  const loadReport = async () => {
    setLoading(true);
    try {
      const data = await fetchFullBusinessReport();
      setReport(data);
    } finally {
      setLoading(false);
    }
  };

  const loadAppDeepDive = async (appId) => {
    setSelectedAppId(appId);
    try {
      const res = await fetch(apiUrl(`/api/reports/app?app_id=${encodeURIComponent(appId)}`));
      if (res.ok) {
        const data = await res.json();
        setAppDeepDive(data);
        return;
      }
    } catch {
      // Fallback below
    }
    const foundApp = (report?.portfolio_apps || []).find((a) => a.app_id === appId);
    setAppDeepDive(foundApp ? { found: true, app: foundApp, pages: [], features: [], incidents: [] } : null);
  };

  useEffect(() => {
    loadReport();
  }, []);

  useEffect(() => {
    if (subTab === 'apps') {
      loadAppDeepDive(selectedAppId);
    }
  }, [subTab, selectedAppId]);

  const handleExport = async (fmt) => {
    try {
      const res = await fetch(apiUrl('/api/reports/export'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report_type: subTab === 'apps' ? 'app' : 'business', format: fmt, app_id: selectedAppId }),
      });
      if (res.ok) {
        const data = await res.json();
        const content = data.content || '';
        setExportOutput(content);
        const blob = new Blob([content], { type: fmt === 'json' ? 'application/json' : fmt === 'csv' ? 'text/csv' : 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pyramid-intelligence-report.${fmt === 'markdown' ? 'md' : fmt}`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
    } catch {
      // Local JSON download fallback
    }
    const fallbackContent = JSON.stringify(report || {}, null, 2);
    setExportOutput(fallbackContent);
  };

  const handleEmailDigest = async (e) => {
    e.preventDefault();
    setDigestNotice('');
    try {
      const res = await fetch(apiUrl('/api/integrations/execute'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          connector_id: 'transactional_email',
          operation: 'send_email',
          approved: true,
          params: {
            to: digestEmail,
            subject: 'Pyramid 14-App Executive & Analytics Digest',
            body: exportOutput || JSON.stringify(report?.executive_kpis || {}, null, 2),
          },
        }),
      });
      const data = await res.json();
      setDigestNotice(data.summary || 'Digest email staged.');
    } catch {
      setDigestNotice('Backend offline — download the report locally or start port 8085.');
    }
  };

  const ek = report?.executive_kpis || {};
  const apps = report?.portfolio_apps || [];
  const pages = (report?.top_pages || []).filter((p) =>
    `${p.path} ${p.app || ''}`.toLowerCase().includes(searchFilter.toLowerCase())
  );
  const features = (report?.top_features || []).filter((f) =>
    `${f.app} ${f.feature}`.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <section aria-label="Full Business and 14-App Reports" className="space-y-6">
      <div className="p-5 rounded-2xl border border-cyan-500/30 bg-[#0b1120]/95 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Icon name="BarChart3" size={20} className="text-cyan-400" />
              <span>Full Business &amp; 14-App Intelligence Reports</span>
            </h2>
            <p className="text-xs text-slate-400">
              Consolidated financials, all 14 portfolio apps, user traffic, page-by-page dwell, feature-by-feature engagement, Maya analytics, errors &amp; CSAT.
            </p>
          </div>
          <button
            type="button"
            onClick={loadReport}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Icon name="RefreshCw" size={14} className={loading ? 'animate-spin' : ''} />
            <span>{loading ? 'Syncing...' : 'Sync Live Telemetry'}</span>
          </button>
        </div>

        {/* Sub-tab Switcher */}
        <div className="flex flex-wrap gap-2">
          {[
            ['overview', 'Business Overview'],
            ['apps', 'All 14 Apps Deep Dive'],
            ['pages_features', 'Pages & Features Matrix'],
            ['audience', 'Traffic, GEO & Audience'],
            ['export', 'Export & Email Digest'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                subTab === id
                  ? 'bg-cyan-500 text-black'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 1. Business Overview */}
        {subTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Gross Revenue</span>
                <strong className="text-amber-400 text-base">${Number(ek.gross_revenue_dollars || 0).toLocaleString()}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Net Profit ({ek.operating_margin_pct || 0}%)</span>
                <strong className="text-emerald-400 text-base">${Number(ek.net_profit_dollars || 0).toLocaleString()}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">13-Wk Projected Cash</span>
                <strong className="text-cyan-400 text-base">${Number(ek.projected_13_week_cash_dollars || 0).toLocaleString()}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Apps Online</span>
                <strong className="text-purple-400 text-base">{ek.available_portfolio_apps || 14}/{ek.total_portfolio_apps || 14}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Sessions / Avg Dwell</span>
                <strong className="text-white text-base">{ek.total_sessions || 0} / {ek.avg_seconds_on_site || 0}s</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">CSAT / Errors</span>
                <strong className="text-emerald-400 text-base">{ek.csat_score || '5.0'}★ / {ek.total_errors || 0}</strong>
              </div>
            </div>

            {report?.strategic_recommendations && report.strategic_recommendations.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Executive Strategic Recommendations
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {report.strategic_recommendations.map((rec, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-white">{rec.title}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-500/30">
                          {rec.priority}
                        </span>
                      </div>
                      <p className="text-slate-400 text-[11px]">{rec.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. All 14 Apps Deep Dive */}
        {subTab === 'apps' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {apps.map((app) => (
                <button
                  key={app.app_id}
                  type="button"
                  onClick={() => loadAppDeepDive(app.app_id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    selectedAppId === app.app_id
                      ? 'border-cyan-400 bg-cyan-950/30'
                      : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-0.5">
                    <span className={app.error_count > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                      {app.health_status}
                    </span>
                    <span className="text-slate-400">{app.visits}v</span>
                  </div>
                  <div className="font-bold text-xs text-white truncate">{app.app_name.replace('SentAient ', '')}</div>
                  <div className="text-[10px] text-slate-400 truncate">${app.attributed_revenue_dollars} rev</div>
                </button>
              ))}
            </div>

            {appDeepDive?.found && (
              <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/30 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">{appDeepDive.app.app_name}</h3>
                    <span className="text-[11px] font-mono text-cyan-400">
                      Route: {appDeepDive.app.route_url} • Category: {appDeepDive.app.category}
                    </span>
                  </div>
                  {onAskMaya && (
                    <button
                      type="button"
                      onClick={() => onAskMaya(`Analyze and optimize ${appDeepDive.app.app_name} traffic, features, and revenue`)}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
                    >
                      Ask Maya to Optimize App
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    Visits: <strong className="text-cyan-400">{appDeepDive.traffic_and_engagement?.visits ?? 0}</strong>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    Total Dwell: <strong className="text-white">{appDeepDive.traffic_and_engagement?.total_dwell_seconds ?? 0}s</strong>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    Maya Turns: <strong className="text-purple-400">{appDeepDive.traffic_and_engagement?.maya_turns ?? 0}</strong>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    Revenue: <strong className="text-emerald-400">${appDeepDive.financials?.attributed_revenue_dollars ?? 0}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-bold text-slate-300 mb-1.5">Pages Tracked ({(appDeepDive.pages || []).length})</h4>
                    {(appDeepDive.pages || []).length === 0 ? (
                      <p className="text-slate-500 font-mono text-[11px]">No page visits recorded for this app yet.</p>
                    ) : (
                      <ul className="space-y-1 font-mono text-[11px]">
                        {appDeepDive.pages.map((p) => (
                          <li key={p.path} className="flex justify-between p-1.5 rounded bg-slate-950 border border-slate-800">
                            <span className="text-cyan-300">{p.path}</span>
                            <span className="text-slate-300">{p.visits} visits • {p.totalSeconds}s</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-300 mb-1.5">Feature Usage ({(appDeepDive.features || []).length})</h4>
                    {(appDeepDive.features || []).length === 0 ? (
                      <p className="text-slate-500 font-mono text-[11px]">No feature clicks recorded for this app yet.</p>
                    ) : (
                      <ul className="space-y-1 font-mono text-[11px]">
                        {appDeepDive.features.map((f) => (
                          <li key={f.feature} className="flex justify-between p-1.5 rounded bg-slate-950 border border-slate-800">
                            <span className="text-emerald-300">{f.feature}</span>
                            <span className="text-slate-300">{f.count} actions</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Pages & Features Matrix */}
        {subTab === 'pages_features' && (
          <div className="space-y-4">
            <input
              type="text"
              aria-label="Filter pages or features"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter pages (/liquid, /sphinx) or features (audio_toggle, maya_query)..."
              className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <h3 className="text-xs font-bold text-cyan-400 uppercase mb-2">Page-by-Page Traffic ({pages.length})</h3>
                <div className="max-h-64 overflow-y-auto space-y-1 text-xs font-mono">
                  {pages.length === 0 ? (
                    <p className="text-slate-500">Navigate routes across the site to populate live page telemetry.</p>
                  ) : (
                    pages.map((p) => (
                      <div key={p.path} className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                        <span className="text-white truncate mr-2">{p.path} <span className="text-cyan-400">({p.app})</span></span>
                        <span className="text-slate-300 shrink-0">{p.visits}v / {p.avgSeconds || 0}s / {p.maxScrollPct || 0}% scroll</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <h3 className="text-xs font-bold text-emerald-400 uppercase mb-2">Feature-by-Feature Engagement ({features.length})</h3>
                <div className="max-h-64 overflow-y-auto space-y-1 text-xs font-mono">
                  {features.length === 0 ? (
                    <p className="text-slate-500">Interact with controls across any app to stream feature counts.</p>
                  ) : (
                    features.map((f, i) => (
                      <div key={`${f.app}_${f.feature}_${i}`} className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
                        <span className="text-white truncate mr-2">[{f.app}] {f.feature}</span>
                        <span className="text-emerald-400 shrink-0">{f.count} ({f.share_pct ?? '—'}%)</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. Audience, Traffic & GEO */}
        {subTab === 'audience' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
            {[
              ['Acquisition Channels', report?.traffic_and_audience?.byChannel || []],
              ['Inferred Personas', report?.traffic_and_audience?.byPersona || []],
              ['3D World Dwell', (report?.worlds || []).map((w) => ({ name: w.world, count: `${w.total_seconds}s` }))],
            ].map(([title, rows]) => (
              <div key={title} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h3 className="font-bold text-cyan-300 uppercase">{title}</h3>
                {rows.length === 0 ? (
                  <p className="text-slate-500">No session signals recorded yet.</p>
                ) : (
                  rows.map((r, i) => (
                    <div key={i} className="flex justify-between text-slate-300 border-b border-slate-800/60 pb-1">
                      <span>{r.name}</span>
                      <span className="text-white font-bold">{r.count}</span>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        )}

        {/* 5. Export & Email Digest */}
        {subTab === 'export' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['markdown', 'json', 'csv', 'html'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleExport(fmt)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white uppercase"
                >
                  Download {fmt}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailDigest} className="flex flex-wrap gap-2">
              <input
                type="email"
                value={digestEmail}
                onChange={(e) => setDigestEmail(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
              >
                Email Executive Digest
              </button>
            </form>

            {digestNotice && (
              <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-mono">
                {digestNotice}
              </div>
            )}

            {exportOutput && (
              <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-60 overflow-auto">
                {exportOutput}
              </pre>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
