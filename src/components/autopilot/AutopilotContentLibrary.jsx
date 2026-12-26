import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Filter,
  Library,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  Tag,
} from 'lucide-react';
import {
  loadContentLibraryClient,
  updateContentItemMetaClient,
} from '../../services/autopilotPlannerApi';
import { useAutopilotAccess } from '../../utils/autopilotAccess';

const STATUS_BADGES = {
  posted: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200',
  queued: 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200',
  hold_lowest_tier: 'bg-amber-500/20 border-amber-400/40 text-amber-200',
  archived: 'bg-slate-800 border-slate-700 text-slate-400',
  low_priority: 'bg-slate-900 border-slate-800 text-slate-500',
};

const STATUS_LABELS = {
  posted: 'POSTED LIVE',
  queued: 'QUEUED',
  hold_lowest_tier: 'HOLD (70–79%)',
  archived: 'ARCHIVED',
  low_priority: '<70% TIER',
};

export default function AutopilotContentLibrary({ isAdmin: isAdminProp }) {
  const access = useAutopilotAccess();
  const isAdmin = isAdminProp ?? access.isAdmin;
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [summary, setSummary] = useState({ total: 0, posted: 0, queuedS: 0, queuedA: 0, holdLowest: 0, archived: 0, byBrand: {} });
  const [statusFilter, setStatusFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [sortBy, setSortBy] = useState('score_desc');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState(null);

  const fetchLibrary = async (overrides = {}) => {
    setLoading(true);
    const res = await loadContentLibraryClient({
      status: overrides.status ?? statusFilter,
      tier: overrides.tier ?? tierFilter,
      brand: overrides.brand ?? brandFilter,
      sortBy: overrides.sortBy ?? sortBy,
      search: overrides.search ?? search,
    });
    if (res.ok) {
      setItems(res.items || []);
      setTotalFiltered(res.totalFiltered || 0);
      setSummary(res.summary || summary);
    }
    setLoading(false);
  };

  useEffect(() => {
    const id = setTimeout(() => { fetchLibrary(); }, 180);
    return () => clearTimeout(id);
  }, [statusFilter, tierFilter, brandFilter, sortBy, search]);

  const brandRows = useMemo(
    () => Object.values(summary.byBrand || {}).sort((a, b) => b.posted - a.posted || b.total - a.total),
    [summary.byBrand]
  );

  const handleMetaUpdate = async (item, patch) => {
    if (!isAdmin) return;
    setBusyId(item.id);
    setMsg(null);
    const res = await updateContentItemMetaClient({ id: item.id, ...patch });
    setBusyId(null);
    if (res.ok) {
      setMsg(`Updated "${item.title.slice(0, 48)}"`);
      await fetchLibrary();
    } else {
      setMsg('Failed to update item.');
    }
  };

  const postedPct = summary.total > 0 ? Math.round((summary.posted / summary.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
              <Library className="w-4 h-4" /> Content Library Organization &amp; Posted Tracking
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              Every Piece Categorized by Posted Status, Brand &amp; Rating Tier
            </h2>
          </div>
          {msg && <span className="text-xs text-emerald-300 font-mono">{msg}</span>}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <div className="text-slate-400 font-mono text-[10px] uppercase">Total Library</div>
            <div className="text-2xl font-extrabold text-white mt-1">{summary.total}</div>
          </div>
          <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-3">
            <div className="text-emerald-300 font-mono text-[10px] uppercase">Posted Live</div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-1">
              {summary.posted} <span className="text-xs font-mono text-emerald-200/80">({postedPct}%)</span>
            </div>
          </div>
          <div className="rounded-xl bg-cyan-950/35 border border-cyan-500/35 p-3">
            <div className="text-cyan-300 font-mono text-[10px] uppercase">S-Tier Queued (90–100%)</div>
            <div className="text-2xl font-extrabold text-cyan-300 mt-1">{summary.queuedS}</div>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <div className="text-sky-300 font-mono text-[10px] uppercase">A-Tier Queued (80–89%)</div>
            <div className="text-2xl font-extrabold text-sky-300 mt-1">{summary.queuedA}</div>
          </div>
          <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-3">
            <div className="text-amber-300 font-mono text-[10px] uppercase">Hold Tier (70–79%)</div>
            <div className="text-2xl font-extrabold text-amber-300 mt-1">{summary.holdLowest}</div>
          </div>
        </div>

        {/* Per-brand Posted Progress */}
        {brandRows.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {brandRows.slice(0, 15).map((b) => {
              const pct = b.total > 0 ? Math.round((b.posted / b.total) * 100) : 0;
              return (
                <button
                  key={b.brandId}
                  type="button"
                  onClick={() => setBrandFilter((cur) => (cur === b.brandId ? 'all' : b.brandId))}
                  className={`rounded-xl p-2.5 text-left border transition cursor-pointer ${
                    brandFilter === b.brandId
                      ? 'bg-cyan-500/15 border-cyan-400'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex justify-between text-[11px] font-bold text-white">
                    <span className="truncate">{b.brandName}</span>
                    <span className="font-mono text-emerald-300">{b.posted}/{b.total}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 mt-1.5 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400" style={{ width: `${Math.max(b.posted > 0 ? 4 : 0, pct)}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Filter Toolbar */}
      <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Filter className="w-4 h-4 text-cyan-300" />
          {[
            { id: 'all', label: 'All Items' },
            { id: 'posted', label: `Posted (${summary.posted})` },
            { id: 'queued', label: `Unposted / Queued (${summary.queuedS + summary.queuedA + summary.holdLowest})` },
            { id: 'archived', label: `Archived (${summary.archived})` },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id)}
              className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                statusFilter === s.id ? 'bg-cyan-500 text-slate-950 border-cyan-300' : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              {s.label}
            </button>
          ))}

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200"
          >
            <option value="all">All Tiers</option>
            <option value="90-100">S-Tier (90–100%)</option>
            <option value="80-89">A-Tier (80–89%)</option>
            <option value="70-79">Hold Tier (70–79%)</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200"
          >
            <option value="score_desc">Highest Score</option>
            <option value="recent_posted">Recently Posted</option>
            <option value="views_desc">Most Views</option>
            <option value="newest">Newest Added</option>
          </select>

          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, brand, category, tag..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          {brandFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setBrandFilter('all')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-cyan-200 font-mono text-[11px] cursor-pointer"
            >
              Clear brand
            </button>
          )}
        </div>

        <div className="text-[11px] font-mono text-slate-400">
          Showing {items.length} of {totalFiltered} matching items {isAdmin ? '' : '• Read-only demo view (Admin required to organize SentAIent items)'}
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-cyan-200 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading content library from Supabase...
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs">No matching content library items found.</div>
        ) : (
          <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold ${STATUS_BADGES[item.publishStatus] || STATUS_BADGES.queued}`}>
                      {STATUS_LABELS[item.publishStatus] || item.publishStatus}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 font-mono text-[10px]">
                      {item.grade} ({item.score}%)
                    </span>
                    <span className="font-bold text-white">{item.brandName}</span>
                    {item.category && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 text-[10px] font-mono inline-flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" /> {item.category}
                      </span>
                    )}
                    {item.publishedAt && (
                      <span className="text-[10px] font-mono text-emerald-300 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {new Date(item.publishedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="text-slate-100 font-medium truncate">{item.title}</div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    {item.views > 0 && (
                      <span className="inline-flex items-center gap-1 text-cyan-300 font-mono">
                        <Eye className="w-3 h-3" /> {item.views.toLocaleString()} views
                      </span>
                    )}
                    {item.engagementRate > 0 && (
                      <span className="text-emerald-300 font-mono">{item.engagementRate}% eng</span>
                    )}
                    {(item.liveUrls || []).filter((l) => l.url).map((l, i) => (
                      <a
                        key={`${l.platform}_${i}`}
                        href={l.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-300 hover:underline inline-flex items-center gap-0.5 font-mono"
                      >
                        {l.platform} <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ))}
                  </div>
                </div>

                {isAdmin ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.publishStatus !== 'posted' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleMetaUpdate(item, { status: 'published' })}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Mark Posted
                      </button>
                    )}
                    {item.publishStatus === 'posted' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleMetaUpdate(item, { status: 'ready_to_publish' })}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/25 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Re-Queue
                      </button>
                    )}
                    {item.publishStatus !== 'archived' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleMetaUpdate(item, { status: 'archived' })}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Archive className="w-3 h-3" /> Archive
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-[10px] font-mono text-slate-500 inline-flex items-center gap-1 shrink-0">
                    <Lock className="w-3 h-3" /> Admin Only
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
