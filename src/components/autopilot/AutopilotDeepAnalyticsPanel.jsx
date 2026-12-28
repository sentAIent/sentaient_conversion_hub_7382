import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Hash,
  HeartPulse,
  Palette,
  Sparkles,
  Type,
} from 'lucide-react';

function MetricTable({ headers = [], rows = [], emptyText = 'Awaiting more tracked data points.' }) {
  if (!rows.length) {
    return (
      <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-4 text-xs text-slate-400">
        {emptyText}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, idx) => (
            <tr key={idx} className="border-b border-slate-900/80 last:border-b-0 hover:bg-slate-900/60">
              {cells.map((c, ci) => (
                <td key={ci} className="px-3 py-2 text-slate-200 whitespace-nowrap">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AutopilotDeepAnalyticsPanel({ evalReport = null, healthStatus = null }) {
  const [subTab, setSubTab] = useState('titles');
  const [expandedAudit, setExpandedAudit] = useState(null);

  const deep = evalReport?.deepAnalytics || null;
  const titleAn = deep?.titleAnalysis || {};
  const subAn = deep?.subtitleAnalysis || {};
  const textAn = deep?.textCopyAnalysis || {};
  const visAn = deep?.visualsAnalysis || {};
  const tagAn = deep?.hashtagAnalysis || {};
  const altAn = deep?.alternativesAnalysis || {};
  const altSum = altAn.summary || {};

  const openIncidents = Object.values(healthStatus?.incidents || {}).filter((i) => i?.status === 'open');
  const resolvedHistory = Array.isArray(healthStatus?.recentHistory) ? healthStatus.recentHistory : [];

  const tabs = [
    { id: 'titles', label: 'Titles & Subtitles', icon: Type },
    { id: 'text', label: 'Text & Hashtags', icon: Hash },
    { id: 'visuals', label: 'Visuals & Formats', icon: Palette },
    { id: 'alternatives', label: 'Alternatives Considered', icon: FlaskConical },
    { id: 'health', label: `Health (${openIncidents.length})`, icon: HeartPulse },
  ];

  return (
    <section className="rounded-2xl bg-slate-900/90 border border-cyan-500/25 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-cyan-300">
            <Sparkles className="w-4 h-4" /> Element-Level &amp; Counterfactual Deep Analytics
          </div>
          <h3 className="text-lg font-extrabold text-white mt-0.5">
            Every Title, Subtitle, Caption, Visual, Hashtag &amp; Rejected Alternative
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition ${
                  active
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Strategic Insights Strip */}
      {(deep?.strategicInsights || []).length > 0 && (
        <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 flex flex-wrap gap-2">
          {deep.strategicInsights.slice(0, 5).map((ins, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-400/25 text-[11px] text-cyan-100"
            >
              {ins}
            </span>
          ))}
        </div>
      )}

      {!deep && subTab !== 'health' && (
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs text-slate-300">
          Deep element-level analytics will populate automatically after the next performance eval sync.
        </div>
      )}

      {subTab === 'titles' && deep && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">Title Word Count</div>
              <MetricTable
                headers={['Bucket', 'Posts', 'Avg Views', 'Eng %']}
                rows={(titleAn.wordCountBuckets || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">Opening Style</div>
              <MetricTable
                headers={['Style', 'Posts', 'Avg Views', 'Eng %']}
                rows={(titleAn.openingTypes || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">Subtitle Length</div>
              <MetricTable
                headers={['Bucket', 'Posts', 'Avg Views', 'Eng %']}
                rows={(subAn.lengthBuckets || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
                emptyText="Populates on newly traced publishes."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Top Performing Headlines</div>
            <MetricTable
              headers={['Brand', 'Headline', 'Opening', 'Words', 'Views', 'Eng', 'Eng %']}
              rows={(titleAn.topTitles || []).map((t) => [
                t.brandName,
                <span key="h" className="font-semibold text-white">{t.headline}</span>,
                t.openingType,
                t.wordCount,
                t.views,
                t.engagements,
                `${t.engagementRate}%`,
              ])}
            />
          </div>
        </div>
      )}

      {subTab === 'text' && deep && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">Caption Structure Signals</div>
              <MetricTable
                headers={['Signal', 'Posts', 'Avg Views', 'Eng %']}
                rows={(textAn.structureSignals || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
                emptyText="Populates on newly traced publishes (bullets, question closers, save prompts, voiceover)."
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">Caption Length Sweet Spot</div>
              <MetricTable
                headers={['Length', 'Posts', 'Avg Views', 'Eng %']}
                rows={(textAn.captionLengthBuckets || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
                emptyText="Populates on newly traced publishes."
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">Hashtag Performance Leaderboard</div>
              <MetricTable
                headers={['Hashtag', 'Uses', 'Views', 'Avg Views', 'Eng %']}
                rows={(tagAn.perHashtagLeaderboard || []).map((r) => [
                  <span key="tg" className="font-mono text-cyan-300">{r.key}</span>,
                  r.count,
                  r.views,
                  r.avgViews,
                  `${r.avgEngRate}%`,
                ])}
                emptyText="Per-hashtag metrics populate automatically with every newly traced publish."
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-slate-400">Hashtag Count Buckets</div>
              <MetricTable
                headers={['Count', 'Posts', 'Avg Views', 'Eng %']}
                rows={(tagAn.hashtagCountBuckets || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
              />
            </div>
          </div>
        </div>
      )}

      {subTab === 'visuals' && deep && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Post Formats</div>
            <MetricTable
              headers={['Format', 'Posts', 'Views', 'Avg Views', 'Eng %']}
              rows={(visAn.postFormats || []).map((r) => [r.key, r.count, r.views, r.avgViews, `${r.avgEngRate}%`])}
            />
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Visual Archetypes</div>
            <MetricTable
              headers={['Archetype', 'Posts', 'Views', 'Avg Views', 'Eng %']}
              rows={(visAn.archetypes || []).map((r) => [r.key, r.count, r.views, r.avgViews, `${r.avgEngRate}%`])}
            />
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">Color Polarity &amp; QA Bands</div>
            <MetricTable
              headers={['Polarity', 'Posts', 'Avg Views', 'Eng %']}
              rows={(visAn.polarities || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
            />
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase text-slate-400">QA Score Bands &amp; Reels</div>
            <MetricTable
              headers={['QA Band', 'Posts', 'Avg Views', 'Eng %']}
              rows={(visAn.qaScoreBands || []).map((r) => [r.key, r.count, r.avgViews, `${r.avgEngRate}%`])}
            />
          </div>
        </div>
      )}

      {subTab === 'alternatives' && deep && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Posts w/ Traces</div>
              <div className="text-xl font-extrabold text-cyan-300 mt-0.5">{altSum.postsWithTraces || 0}</div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Alternatives Logged</div>
              <div className="text-xl font-extrabold text-amber-300 mt-0.5">{altSum.totalAlternativesLogged || 0}</div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Overall Avg Views</div>
              <div className="text-xl font-extrabold text-emerald-300 mt-0.5">{deep.overallAvgViews || 0}</div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Total Analyzed</div>
              <div className="text-xl font-extrabold text-white mt-0.5">{deep.totalPostsAnalyzed || 0}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <MetricTable
              headers={['Generation Source', 'Posts', 'Avg Views']}
              rows={(altSum.llmVsDeterministic || []).map((r) => [r.key, r.count, r.avgViews])}
            />
            <MetricTable
              headers={['QA Path', 'Posts', 'Avg Views']}
              rows={(altSum.qaRetriedVsFirstPass || []).map((r) => [r.key, r.count, r.avgViews])}
            />
            <MetricTable
              headers={['Title Strategy', 'Posts', 'Avg Views']}
              rows={(altSum.headlineDistillationLift || []).map((r) => [r.key, r.count, r.avgViews])}
            />
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">
              Recent Decision Audits (Selected vs Alternatives Considered)
            </div>
            {(altAn.recentDecisionAudits || []).map((audit) => {
              const isOpen = expandedAudit === audit.runId;
              return (
                <div key={audit.runId} className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedAudit(isOpen ? null : audit.runId)}
                    className="w-full px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left text-xs hover:bg-slate-900/70 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-white">{audit.brandName}</span>
                      <span className="text-cyan-300 font-medium">“{audit.selected?.title}”</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                        {audit.selected?.format} / {audit.selected?.archetype}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="text-emerald-300">{audit.views}v • {audit.engagements} eng</span>
                      {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                      <div className="space-y-1">
                        <div className="font-mono uppercase text-emerald-300 text-[10px]">Selected Creative</div>
                        <div className="text-slate-200"><strong>Title:</strong> {audit.selected?.title}</div>
                        {audit.selected?.subtitle && <div className="text-slate-300"><strong>Subtitle:</strong> {audit.selected.subtitle}</div>}
                        <div className="text-slate-300"><strong>Visual:</strong> {audit.selected?.format} • {audit.selected?.archetype} ({audit.selected?.polarity})</div>
                        {(audit.selected?.hashtags || []).length > 0 && (
                          <div className="text-cyan-300 font-mono">{audit.selected.hashtags.join(' ')}</div>
                        )}
                        <div className="text-amber-200 pt-1"><strong>Verdict:</strong> {audit.verdict}</div>
                      </div>

                      <div className="space-y-1">
                        <div className="font-mono uppercase text-amber-300 text-[10px]">Alternatives Considered</div>
                        {(audit.alternatives?.titles || []).slice(0, 3).map((alt, i) => (
                          <div key={i} className="text-slate-300">• Title: “{alt.text}” <span className="text-slate-500">({alt.source})</span></div>
                        ))}
                        {(audit.alternatives?.formats || []).slice(0, 2).map((alt, i) => (
                          <div key={`f${i}`} className="text-slate-300">• Format: {alt.format} <span className="text-slate-500">({alt.reason})</span></div>
                        ))}
                        {(audit.alternatives?.hashtags || []).slice(0, 3).map((alt, i) => (
                          <div key={`h${i}`} className="text-slate-400">• Dropped Tag: {alt.tag} <span className="text-slate-500">({alt.reason})</span></div>
                        ))}
                        {(audit.alternatives?.queueRunnerUps || []).slice(0, 2).map((alt, i) => (
                          <div key={`q${i}`} className="text-slate-400">• Runner-up: [{alt.score}%] {alt.brandName} — {alt.title}</div>
                        ))}
                        {(audit.qaRetries || []).length > 0 && (
                          <div className="text-rose-300">• QA/Render Retries: {audit.qaRetries.length}</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'health' && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">System Status</div>
              <div className={`text-lg font-extrabold mt-0.5 ${openIncidents.length === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {openIncidents.length === 0 ? 'All Healthy' : `${openIncidents.length} Open`}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Self-Heals Succeeded</div>
              <div className="text-lg font-extrabold text-cyan-300 mt-0.5">
                {healthStatus?.totalSelfHealsSucceeded || 0} / {healthStatus?.totalSelfHealsAttempted || 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Last Health Check</div>
              <div className="text-sm font-mono text-slate-200 mt-1">
                {healthStatus?.lastHealthCheckAt ? new Date(healthStatus.lastHealthCheckAt).toLocaleString() : 'Pending'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-[10px] font-mono uppercase text-slate-400">Last Live Publish</div>
              <div className="text-sm font-mono text-slate-200 mt-1">
                {healthStatus?.lastHealthyPublishAt ? new Date(healthStatus.lastHealthyPublishAt).toLocaleString() : 'Pending'}
              </div>
            </div>
          </div>

          {openIncidents.length > 0 && (
            <div className="space-y-1.5">
              {openIncidents.map((inc) => (
                <div key={inc.id} className="rounded-xl bg-rose-500/10 border border-rose-400/35 p-3 text-rose-100">
                  <div className="font-bold flex items-center gap-2">
                    <Activity className="w-4 h-4 text-rose-300" /> {inc.title} (Reminder #{inc.reminderCount || 1})
                  </div>
                  <div className="text-[11px] text-rose-200 mt-0.5">{inc.summary}</div>
                </div>
              ))}
            </div>
          )}

          <MetricTable
            headers={['Event', 'Incident', 'Time', 'Detail']}
            rows={resolvedHistory.slice(0, 8).map((h) => [
              <span key="ev" className={h.event === 'resolved' || h.event === 'self_healed' ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>{h.event}</span>,
              h.title || h.id,
              h.at ? new Date(h.at).toLocaleString() : '',
              h.summary || '',
            ])}
            emptyText="Zero incidents recorded yet."
          />
        </div>
      )}
    </section>
  );
}
