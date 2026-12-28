import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { decideApprovalClient, syncLiveAnalyticsClient } from '../../services/autopilotPlannerApi';
import { useAutopilotAccess } from '../../utils/autopilotAccess';
import AutopilotDeepAnalyticsPanel from './AutopilotDeepAnalyticsPanel';

export default function AutopilotResultsLab({
  snapshot = null,
  evalReport = null,
  healthStatus = null,
  savedPlans = [],
  approvalQueue = [],
  onRefreshApprovalQueue,
  isAdmin: isAdminProp,
}) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const isInternalBrand = access.isInternalBrand;
  const [statusFilter, setStatusFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingApproval, setEditingApproval] = useState({});
  const [approvalNotes, setApprovalNotes] = useState({});
  const [actionMsg, setActionMsg] = useState(null);
  const [syncingAnalytics, setSyncingAnalytics] = useState(false);

  const handleSyncAnalytics = async () => {
    if (!isAdmin || syncingAnalytics) return;
    setSyncingAnalytics(true);
    setActionMsg(null);
    const res = await syncLiveAnalyticsClient();
    setSyncingAnalytics(false);
    if (res.ok) {
      setActionMsg(`Synced live Meta insights for ${res.data?.syncedCount ?? 0} post(s).`);
      onRefreshApprovalQueue?.();
    } else {
      setActionMsg(res.error || 'Analytics sync unavailable.');
    }
  };

  const combinedPosts = useMemo(() => {
    const ledgerById = new Map();
    for (const p of evalReport?.recentPublishedPosts || []) {
      ledgerById.set(p.runId, p);
    }

    const items = [];
    const byDay = snapshot?.calendar?.byDay || {};
    for (const bucket of Object.values(byDay)) {
      for (const r of bucket.runs || []) {
        const evalMatch = ledgerById.get(r.id);
        const urls =
          evalMatch?.liveUrls?.length > 0
            ? evalMatch.liveUrls
            : (r.publishedLinks || []).filter((l) => l.url);
        items.push({
          id: r.id,
          kind: r.dryRun ? 'dry_run' : 'historical',
          timestamp: r.timestamp,
          brandId: r.brandId,
          brandName: r.brandName,
          formatLabel: r.formatLabel,
          title: r.hook,
          score: r.score,
          status: r.overallStatus,
          platforms: r.platforms || [],
          liveUrls: urls,
        });
      }
    }

    for (const p of evalReport?.recentPublishedPosts || []) {
      if (items.some((x) => x.id === p.runId)) continue;
      items.push({
        id: p.runId,
        kind: 'historical',
        timestamp: p.publishedAt,
        brandId: String(p.brandName || '').toLowerCase().replace(/[^a-z0-9]/g, ''),
        brandName: p.brandName,
        formatLabel: 'Library Editorial Card',
        title: p.title,
        score: p.libraryScore || 95,
        status: p.status,
        platforms: (p.liveUrls || []).map((u) => u.platform),
        liveUrls: p.liveUrls || [],
      });
    }

    for (const slot of savedPlans?.[0]?.schedule_slots || []) {
      items.push({
        id: `upcoming_${slot.date}_${slot.slotNumber}`,
        kind: 'upcoming',
        timestamp: `${slot.date}T${slot.timeUtc || '10:00'}:00Z`,
        brandId: slot.brandId,
        brandName: slot.brandName,
        formatLabel: slot.formatLabel,
        title: slot.suggestedHook,
        score: slot.potentialScore || 90,
        status: 'scheduled_plan',
        platforms: slot.platforms || [],
        liveUrls: [],
      });
    }

    return items.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
  }, [snapshot, evalReport, savedPlans]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedPosts.filter((p) => {
      if (statusFilter === 'live' && (p.kind !== 'historical' || p.status === 'dry_run' || p.status === 'failed')) {
        return false;
      }
      if (statusFilter === 'upcoming' && p.kind !== 'upcoming') return false;
      if (statusFilter === 'dry_run' && p.kind !== 'dry_run') return false;
      if (brandFilter !== 'all' && p.brandId !== brandFilter) return false;
      if (q && !`${p.brandName} ${p.title} ${p.formatLabel}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [combinedPosts, statusFilter, brandFilter, search]);

  const uniqueBrands = useMemo(
    () => Array.from(new Set(combinedPosts.map((p) => p.brandId).filter(Boolean))),
    [combinedPosts]
  );

  const handleDecision = async (item, decision) => {
    const locked = !isAdmin && isInternalBrand(item.brand_id || item.brand_name);
    if (locked) return;
    const edited = editingApproval[item.id];
    const note = approvalNotes[item.id] || '';
    const res = await decideApprovalClient({
      id: item.id,
      decision,
      note,
      editedCopy: edited ? { ...(item.copy_payload || {}), hook: edited } : null,
    });
    if (res.ok) {
      setActionMsg(`Updated "${item.title}" -> ${decision}`);
      onRefreshApprovalQueue?.();
    }
  };

  return (
    <div className="space-y-6">
      {/* Performance Calibration KPIs & Improvement Directives */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-300 uppercase">
              <BarChart3 className="w-4 h-4" /> Performance Evals, Projection Calibration &amp; Feedback Loop
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Real Results vs Projections Across Social Channels
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {evalReport?.generatedAt && (
              <span className="text-[11px] font-mono text-slate-400">
                Last Eval: {new Date(evalReport.generatedAt).toLocaleString()}
              </span>
            )}
            <button
              type="button"
              disabled={!isAdmin || syncingAnalytics}
              onClick={handleSyncAnalytics}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/30 disabled:opacity-45"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingAnalytics ? 'animate-spin' : ''}`} />
              {syncingAnalytics ? 'Syncing...' : 'Sync Live Analytics'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <div className="text-slate-400 font-mono text-[10px] uppercase">Tracked Campaigns</div>
            <div className="text-2xl font-extrabold text-white mt-1">
              {evalReport?.totalPublishedTracked ?? combinedPosts.filter((p) => p.status === 'published' || p.status === 'partial').length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <div className="text-slate-400 font-mono text-[10px] uppercase">Live Views / Reach</div>
            <div className="text-2xl font-extrabold text-cyan-300 mt-1">
              {(evalReport?.totals?.views ?? 0).toLocaleString()}
              <span className="text-[11px] font-mono text-slate-400 ml-1.5">
                ({(evalReport?.totals?.reach ?? 0).toLocaleString()} reach)
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <div className="text-slate-400 font-mono text-[10px] uppercase">Engagements &amp; Rate</div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-1">
              {(evalReport?.totals?.engagements ?? 0).toLocaleString()}
              <span className="text-[11px] font-mono text-emerald-200/80 ml-1.5">
                {evalReport?.totals?.avgEngagementRate ?? 0}%
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <div className="text-slate-400 font-mono text-[10px] uppercase">Calibration (Views / Eng)</div>
            <div className="text-2xl font-extrabold text-amber-300 mt-1">
              {evalReport?.globalViewsMultiplier ?? 1}x <span className="text-xs text-slate-400">/</span> {evalReport?.globalEngagementMultiplier ?? 1}x
            </div>
          </div>
        </div>

        {/* Meta Insights Permission Diagnostic */}
        {evalReport?.metaInsightsDiagnostics?.missingIgInsightsPermission && (
          <div className="rounded-xl bg-amber-950/35 border border-amber-500/45 p-3 text-xs text-amber-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] uppercase font-bold text-amber-300 block">
                Meta Scope Notice: Instagram Insights Pending
              </span>
              Instagram likes &amp; comments and Facebook views/reach/clicks are syncing live. To unlock Instagram views, reach, and saves, check <code className="px-1 py-0.5 rounded bg-slate-950 text-amber-200 font-mono text-[10px]">instagram_manage_insights</code> when regenerating <code className="px-1 py-0.5 rounded bg-slate-950 text-amber-200 font-mono text-[10px]">META_PAGE_ACCESS_TOKEN</code>.
            </div>
          </div>
        )}

        {/* Live 24h Safe-Ceiling Capacity Monitor */}
        {evalReport?.rateLimitSnapshot?.limits && (
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2 text-xs">
            <div className="font-mono text-[10px] text-cyan-300 uppercase">
              Live 24h Safe-Ceiling Capacity Monitor
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {['linkedin', 'facebook', 'x', 'telegram'].map((p) => {
                const used = evalReport.rateLimitSnapshot.usage?.platforms?.[p]?.count24h ?? 0;
                const cap = evalReport.rateLimitSnapshot.limits?.[p]?.maxPer24h ?? 0;
                const blocked = used >= cap && cap > 0;
                return (
                  <div key={p} className={`rounded-lg border p-2 ${blocked ? 'bg-rose-950/30 border-rose-500/40' : 'bg-slate-900 border-slate-800'}`}>
                    <div className="flex justify-between font-mono text-[10px] uppercase">
                      <span className="text-white font-bold">{p}</span>
                      <span className={blocked ? 'text-rose-300' : 'text-emerald-300'}>{blocked ? 'CAPPED' : 'OPEN'}</span>
                    </div>
                    <div className="text-sm font-extrabold text-white mt-0.5">{used} / {cap}</div>
                  </div>
                );
              })}
              <div className="rounded-lg border p-2 bg-slate-900 border-slate-800">
                <div className="flex justify-between font-mono text-[10px] uppercase">
                  <span className="text-white font-bold">Conversions</span>
                  <span className="text-amber-300">TOTAL</span>
                </div>
                <div className="text-sm font-extrabold text-amber-300 mt-0.5">{evalReport?.totalConversions ?? 0}</div>
              </div>
            </div>
          </div>
        )}

        {/* Per-Brand Leaderboard & Archetype Breakdown */}
        {(evalReport?.brandLeaderboard?.length > 0 || evalReport?.archetypePerformance?.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
            {evalReport?.brandLeaderboard?.length > 0 && (
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                <div className="font-mono text-[10px] uppercase text-emerald-300">Brand Analytics Leaderboard</div>
                <div className="space-y-1.5">
                  {evalReport.brandLeaderboard.slice(0, 8).map((b) => (
                    <div key={b.brandId} className="flex items-center justify-between gap-2 text-[11px] border-b border-slate-900 pb-1">
                      <span className="font-bold text-white truncate">{b.brandName}</span>
                      <span className="font-mono text-slate-300 shrink-0">
                        {b.publishedCount} posts • {b.views.toLocaleString()} views • {b.engagements} eng • avg {b.avgLibraryScore}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {evalReport?.archetypePerformance?.length > 0 && (
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                <div className="font-mono text-[10px] uppercase text-cyan-300">Visual Archetype &amp; Format Performance</div>
                <div className="space-y-1.5">
                  {evalReport.archetypePerformance.slice(0, 8).map((a) => (
                    <div key={a.archetype} className="flex items-center justify-between gap-2 text-[11px] border-b border-slate-900 pb-1">
                      <span className="font-mono text-cyan-200 truncate">{a.archetype}</span>
                      <span className="font-mono text-slate-300 shrink-0">
                        {a.publishedCount}x • QA {a.avgQaScore} • {a.views.toLocaleString()} views
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Autonomous Self-Optimization Engine (UCB1 Bandit) */}
        {evalReport?.autonomousOptimizationPolicy && (
          <div className="rounded-xl bg-gradient-to-br from-fuchsia-950/35 via-slate-950 to-cyan-950/30 border border-fuchsia-500/35 p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-fuchsia-300 font-bold">
                Autonomous Self-Optimization Engine (UCB1 Bandit · Explore 1/{evalReport.autonomousOptimizationPolicy.exploreEveryNPosts || 4} Posts)
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-mono text-[10px]">
                Trial Reels Target: {evalReport.autonomousOptimizationPolicy.recommendedTrialReelRatio ?? 60}%
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Winning Format</div>
                <div className="text-xs font-extrabold text-cyan-200 mt-0.5 truncate">
                  {(evalReport.autonomousOptimizationPolicy.topFormat?.id || 'editorial_carousel').replace(/_/g, ' ')}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  {evalReport.autonomousOptimizationPolicy.topFormat?.avgViews ?? 0} avg views • {evalReport.autonomousOptimizationPolicy.topFormat?.conversions ?? 0} conv
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Winning Hook Style</div>
                <div className="text-xs font-extrabold text-fuchsia-200 mt-0.5 truncate">
                  {(evalReport.autonomousOptimizationPolicy.topHookStyle?.id || 'pattern_interrupt').replace(/_/g, ' ')}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  {evalReport.autonomousOptimizationPolicy.topHookStyle?.avgEngRate ?? 0}% eng • {evalReport.autonomousOptimizationPolicy.topHookStyle?.conversions ?? 0} conv
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Winning Archetype</div>
                <div className="text-xs font-extrabold text-emerald-200 mt-0.5 truncate">
                  {(evalReport.autonomousOptimizationPolicy.topArchetype?.id || 'editorial_magazine_cover').replace(/_/g, ' ')}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  UCB {evalReport.autonomousOptimizationPolicy.topArchetype?.ucbScore ?? '—'}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Best Hours (PT)</div>
                <div className="text-xs font-extrabold text-amber-200 mt-0.5 truncate">
                  {evalReport.autonomousOptimizationPolicy.bestHoursPT?.length > 0
                    ? evalReport.autonomousOptimizationPolicy.bestHoursPT.slice(0, 3).map((h) => h.label).join(', ')
                    : 'Collecting data'}
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  Trial vs Std: {evalReport.autonomousOptimizationPolicy.trialReelsObserved?.trialAvgViews ?? 0} / {evalReport.autonomousOptimizationPolicy.trialReelsObserved?.standardAvgViews ?? 0}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-400">Sales &amp; Conversions</div>
                <div className="text-xs font-extrabold text-emerald-300 mt-0.5">
                  {evalReport.conversionsSummary?.totalConversions ?? evalReport.totalConversions ?? 0} events
                </div>
                <div className="text-[10px] font-mono text-emerald-400 mt-0.5">
                  ${((evalReport.conversionsSummary?.totalRevenueCents ?? evalReport.totalRevenueCents ?? 0) / 100).toFixed(2)} tracked
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Platform Delivery Summary */}
        {evalReport?.platformSummary?.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            {evalReport.platformSummary.map((ps) => (
              <div key={ps.platform} className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                <div className="font-mono font-bold uppercase text-cyan-300">{ps.platform}</div>
                <div className="text-white font-bold mt-0.5">{ps.completed} Live URLs</div>
                <div className="text-[11px] text-slate-400">{ps.attempts} queued</div>
              </div>
            ))}
          </div>
        )}

        {/* Active Relentless Improvement Directives */}
        {evalReport?.improvementDirectives?.length > 0 && (
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-amber-300 uppercase">
              <Activity className="w-3.5 h-3.5" /> Automated Relentless Improvement Directives
            </div>
            <ul className="space-y-1 text-slate-300 list-disc pl-4">
              {evalReport.improvementDirectives.map((dir, i) => (
                <li key={i}>{dir}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Pre-Publish Approval Queue */}
      {approvalQueue.length > 0 && (
        <section className="rounded-2xl bg-slate-900/90 border border-amber-500/35 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300 uppercase">
              <ShieldCheck className="w-4 h-4" /> Pending Owner &amp; Client Approval Queue ({approvalQueue.filter((a) => a.status === 'awaiting_approval').length})
            </div>
            {actionMsg && <span className="text-xs text-emerald-300">{actionMsg}</span>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {approvalQueue.map((item) => {
              const itemLocked = !isAdmin && isInternalBrand(item.brand_id || item.brand_name);
              return (
              <div key={item.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-white">
                    {item.brand_name || item.brand_id} • {item.platform || 'multi'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {itemLocked && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[10px] inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Admin Only
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 font-mono text-[10px]">
                      {item.status}
                    </span>
                  </div>
                </div>
                <input
                  type="text"
                  disabled={itemLocked}
                  value={editingApproval[item.id] ?? item.title ?? ''}
                  onChange={(e) => setEditingApproval((p) => ({ ...p, [item.id]: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-55 disabled:cursor-not-allowed"
                />
                <input
                  type="text"
                  disabled={itemLocked}
                  value={approvalNotes[item.id] || ''}
                  onChange={(e) => setApprovalNotes((p) => ({ ...p, [item.id]: e.target.value }))}
                  placeholder={itemLocked ? 'Admin access required to review SentAIent posts' : 'Optional feedback note for AI revision...'}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-55 disabled:cursor-not-allowed"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={itemLocked}
                    onClick={() => handleDecision(item, 'approved')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={itemLocked}
                    onClick={() => handleDecision(item, 'revision_requested')}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Revise
                  </button>
                  <button
                    type="button"
                    disabled={itemLocked}
                    onClick={() => handleDecision(item, 'rejected')}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Element-Level Deep Analytics & Counterfactual Audit */}
      <AutopilotDeepAnalyticsPanel evalReport={evalReport} healthStatus={healthStatus} />

      {/* Full Searchable Historical & Upcoming Posts Feed */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-white">
              All Historical &amp; Upcoming Posts ({filteredPosts.length})
            </h3>
            <p className="text-xs text-slate-400">
              Inspect live URLs, upcoming planned slots, quality grades, and dry-run previews in one timeline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              ['all', 'All'],
              ['live', 'Live Published'],
              ['upcoming', 'Upcoming Planned'],
              ['dry_run', 'Dry Runs'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStatusFilter(id)}
                className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${
                  statusFilter === id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              <option value="all">All Brands</option>
              {uniqueBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hook or format..."
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            />
          </div>
        </div>

        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      post.status === 'published'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : post.status === 'scheduled_plan'
                        ? 'bg-amber-500/20 text-amber-200'
                        : post.status === 'partial'
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {post.status}
                  </span>
                  <span className="font-extrabold text-white">{post.brandName}</span>
                  <span className="text-cyan-300">{post.formatLabel}</span>
                  <span className="font-mono text-slate-400">Score {post.score}/100</span>
                </div>
                <p className="text-slate-200 font-medium">{post.title}</p>
                <div className="text-[11px] text-slate-400">
                  {post.timestamp ? new Date(post.timestamp).toLocaleString() : ''}
                  {post.platforms?.length > 0 ? ` • Channels: ${post.platforms.join(', ')}` : ''}
                </div>
              </div>

              {post.liveUrls?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  {post.liveUrls.map((u, i) => (
                    <a
                      key={i}
                      href={u.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono text-[11px] hover:brightness-125"
                    >
                      {u.platform} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
