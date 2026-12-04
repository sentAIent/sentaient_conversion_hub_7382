import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Trophy,
  DollarSign,
  Layers,
  Download,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building2,
  Sparkles,
  RefreshCw,
  ArrowUpDown,
  Search,
  ExternalLink,
  Users,
  Check,
  Sliders,
  Copy,
} from 'lucide-react';
import { useDynamicPaneHeight } from '../hooks/useDynamicPaneHeight';

function computeMonthlyTco(formula, seats, includeOverages) {
  if (!formula) return 0;
  if (formula.tierStepped) {
    if (seats <= 1) return Number(formula.proMonthly) || 0;
    if (seats <= 5) return Number(formula.premiumMonthly) || 0;
    if (seats <= 20) return Number(formula.enterpriseMonthly) || 0;
    const extra = (seats - 20) * (Number(formula.extraSeatAbove20) || 10);
    return Math.round(((Number(formula.enterpriseMonthly) || 0) + extra) * 100) / 100;
  }
  const effSeats = Math.max(seats, formula.minSeats || 1);
  const base = Number(formula.baseMonthly) || 0;
  const perSeat = Number(formula.perSeatMonthly) || 0;
  const overage = includeOverages ? Number(formula.overagePerSeat) || 0 : 0;
  const billableSeats = base > 0 && (formula.minSeats || 1) === 1 ? Math.max(0, effSeats - 1) : effSeats;
  return Math.round((base + billableSeats * perSeat + effSeats * overage) * 100) / 100;
}

function FeatureBadge({ status }) {
  switch (status) {
    case 'full':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
          <Check size={11} /> Full
        </span>
      );
    case 'addon':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-semibold">
          $ Add-On
        </span>
      );
    case 'enterprise':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[11px] font-semibold">
          Ent. Only
        </span>
      );
    case 'partial':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[11px] font-semibold">
          ◐ Partial
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-400 border border-slate-700/70 text-[11px]">
          ✕ None
        </span>
      );
  }
}

export default function CompetitiveAnalysisView({ initialAppId = 'matrix', onOpenStripeStudio }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncingLiveCode, setSyncingLiveCode] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState(initialAppId || 'matrix');
  const [globalMode, setGlobalMode] = useState('vertical'); // 'vertical' | 'portfolio_grid'
  const [detailTab, setDetailTab] = useState('all'); // 'all' | 'pricing' | 'features' | 'battlecards'
  const [copiedKey, setCopiedKey] = useState(null);
  const rightPaneRef = useRef(null);
  const splitPaneRef = useRef(null);
  const [featureFilter, setFeatureFilter] = useState('all'); // 'all' | 'Category SOTA Capability' | 'Platform & Monetization Moat'
  const [seatCount, setSeatCount] = useState(5);
  const [includeOverages, setIncludeOverages] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'price_desc' | 'price_asc' | 'alpha' | 'savings_desc'

  // Inline Our Price Quick-Edit (supports Pro, Premium, Enterprise & Bundle SKUs)
  const [editingSkuKey, setEditingSkuKey] = useState(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);

  // Add Custom Competitor Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newComp, setNewComp] = useState({
    name: '',
    tagline: '',
    website: '',
    billingModel: 'Per-Seat Subscription',
    perSeatMonthly: '49',
    baseMonthly: '0',
    overagePerSeat: '10',
    quota: 'Standard monthly quota',
    strengths: '',
    weaknesses: '',
    winWedge: '',
  });
  const [banner, setBanner] = useState(null);
  const splitPaneStyle = useDynamicPaneHeight(
    splitPaneRef,
    { breakpoint: 1280, minHeight: 380, bottomGap: 24 },
    [globalMode, selectedAppId, banner, showAddModal]
  );

  const fetchReport = async (live = false) => {
    if (live) setSyncingLiveCode(true);
    else setLoading(true);
    try {
      const res = await fetch(`/api/matrix/competitive-analysis${live ? '?live=1' : ''}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setReport(json);
      if (live) {
        setBanner({ type: 'success', text: 'Synced live codebase readiness checks into all 15 competitive feature matrices.' });
      }
    } catch (err) {
      setBanner({ type: 'error', text: `Failed to load competitive intelligence: ${err.message}` });
    } finally {
      setLoading(false);
      setSyncingLiveCode(false);
    }
  };

  useEffect(() => {
    fetchReport(false);
  }, []);

  useEffect(() => {
    if (initialAppId) setSelectedAppId(initialAppId);
  }, [initialAppId]);

  const verticalsWithSavings = useMemo(() => {
    if (!report?.verticals) return [];
    return report.verticals.map((v) => {
      const ourMo = computeMonthlyTco(v.ourTcoModel, seatCount, includeOverages);
      const compCosts = v.competitors.map((c) => computeMonthlyTco(c.tcoFormula, seatCount, includeOverages));
      const avgCompMo = compCosts.length > 0 ? compCosts.reduce((a, b) => a + b, 0) / compCosts.length : ourMo;
      const maxCompMo = compCosts.length > 0 ? Math.max(...compCosts) : ourMo;
      const savingsPct = avgCompMo > 0 ? Math.round(((avgCompMo - ourMo) / avgCompMo) * 100) : 0;
      return {
        ...v,
        ourTeamMo: ourMo,
        avgCompMo: Math.round(avgCompMo),
        maxCompMo: Math.round(maxCompMo),
        savingsPct,
      };
    });
  }, [report, seatCount, includeOverages]);

  const sortedVerticals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = verticalsWithSavings.filter((v) => {
      if (!q) return true;
      return (
        v.shortName.toLowerCase().includes(q) ||
        v.spaceTitle.toLowerCase().includes(q) ||
        v.competitors.some((c) => c.name.toLowerCase().includes(q))
      );
    });
    const arr = [...filtered];
    if (sortBy === 'price_desc') arr.sort((a, b) => b.proMonthlyPrice - a.proMonthlyPrice);
    else if (sortBy === 'price_asc') arr.sort((a, b) => a.proMonthlyPrice - b.proMonthlyPrice);
    else if (sortBy === 'alpha') arr.sort((a, b) => a.shortName.localeCompare(b.shortName));
    else if (sortBy === 'savings_desc') arr.sort((a, b) => b.savingsPct - a.savingsPct);
    return arr;
  }, [verticalsWithSavings, searchQuery, sortBy]);

  const activeVertical = useMemo(() => {
    return (
      verticalsWithSavings.find((v) => v.id === selectedAppId) ||
      sortedVerticals[0] ||
      verticalsWithSavings[0] ||
      null
    );
  }, [verticalsWithSavings, sortedVerticals, selectedAppId]);

  const handleSaveOurPrice = async (e, skuKeyOverride = null) => {
    e.preventDefault();
    const targetKey = skuKeyOverride || editingSkuKey || activeVertical?.skuKey;
    if (!targetKey) return;
    const val = Number(draftPrice);
    if (!Number.isFinite(val) || val <= 0) return;
    setSavingPrice(true);
    try {
      const res = await fetch('/api/matrix/stripe/update-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: targetKey,
          price: val,
          mode: 'subscription',
          interval: 'month',
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setEditingSkuKey(null);
      await fetchReport(false);
      setBanner({
        type: 'success',
        text: `Updated SKU "${targetKey}" to $${val}/mo in Stripe Catalog & recalculated all TCO and bundle savings.`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setSavingPrice(false);
    }
  };

  const handleAddCompetitor = async (e) => {
    e.preventDefault();
    if (!activeVertical || !newComp.name.trim()) return;
    try {
      const res = await fetch('/api/matrix/competitive-analysis/add-competitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId: activeVertical.id,
          competitor: {
            ...newComp,
            strengths: newComp.strengths ? newComp.strengths.split(';').map((s) => s.trim()).filter(Boolean) : ['Category incumbent'],
            weaknesses: newComp.weaknesses ? newComp.weaknesses.split(';').map((s) => s.trim()).filter(Boolean) : ['Higher per-seat TCO'],
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to add competitor');
      setReport(json.report);
      setShowAddModal(false);
      setNewComp({
        name: '',
        tagline: '',
        website: '',
        billingModel: 'Per-Seat Subscription',
        perSeatMonthly: '49',
        baseMonthly: '0',
        overagePerSeat: '10',
        quota: 'Standard monthly quota',
        strengths: '',
        weaknesses: '',
        winWedge: '',
      });
      setBanner({ type: 'success', text: `Added ${json.created.name} to ${activeVertical.shortName} competitive matrix.` });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const copyWithFeedback = async (key, text) => {
    if (!text) return;
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2000);
    } catch {}
  };

  const buildBattlecardMarkdown = () => {
    if (!activeVertical) return '';
    const lines = [
      `# ${activeVertical.appName} — Competitive Pricing & Feature Intelligence`,
      `**Market Space**: ${activeVertical.spaceTitle}`,
      `**Our Pro Pricing**: $${activeVertical.proMonthlyPrice}/mo | **Feature Coverage**: ${activeVertical.ourFeatureScorePct}%`,
      '',
      `> ${activeVertical.marketSummary}`,
      '',
      `## 1. ${seatCount}-Seat Team TCO Comparison (${includeOverages ? 'Including Typical Overages' : 'Base Plan Only'})`,
      '| Vendor | Billing Model | Est. Monthly TCO | Est. Annual TCO | vs. sentAIent |',
      '|---|---|---|---|---|',
      `| **${activeVertical.shortName} (Ours)** | Predictable Pro + Optional Seats | **$${activeVertical.ourTeamMo}/mo** | **$${Math.round(activeVertical.ourTeamMo * 12)}/yr** | Baseline |`,
      ...activeVertical.competitors.map((c) => {
        const mo = computeMonthlyTco(c.tcoFormula, seatCount, includeOverages);
        const diff = Math.round((mo - activeVertical.ourTeamMo) * 12);
        return `| ${c.name} | ${c.billingModel} | $${mo}/mo | $${Math.round(mo * 12)}/yr | ${diff >= 0 ? `+$${diff.toLocaleString()}/yr more expensive` : `$${Math.abs(diff).toLocaleString()}/yr cheaper`} |`;
      }),
      '',
      '## 2. Complete Competitor Pricing Tiers',
    ];

    for (const c of activeVertical.competitors) {
      lines.push(`### ${c.name} (${c.website}) — ${c.scale}`);
      lines.push(`- **Billing Model**: ${c.billingModel}`);
      for (const t of c.tiers) {
        lines.push(`  - **${t.name}**: **${t.price}** (${t.cadence}) — ${t.quota}${t.notes ? ` *(${t.notes})*` : ''}`);
      }
      lines.push(`- **Strengths**: ${c.strengths.join('; ')}`);
      lines.push(`- **Weaknesses**: ${c.weaknesses.join('; ')}`);
      lines.push(`- **How We Win**: ${c.winWedge}`);
      lines.push('');
    }

    lines.push('## 3. Feature-by-Feature Matrix');
    const header = ['Capability', activeVertical.shortName, ...activeVertical.competitors.map((c) => c.name)];
    lines.push(`| ${header.join(' | ')} |`);
    lines.push(`| ${header.map(() => '---').join(' | ')} |`);
    for (const row of activeVertical.featureRows) {
      const cells = [
        row.label,
        row.ourStatus.toUpperCase(),
        ...activeVertical.competitors.map((c) => (row.competitors[c.id] || 'none').toUpperCase()),
      ];
      lines.push(`| ${cells.join(' | ')} |`);
    }
    return lines.join('\n');
  };

  const exportVerticalBattlecardMd = () => {
    const md = buildBattlecardMarkdown();
    if (!md || !activeVertical) return;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeVertical.id}-competitive-battlecard.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildAllPricingCsv = () => {
    if (!report?.verticals) return '';
    const rows = [
      ['Vertical ID', 'Our App', 'Our Pro Price ($/mo)', 'Competitor', 'Website', 'Billing Model', 'Tier Name', 'Tier Price', 'Cadence', 'Included Quota', 'Gotchas / Notes'],
    ];
    for (const v of report.verticals) {
      for (const c of v.competitors) {
        for (const t of c.tiers) {
          rows.push([
            v.id,
            v.shortName,
            String(v.proMonthlyPrice),
            c.name,
            c.website || '',
            c.billingModel,
            t.name,
            t.price,
            t.cadence,
            t.quota,
            t.notes || '',
          ]);
        }
      }
    }
    return rows.map((r) => r.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')).join('\n');
  };

  const exportAllPricingCsv = () => {
    const csv = buildAllPricingCsv();
    if (!csv) return;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sentaient-15-verticals-competitor-pricing.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !report) {
    return (
      <div className="p-10 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center gap-3 text-cyan-400 font-mono text-sm">
        <RefreshCw size={18} className="animate-spin" />
        Loading 15-Vertical Competitive Pricing &amp; Feature Intelligence...
      </div>
    );
  }

  const visibleFeatures = (activeVertical?.featureRows || []).filter(
    (f) => featureFilter === 'all' || f.group === featureFilter
  );

  const maxBarCost = activeVertical
    ? Math.max(
        activeVertical.ourTeamMo,
        ...activeVertical.competitors.map((c) => computeMonthlyTco(c.tcoFormula, seatCount, includeOverages)),
        1
      )
    : 1;

  return (
    <div className="bg-slate-950/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-200">
      {/* Top Command Header */}
      <div className="p-4 sm:p-6 border-b border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Trophy size={18} />
            </span>
            <h2 className="text-base sm:text-xl font-bold text-white">
              Competitive Market, Pricing Tiers &amp; Feature Intelligence
            </h2>
            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              {report?.totalVerticals || 15} Spaces • {report?.totalTrackedCompetitors || 52} Rivals Tracked
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Full tier-by-tier pricing breakdown, hidden token/ACU overage math, live {seatCount}-seat TCO calculator, 16-capability feature matrix, and win playbooks across every sentAIent app space.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Global Mode Toggle */}
          <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setGlobalMode('vertical')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                globalMode === 'vertical' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Space Deep-Dive
            </button>
            <button
              type="button"
              onClick={() => setGlobalMode('portfolio_grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                globalMode === 'portfolio_grid' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              All 15 Spaces Pricing Table
            </button>
          </div>

          <button
            type="button"
            onClick={() => fetchReport(true)}
            disabled={syncingLiveCode}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={syncingLiveCode ? 'animate-spin' : ''} />
            {syncingLiveCode ? 'Verifying Code...' : 'Sync Live Code Checks'}
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-xs font-bold text-indigo-200 flex items-center gap-1.5"
          >
            <Plus size={13} />
            Track Rival
          </button>

          <button
            type="button"
            onClick={exportVerticalBattlecardMd}
            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-bold text-emerald-200 flex items-center gap-1.5"
          >
            <Download size={13} />
            Battlecard (.md)
          </button>
          <button
            type="button"
            onClick={() => copyWithFeedback('battlecard', buildBattlecardMarkdown())}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            {copiedKey === 'battlecard' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-cyan-400" />}
            {copiedKey === 'battlecard' ? 'Copied!' : 'Copy Battlecard'}
          </button>

          <button
            type="button"
            onClick={exportAllPricingCsv}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <Download size={13} />
            All Pricing (.csv)
          </button>
          <button
            type="button"
            onClick={() => copyWithFeedback('csv', buildAllPricingCsv())}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            {copiedKey === 'csv' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-cyan-400" />}
            {copiedKey === 'csv' ? 'Copied!' : 'Copy CSV'}
          </button>
        </div>
      </div>

      {/* Notification Banner */}
      {banner && (
        <div
          className={`mx-4 sm:mx-6 mt-4 p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            banner.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Add Custom Competitor Drawer */}
      {showAddModal && activeVertical && (
        <form
          onSubmit={handleAddCompetitor}
          className="m-4 sm:m-6 p-4 rounded-xl bg-slate-900/95 border border-indigo-500/40 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300 font-mono">
              Add Custom Competitor to {activeVertical.shortName} ({activeVertical.spaceTitle})
            </h3>
            <button type="button" onClick={() => setShowAddModal(false)} className="text-xs text-slate-400 hover:text-white">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <input
              required
              placeholder="Competitor Name (e.g. Replit Agent)"
              value={newComp.name}
              onChange={(e) => setNewComp({ ...newComp, name: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <input
              placeholder="Website (e.g. replit.com)"
              value={newComp.website}
              onChange={(e) => setNewComp({ ...newComp, website: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <input
              placeholder="Billing Model (e.g. Per-Seat + Compute)"
              value={newComp.billingModel}
              onChange={(e) => setNewComp({ ...newComp, billingModel: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <input
              type="number"
              placeholder="Per-Seat $/mo (e.g. 25)"
              value={newComp.perSeatMonthly}
              onChange={(e) => setNewComp({ ...newComp, perSeatMonthly: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
            />
            <input
              placeholder="Tagline / Positioning"
              value={newComp.tagline}
              onChange={(e) => setNewComp({ ...newComp, tagline: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white sm:col-span-2"
            />
            <input
              placeholder="Included Quota / Credits"
              value={newComp.quota}
              onChange={(e) => setNewComp({ ...newComp, quota: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <input
              type="number"
              placeholder="Est. Overage $/seat/mo"
              value={newComp.overagePerSeat}
              onChange={(e) => setNewComp({ ...newComp, overagePerSeat: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
            />
            <input
              placeholder="Strengths (semicolon-separated)"
              value={newComp.strengths}
              onChange={(e) => setNewComp({ ...newComp, strengths: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white sm:col-span-2"
            />
            <input
              placeholder="How We Win Wedge"
              value={newComp.winWedge}
              onChange={(e) => setNewComp({ ...newComp, winWedge: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white sm:col-span-2"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white">
              Save Competitor to Matrix
            </button>
          </div>
        </form>
      )}

      {/* Global TCO Seat & Overage Control Strip */}
      <div className="px-4 sm:px-6 py-3 bg-slate-900/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Users size={14} className="text-cyan-400" />
            Simulated Team / Usage Scale:
          </span>
          {[1, 5, 10, 25, 50, 100].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSeatCount(n)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                seatCount === n
                  ? 'bg-cyan-600 text-white shadow'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {n === 1 ? '1 Solo' : `${n} Seats`}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeOverages}
            onChange={(e) => setIncludeOverages(e.target.checked)}
            className="h-4 w-4 rounded accent-cyan-500"
          />
          <span>Include realistic token / ACU / resolution / node overages</span>
        </label>
      </div>

      {/* MODE A: ALL-15 PORTFOLIO PRICING OVERVIEW TABLE */}
      {globalMode === 'portfolio_grid' ? (
        <div className="p-4 sm:p-6 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-3 px-3">sentAIent App</th>
                <th className="py-3 px-3">Pro (1 Seat)</th>
                <th className="py-3 px-3">Premium (5 Seats)</th>
                <th className="py-3 px-3">Enterprise</th>
                <th className="py-3 px-3">Bundle 1 (2–3 Apps)</th>
                <th className="py-3 px-3">Bundle 2 (3–4 Apps)</th>
                <th className="py-3 px-3">Rival Avg ({seatCount}-Seat)</th>
                <th className="py-3 px-3">TCO Savings</th>
                <th className="py-3 px-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {sortedVerticals.map((v) => {
                const b1 = v.ourBundles?.[0];
                const b2 = v.ourBundles?.[1];
                return (
                <tr key={v.id} className="hover:bg-slate-900/60">
                  <td className="py-3 px-3">
                    <div className="font-bold text-white whitespace-nowrap">{v.shortName}</div>
                    <div className="text-[10px] text-slate-400 line-clamp-1">{v.spaceTitle}</div>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-cyan-300">${v.proMonthlyPrice}/mo</td>
                  <td className="py-3 px-3 font-mono font-bold text-sky-300">${v.premiumMonthlyPrice}/mo</td>
                  <td className="py-3 px-3 font-mono font-bold text-purple-300">${v.enterpriseMonthlyPrice}/mo</td>
                  <td className="py-3 px-3 font-mono text-indigo-300">
                    {b1 ? `$${b1.rawPrice}/mo (${b1.appCount} apps)` : '—'}
                  </td>
                  <td className="py-3 px-3 font-mono text-indigo-200">
                    {b2 ? `$${b2.rawPrice}/mo (${b2.appCount} apps)` : '—'}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">${v.avgCompMo.toLocaleString()}/mo</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono font-bold text-[11px] ${
                        v.savingsPct > 0
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      }`}
                    >
                      {v.savingsPct > 0 ? `Save ${v.savingsPct}%` : 'Value Leader'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => {
                        setSelectedAppId(v.id);
                        setGlobalMode('vertical');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-[11px] whitespace-nowrap"
                    >
                      Inspect →
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* MODE B: SPLIT-PANE INDEPENDENT SCROLLING (LEFT APPS RAIL + RIGHT SPACE DEEP-DIVE) */
        <div
          ref={splitPaneRef}
          style={splitPaneStyle}
          className="grid grid-cols-1 xl:grid-cols-12 xl:overflow-hidden"
        >
          {/* Independent Left Apps / Spaces Rail */}
          <aside className="xl:col-span-3 border-b xl:border-b-0 xl:border-r border-slate-800 bg-slate-950/80 xl:h-full xl:min-h-0 flex flex-col overflow-hidden">
            <div className="p-3.5 border-b border-slate-800 space-y-2.5 shrink-0">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-2.5 text-slate-500" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search app or rival (e.g. Cursor, Harvey)..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                  <ArrowUpDown size={11} /> Sort:
                </span>
                <select
                  aria-label="Sort Market Spaces"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="flex-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-200 font-mono"
                >
                  <option value="default">Default Portfolio Order</option>
                  <option value="savings_desc">Highest Buyer Savings %</option>
                  <option value="price_desc">Our Price: High → Low</option>
                  <option value="price_asc">Our Price: Low → High</option>
                  <option value="alpha">Alphabetical (A → Z)</option>
                </select>
              </div>
            </div>

            <div
              className="flex-1 overflow-y-auto overscroll-contain p-2.5 space-y-1.5 max-h-[min(42dvh,360px)] xl:max-h-none"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#334155 #020617' }}
            >
              {sortedVerticals.map((v) => {
                const active = activeVertical?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedAppId(v.id);
                      setEditingSkuKey(null);
                      rightPaneRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-500/50 shadow-md shadow-cyan-950/40'
                        : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-white truncate">{v.shortName}</span>
                      <span className="text-[11px] font-mono font-bold text-cyan-300 shrink-0">
                        ${v.proMonthlyPrice}/mo
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{v.spaceTitle}</div>
                    <div className="flex items-center justify-between gap-2 mt-2 text-[10px] font-mono">
                      <span className="text-slate-400">{v.competitorCount} top rivals</span>
                      {v.savingsPct > 0 ? (
                        <span className="text-emerald-400 font-semibold">{v.savingsPct}% cheaper TCO</span>
                      ) : (
                        <span className="text-amber-300">Feature leader</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Right Space Deep-Dive (Independent Scrollbar) */}
          {activeVertical && (
            <div
              ref={rightPaneRef}
              className="xl:col-span-9 xl:h-full xl:min-h-0 xl:overflow-y-auto p-4 sm:p-6 pb-16 space-y-6 min-w-0 [scrollbar-width:thin] [scrollbar-color:#334155_#020617] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-track]:bg-slate-950 [&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-cyan-500/60"
            >
              {/* Space Executive Summary Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
                      {activeVertical.spaceTitle}
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-white">{activeVertical.appName}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
                      {activeVertical.marketSummary}
                    </p>
                  </div>

                  {/* Live Single-App Ladder Summary Box */}
                  <div className="shrink-0 p-3.5 rounded-xl bg-slate-950 border border-cyan-500/30 min-w-[265px] space-y-2.5">
                    <div className="text-[10px] font-mono uppercase text-slate-400">
                      Our Single-App Pricing Ladder
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                        <div className="text-[9px] font-mono text-cyan-400 uppercase">Pro</div>
                        <div className="text-sm font-bold font-mono text-white">${activeVertical.proMonthlyPrice}</div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-900 border border-sky-500/30">
                        <div className="text-[9px] font-mono text-sky-400 uppercase">Premium</div>
                        <div className="text-sm font-bold font-mono text-white">${activeVertical.premiumMonthlyPrice}</div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-900 border border-purple-500/30">
                        <div className="text-[9px] font-mono text-purple-400 uppercase">Ent.</div>
                        <div className="text-sm font-bold font-mono text-white">${activeVertical.enterpriseMonthlyPrice}</div>
                      </div>
                    </div>

                    {onOpenStripeStudio && (
                      <button
                        type="button"
                        onClick={onOpenStripeStudio}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-[11px] font-semibold text-indigo-200 flex items-center justify-center gap-1.5"
                      >
                        <DollarSign size={12} /> Manage All SKUs in Stripe Studio
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/25 text-xs text-emerald-200 flex items-start gap-2">
                  <Sparkles size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Positioning Wedge:</strong> {activeVertical.ourTeamNote}
                  </span>
                </div>
              </div>

              {/* Sub-Tab Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'all', label: 'Complete Analysis (All Sections)' },
                    { id: 'pricing', label: `All Pricing Tiers (${activeVertical.competitors.length + 1} Vendors)` },
                    { id: 'features', label: `Feature Matrix (${activeVertical.featureRows.length} Checks)` },
                    { id: 'battlecards', label: 'Strengths, Weaknesses & Win Playbooks' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDetailTab(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        detailTab === t.id
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Visual TCO Comparison Bars */}
              {(detailTab === 'all' || detailTab === 'pricing') && (
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 font-mono">
                      Real-World {seatCount}-Seat Monthly &amp; Annual TCO Comparison
                    </h4>
                    <span className="text-[11px] font-mono text-slate-400">
                      {includeOverages ? 'Includes typical token / ACU / resolution overages & seat floors' : 'Base advertised tier only'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {/* Our App Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                          ★ {activeVertical.shortName} (sentAIent)
                        </span>
                        <span className="font-mono font-bold text-emerald-300">
                          ${activeVertical.ourTeamMo.toLocaleString()}/mo (${Math.round(activeVertical.ourTeamMo * 12).toLocaleString()}/yr)
                        </span>
                      </div>
                      <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-emerald-500/30">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full"
                          style={{ width: `${Math.max(4, Math.min(100, (activeVertical.ourTeamMo / maxBarCost) * 100))}%` }}
                        />
                      </div>
                    </div>

                    {/* Competitor Bars */}
                    {activeVertical.competitors.map((c) => {
                      const mo = computeMonthlyTco(c.tcoFormula, seatCount, includeOverages);
                      const yrDiff = Math.round((mo - activeVertical.ourTeamMo) * 12);
                      return (
                        <div key={c.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-semibold text-slate-200 truncate">
                              {c.name}{' '}
                              {c.tcoFormula?.minSeats > seatCount && (
                                <span className="text-[10px] font-mono text-amber-300">
                                  ({c.tcoFormula.minSeats}-seat contract floor)
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-slate-300 shrink-0">
                              ${mo.toLocaleString()}/mo (${Math.round(mo * 12).toLocaleString()}/yr)
                              {yrDiff > 0 && (
                                <span className="ml-2 text-rose-400 text-[11px]">
                                  +${yrDiff.toLocaleString()}/yr more
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                            <div
                              className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full"
                              style={{ width: `${Math.max(4, Math.min(100, (mo / maxBarCost) * 100))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SECTION 1: ALL PRICING OPTIONS & PACKAGING TIERS */}
              {(detailTab === 'all' || detailTab === 'pricing') && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                    1. Complete Pricing Tiers, Quotas &amp; Overage Breakdown
                  </h4>

                  {/* ROW 1: Single-App Standalone Plans (Free -> Pro -> Premium -> Enterprise) */}
                  <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/40 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-sm text-emerald-300">
                        ★ {activeVertical.shortName} — Single-App Standalone Plans (Free → Pro → Premium → Enterprise)
                      </div>
                      <span className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/30">
                        Single-App Tiers • Zero Surprise Overage Tax
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                      {activeVertical.ourTiers.map((t, idx) => {
                        const isEditingThis = Boolean(t.skuKey && editingSkuKey === t.skuKey);
                        return (
                          <div key={idx} className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                                  {t.tierBadge || `TIER ${idx + 1}`}
                                </span>
                                {t.skuKey && !isEditingThis && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDraftPrice(String(t.rawPrice));
                                      setEditingSkuKey(t.skuKey);
                                    }}
                                    className="text-[10px] font-semibold text-slate-400 hover:text-cyan-300 flex items-center gap-1"
                                  >
                                    <Sliders size={10} /> Edit
                                  </button>
                                )}
                              </div>
                              <div className="text-xs font-bold text-white">{t.name}</div>
                              {isEditingThis ? (
                                <form onSubmit={(e) => handleSaveOurPrice(e, t.skuKey)} className="flex items-center gap-1.5 pt-0.5">
                                  <span className="text-xs font-mono text-slate-400">$</span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={draftPrice}
                                    onChange={(e) => setDraftPrice(e.target.value)}
                                    className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-cyan-500 text-xs font-mono text-white"
                                  />
                                  <button type="submit" disabled={savingPrice} className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-bold">
                                    Save
                                  </button>
                                  <button type="button" onClick={() => setEditingSkuKey(null)} className="text-xs text-slate-400">
                                    ✕
                                  </button>
                                </form>
                              ) : (
                                <div className="text-base font-bold font-mono text-cyan-300">
                                  {t.price || t.priceDisplay}
                                </div>
                              )}
                              <div className="text-[11px] font-mono text-slate-400">{t.cadence}</div>
                              <p className="text-[11px] text-slate-300 leading-snug pt-1">{t.quota}</p>
                            </div>
                            {t.notes && <p className="text-[10px] text-emerald-400/90 font-mono pt-1">{t.notes}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ROW 2 (SEPARATE ROW UNDERNEATH): Multi-App Passport Bundles (2–3 Apps & 3–4 Apps) */}
                  {activeVertical.ourBundles?.length > 0 && (
                    <div className="p-4 rounded-2xl bg-indigo-950/25 border border-indigo-500/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-sm text-indigo-200 flex items-center gap-2">
                          <Layers size={15} className="text-indigo-400" />
                          <span>Optional Multi-App Passport Bundles (2–3 App Core Pair &amp; 3–4 App Workflow Suite)</span>
                        </div>
                        <span className="text-[11px] font-mono text-indigo-200 bg-indigo-500/15 px-2.5 py-0.5 rounded border border-indigo-500/30">
                          Unified SSO • Shared Memory &amp; Credits
                        </span>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                        {activeVertical.ourBundles.map((b) => {
                          const isEditingBundle = editingSkuKey === b.skuKey;
                          return (
                            <div key={b.skuKey} className="p-4 rounded-xl bg-slate-950/90 border border-indigo-500/30 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                  {b.optionLabel} ({b.appCount} Apps)
                                </span>
                                <div className="flex items-center gap-2">
                                  {b.savingsPct > 0 && (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                      Save {b.savingsPct}% vs. Separate (${b.standaloneSum}/mo)
                                    </span>
                                  )}
                                  {!isEditingBundle && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDraftPrice(String(b.rawPrice));
                                        setEditingSkuKey(b.skuKey);
                                      }}
                                      className="text-[10px] font-semibold text-slate-400 hover:text-indigo-300 flex items-center gap-1"
                                    >
                                      <Sliders size={10} /> Edit
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="text-sm font-bold text-white">{b.name}</div>
                                {isEditingBundle ? (
                                  <form onSubmit={(e) => handleSaveOurPrice(e, b.skuKey)} className="flex items-center gap-1.5">
                                    <span className="text-xs font-mono text-slate-400">$</span>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={draftPrice}
                                      onChange={(e) => setDraftPrice(e.target.value)}
                                      className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-indigo-400 text-xs font-mono text-white"
                                    />
                                    <button type="submit" disabled={savingPrice} className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-bold">
                                      Save
                                    </button>
                                    <button type="button" onClick={() => setEditingSkuKey(null)} className="text-xs text-slate-400">
                                      ✕
                                    </button>
                                  </form>
                                ) : (
                                  <div className="flex items-baseline gap-2">
                                    {b.standaloneSum > b.rawPrice && (
                                      <span className="text-xs font-mono text-slate-500 line-through">
                                        ${b.standaloneSum}/mo
                                      </span>
                                    )}
                                    <span className="text-lg font-bold font-mono text-indigo-300">{b.price}</span>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-mono uppercase text-slate-400">Included Apps:</span>
                                {b.includedApps.map((appName, i) => (
                                  <span
                                    key={i}
                                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-900 border border-indigo-500/30 text-slate-100"
                                  >
                                    {appName}
                                  </span>
                                ))}
                              </div>

                              <p className="text-[11px] text-slate-300 leading-snug">{b.quota}</p>
                              <div className="text-[10px] font-mono text-slate-400">
                                {b.cadence} • SKU: {b.skuKey}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Every Competitor's Full Tier Table */}
                  <div className="space-y-4">
                    {activeVertical.competitors.map((comp) => (
                      <div key={comp.id} className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
                        <div className="p-4 bg-slate-900/90 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h5 className="text-sm font-bold text-white">{comp.name}</h5>
                              {comp.website && (
                                <span className="text-[11px] font-mono text-cyan-400">({comp.website})</span>
                              )}
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                {comp.scale}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">{comp.tagline}</p>
                          </div>
                          <div className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0">
                            Model: {comp.billingModel}
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-800/80 text-[10px] font-mono uppercase text-slate-400 bg-slate-950/50">
                                <th className="py-2.5 px-4 w-44">Tier / Plan</th>
                                <th className="py-2.5 px-4 w-44">Advertised Price</th>
                                <th className="py-2.5 px-4 w-48">Billing &amp; Terms</th>
                                <th className="py-2.5 px-4">Included Seats, Credits &amp; Features</th>
                                <th className="py-2.5 px-4">Limits, Overages &amp; Fine Print</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {comp.tiers.map((tier, idx) => (
                                <tr key={idx} className="hover:bg-slate-900/40">
                                  <td className="py-2.5 px-4 font-bold text-slate-100">{tier.name}</td>
                                  <td className="py-2.5 px-4 font-mono font-bold text-amber-300">{tier.price}</td>
                                  <td className="py-2.5 px-4 text-slate-300">{tier.cadence}</td>
                                  <td className="py-2.5 px-4 text-slate-200">{tier.quota}</td>
                                  <td className="py-2.5 px-4 text-rose-300/90">{tier.notes || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 2: SIDE-BY-SIDE 16-CAPABILITY FEATURE MATRIX */}
              {(detailTab === 'all' || detailTab === 'features') && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 font-mono">
                      2. Head-to-Head SOTA Feature &amp; Platform Moat Matrix
                    </h4>
                    <div className="flex items-center gap-1.5">
                      {['all', 'Category SOTA Capability', 'Platform & Monetization Moat'].map((grp) => (
                        <button
                          key={grp}
                          type="button"
                          onClick={() => setFeatureFilter(grp)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                            featureFilter === grp
                              ? 'bg-cyan-600 text-white'
                              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                          }`}
                        >
                          {grp === 'all' ? 'All 16 Capabilities' : grp}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 overflow-x-auto bg-slate-900/40">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-950 text-[11px] font-mono">
                          <th className="py-3 px-4 min-w-[250px] text-slate-300">Capability / SOTA Standard</th>
                          <th className="py-3 px-4 bg-emerald-950/40 text-emerald-300 font-bold border-x border-emerald-500/20 whitespace-nowrap">
                            ★ {activeVertical.shortName} ({activeVertical.ourFeatureScorePct}%)
                          </th>
                          {activeVertical.competitors.map((c) => (
                            <th key={c.id} className="py-3 px-4 text-slate-200 whitespace-nowrap">
                              {c.name.split(' (')[0]} ({c.featureScorePct}%)
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {visibleFeatures.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-900/70">
                            <td className="py-2.5 px-4">
                              <div className="font-semibold text-slate-100 leading-snug">{row.label}</div>
                              <div className="text-[10px] font-mono text-slate-500">{row.group}</div>
                            </td>
                            <td className="py-2.5 px-4 bg-emerald-950/20 border-x border-emerald-500/15">
                              <FeatureBadge status={row.ourStatus} />
                            </td>
                            {activeVertical.competitors.map((c) => (
                              <td key={c.id} className="py-2.5 px-4">
                                <FeatureBadge status={row.competitors[c.id]} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SECTION 3: STRATEGIC BATTLECARDS & WIN PLAYBOOKS */}
              {(detailTab === 'all' || detailTab === 'battlecards') && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 font-mono">
                    3. Competitor Strengths, Blind Spots &amp; Sales Win Playbooks
                  </h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {activeVertical.competitors.map((comp) => (
                      <div key={comp.id} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 flex flex-col justify-between">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
                            <div>
                              <h5 className="font-bold text-sm text-white">{comp.name}</h5>
                              <p className="text-[11px] text-slate-400">{comp.scale}</p>
                            </div>
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                              Feature Score: {comp.featureScorePct}%
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="space-y-1">
                              <div className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                                Their Strengths
                              </div>
                              <ul className="space-y-1 text-slate-300">
                                {comp.strengths.map((s, i) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-emerald-400">+</span>
                                    <span>{s}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="space-y-1">
                              <div className="text-[10px] font-mono uppercase text-rose-400 font-bold">
                                Weaknesses / Buyer Pain
                              </div>
                              <ul className="space-y-1 text-slate-300">
                                {comp.weaknesses.map((w, i) => (
                                  <li key={i} className="flex items-start gap-1.5">
                                    <span className="text-rose-400">−</span>
                                    <span>{w}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-cyan-950/35 border border-cyan-500/30 text-xs text-cyan-100">
                          <span className="font-mono font-bold text-cyan-300 uppercase text-[10px] block mb-0.5">
                            How {activeVertical.shortName} Wins Against {comp.name.split(' (')[0]}:
                          </span>
                          {comp.winWedge}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
