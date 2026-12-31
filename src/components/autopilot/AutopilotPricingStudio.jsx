import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BadgeDollarSign,
  CheckCircle2,
  Copy,
  FlaskConical,
  History,
  KeyRound,
  Layers,
  Loader2,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  connectTenantStripe,
  fetchPricingState,
  managePricingExperiment,
  managePricingPromo,
  pullLiveFromStripe,
  rollbackPricingSku,
  runPricingOptimizer,
  syncCatalogToStripe,
  upsertPricingSku,
} from '../../services/pricingManagerApi';

const SUB_TABS = [
  { id: 'overview', label: 'Overview & Stripe', icon: ShieldCheck },
  { id: 'catalog', label: 'Catalog & Tiers', icon: Layers },
  { id: 'optimizer', label: 'AI Pricing Optimizer', icon: Sparkles },
  { id: 'promos', label: 'Sales & Promo Codes', icon: Tag },
  { id: 'experiments', label: 'A/B Tests & Audit', icon: FlaskConical },
];

const GROUP_LABELS = {
  all: 'All SKUs',
  apps: 'Apps — Pro',
  apps_premium: 'Apps — Premium',
  apps_enterprise: 'Apps — Enterprise',
  bundles: 'Bundles',
  stacks: 'Stacks',
  credits: 'Credits & Add-ons',
  consulting: 'Consulting',
  sphinx: 'Sphinx',
  custom: 'Custom',
  stripe_live: 'Stripe Live',
};

function formatMoney(amount, currency = 'usd') {
  const num = Number(amount || 0);
  const symbol = String(currency).toLowerCase() === 'eur' ? '€' : String(currency).toLowerCase() === 'gbp' ? '£' : '$';
  return `${symbol}${num % 1 === 0 ? num.toLocaleString() : num.toFixed(2)}`;
}

export default function AutopilotPricingStudio({ isAdmin = false }) {
  const [subTab, setSubTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [state, setState] = useState(null);

  const [groupFilter, setGroupFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Stripe Connect / Key form
  const [connMode, setConnMode] = useState('api_key');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [connectAccountInput, setConnectAccountInput] = useState('');
  const [businessNameInput, setBusinessNameInput] = useState('');

  // Dry-run sync preview
  const [syncPreview, setSyncPreview] = useState(null);

  // SKU editor modal/drawer
  const [editingSku, setEditingSku] = useState(null);

  // Optimizer report
  const [optimizerReport, setOptimizerReport] = useState(null);
  const [optimizerScope, setOptimizerScope] = useState('');

  // Promo form
  const [promoForm, setPromoForm] = useState({
    code: '',
    title: '',
    discountType: 'percent',
    percentOff: 20,
    amountOffDollars: 25,
    duration: 'once',
    durationInMonths: 3,
    maxRedemptions: '',
    startsAt: '',
    expiresAt: '',
    firstTimeOnly: false,
    syncToAutopilot: true,
  });

  // Experiment form
  const [expForm, setExpForm] = useState({
    skuKey: '',
    name: '',
    variantPrice: '',
    trafficSplit: 50,
  });

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPricingState({ tenantId: isAdmin ? 'sentaient' : null });
      setState(data);
    } catch (err) {
      setError(err?.message || 'Unable to load pricing state.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4500);
  };

  const catalogEntries = useMemo(() => {
    const entries = Object.entries(state?.catalog || {}).map(([key, sku]) => ({ ...sku, key }));
    return entries
      .filter((item) => {
        if (groupFilter !== 'all' && item.group !== groupFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            String(item.name || '').toLowerCase().includes(q) ||
            String(item.key || '').toLowerCase().includes(q) ||
            String(item.appId || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => String(a.group || '').localeCompare(String(b.group || '')) || Number(a.price) - Number(b.price));
  }, [state?.catalog, groupFilter, searchQuery]);

  const availableGroups = useMemo(() => {
    const s = new Set(['all']);
    Object.values(state?.catalog || {}).forEach((sku) => {
      if (sku?.group) s.add(sku.group);
    });
    return Array.from(s);
  }, [state?.catalog]);

  const activePromosCount = (state?.promotions || []).filter((p) => p.active && p.status === 'active').length;
  const activeExperimentsCount = (state?.experiments || []).filter((e) => e.status === 'active').length;
  const totalSkusCount = Object.keys(state?.catalog || {}).length;
  const healthScore = state?.optimizerSummary?.healthScore ?? 0;

  const handleConnect = async (e) => {
    e.preventDefault();
    setBusy('connect');
    setError('');
    try {
      const payload = connMode === 'connect'
        ? { mode: 'connect', stripeAccountId: connectAccountInput.trim(), businessName: businessNameInput.trim() }
        : { mode: 'api_key', apiKey: apiKeyInput.trim(), businessName: businessNameInput.trim() };
      await connectTenantStripe(payload, { tenantId: isAdmin ? 'sentaient' : null });
      setApiKeyInput('');
      await loadState();
      flash('Stripe account connected and encrypted securely.');
    } catch (err) {
      setError(err?.message || 'Stripe connection failed.');
    } finally {
      setBusy('');
    }
  };

  const handleSyncAll = async (dryRun) => {
    setBusy(dryRun ? 'sync_dry' : 'sync_live');
    setError('');
    try {
      const res = await syncCatalogToStripe({ dryRun, createPaymentLink: true }, { tenantId: isAdmin ? 'sentaient' : null });
      setSyncPreview(res);
      if (!dryRun) {
        await loadState();
        flash(`Synced ${res.count} SKUs to Stripe.`);
      } else {
        flash(`Dry-run complete: ${res.count} SKUs analyzed.`);
      }
    } catch (err) {
      setError(err?.message || 'Catalog sync failed.');
    } finally {
      setBusy('');
    }
  };

  const handlePullLive = async () => {
    setBusy('pull');
    setError('');
    try {
      const res = await pullLiveFromStripe({ tenantId: isAdmin ? 'sentaient' : null });
      await loadState();
      flash(`Imported ${res.importedProducts} active products from Stripe.`);
    } catch (err) {
      setError(err?.message || 'Failed to pull live products from Stripe.');
    } finally {
      setBusy('');
    }
  };

  const handleSaveSku = async (e) => {
    e.preventDefault();
    if (!editingSku?.skuKey) return;
    setBusy('save_sku');
    setError('');
    try {
      const res = await upsertPricingSku(
        {
          skuKey: editingSku.skuKey,
          sku: {
            name: editingSku.name,
            description: editingSku.description,
            group: editingSku.group,
            price: Number(editingSku.price),
            annualPrice: editingSku.annualPrice === '' ? null : Number(editingSku.annualPrice),
            mode: editingSku.mode,
            interval: editingSku.interval,
            credits: Number(editingSku.credits || 0),
          },
          createPaymentLink: true,
          archivePreviousPrice: true,
        },
        { tenantId: isAdmin ? 'sentaient' : null }
      );
      setEditingSku(null);
      await loadState();
      flash(
        res.syncedWithStripe
          ? `Saved & versioned ${res.skuKey} in Stripe${res.archivedPriceId ? ' (prior price archived)' : ''}.`
          : `Saved ${res.skuKey} locally — syncs to Stripe once STRIPE_SECRET_KEY is connected.`
      );
    } catch (err) {
      setError(err?.message || 'Unable to save SKU.');
    } finally {
      setBusy('');
    }
  };

  const handleRunOptimizer = async (useAi = false) => {
    setBusy(useAi ? 'opt_ai' : 'opt_det');
    setError('');
    try {
      const report = await runPricingOptimizer(
        { useAi, scopeBrand: optimizerScope.trim() || null },
        { tenantId: isAdmin ? 'sentaient' : null }
      );
      setOptimizerReport(report);
      flash(useAi ? 'AI Monetization Strategy ready.' : `Found ${report.recommendations?.length || 0} optimization opportunities.`);
    } catch (err) {
      setError(err?.message || 'Optimizer failed.');
    } finally {
      setBusy('');
    }
  };

  const handleApplyRecommendation = async (rec) => {
    setBusy(rec.id);
    setError('');
    try {
      if (rec.actionPayload?.type === 'upsert_sku') {
        await upsertPricingSku(
          { skuKey: rec.actionPayload.skuKey, sku: rec.actionPayload.patch },
          { tenantId: isAdmin ? 'sentaient' : null }
        );
        flash(`Applied optimization to ${rec.skuKey}.`);
      } else if (rec.actionPayload?.type === 'create_experiment') {
        await managePricingExperiment(
          {
            op: 'create',
            skuKey: rec.actionPayload.skuKey,
            variantPrice: rec.actionPayload.variantPrice,
            name: rec.actionPayload.name,
            trafficSplit: 50,
          },
          { tenantId: isAdmin ? 'sentaient' : null }
        );
        flash(`Launched A/B price test for ${rec.skuKey}.`);
      }
      await loadState();
    } catch (err) {
      setError(err?.message || 'Failed to apply recommendation.');
    } finally {
      setBusy('');
    }
  };

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    setBusy('create_promo');
    setError('');
    try {
      await managePricingPromo(
        {
          op: 'create',
          ...promoForm,
          percentOff: Number(promoForm.percentOff),
          amountOffDollars: Number(promoForm.amountOffDollars),
          durationInMonths: Number(promoForm.durationInMonths),
          maxRedemptions: promoForm.maxRedemptions ? Number(promoForm.maxRedemptions) : null,
          startsAt: promoForm.startsAt || null,
          expiresAt: promoForm.expiresAt || null,
        },
        { tenantId: isAdmin ? 'sentaient' : null }
      );
      setPromoForm((prev) => ({ ...prev, code: '', title: '' }));
      await loadState();
      flash('Promotion saved and synced to AutoPilot verified offers.');
    } catch (err) {
      setError(err?.message || 'Failed to create promo.');
    } finally {
      setBusy('');
    }
  };

  const handleTogglePromo = async (promo) => {
    setBusy(`promo_${promo.code}`);
    try {
      await managePricingPromo(
        { op: 'toggle', id: promo.id, code: promo.code, active: !promo.active },
        { tenantId: isAdmin ? 'sentaient' : null }
      );
      await loadState();
      flash(`Updated promo ${promo.code}.`);
    } catch (err) {
      setError(err?.message || 'Failed to toggle promo.');
    } finally {
      setBusy('');
    }
  };

  const handleReconcilePromos = async () => {
    setBusy('reconcile');
    try {
      const res = await managePricingPromo({ op: 'reconcile' }, { tenantId: isAdmin ? 'sentaient' : null });
      await loadState();
      flash(`Reconciled ${res.changes?.length || 0} scheduled promo transition(s).`);
    } catch (err) {
      setError(err?.message || 'Failed to reconcile promos.');
    } finally {
      setBusy('');
    }
  };

  const handleCreateExperiment = async (e) => {
    e.preventDefault();
    setBusy('create_exp');
    setError('');
    try {
      await managePricingExperiment(
        {
          op: 'create',
          skuKey: expForm.skuKey,
          name: expForm.name || undefined,
          variantPrice: Number(expForm.variantPrice),
          trafficSplit: Number(expForm.trafficSplit || 50),
        },
        { tenantId: isAdmin ? 'sentaient' : null }
      );
      setExpForm({ skuKey: '', name: '', variantPrice: '', trafficSplit: 50 });
      await loadState();
      flash('A/B price experiment created.');
    } catch (err) {
      setError(err?.message || 'Failed to create experiment.');
    } finally {
      setBusy('');
    }
  };

  const handlePromoteWinner = async (exp, winner) => {
    setBusy(`promote_${exp.id}`);
    try {
      await managePricingExperiment(
        { op: 'promote', experimentId: exp.id, winner },
        { tenantId: isAdmin ? 'sentaient' : null }
      );
      await loadState();
      flash(`Promoted ${winner} price for ${exp.skuKey}.`);
    } catch (err) {
      setError(err?.message || 'Failed to promote winner.');
    } finally {
      setBusy('');
    }
  };

  const handleRollback = async (skuKey, auditEntryId = null) => {
    setBusy(`rb_${auditEntryId || skuKey}`);
    try {
      await rollbackPricingSku({ skuKey, auditEntryId }, { tenantId: isAdmin ? 'sentaient' : null });
      await loadState();
      flash(`Rolled back ${skuKey} to prior Stripe price.`);
    } catch (err) {
      setError(err?.message || 'Rollback failed.');
    } finally {
      setBusy('');
    }
  };

  if (loading && !state) {
    return (
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-10 flex items-center justify-center gap-3 text-cyan-200 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Stripe Pricing &amp; Revenue Studio...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Workspace Badge */}
      <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
            <BadgeDollarSign className="w-4 h-4" />
            <span>Multi-Tenant Stripe Pricing &amp; Revenue Studio</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              state?.connection?.connected
                ? state.connection.livemode
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                : 'bg-slate-800 text-slate-300 border-slate-600'
            }`}>
              {state?.connection?.connected
                ? state.connection.livemode ? 'STRIPE LIVE' : 'STRIPE TEST'
                : 'READY TO CONNECT'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Workspace: <span className="text-slate-200 font-mono">{state?.tenantId || 'sentaient'}</span>
            {state?.connection?.keyMask ? ` • Key ${state.connection.keyMask}` : ''}
            {' '}• Immutable price versioning, scheduled Stripe sales, A/B experiments &amp; AI optimization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadState()}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 hover:border-cyan-400/50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => handleSyncAll(true)}
            disabled={busy === 'sync_dry'}
            className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold hover:border-cyan-400/50 cursor-pointer"
          >
            {busy === 'sync_dry' ? 'Previewing...' : 'Dry-Run Sync'}
          </button>
          <button
            type="button"
            onClick={() => handleSyncAll(false)}
            disabled={busy === 'sync_live' || !state?.connection?.connected}
            className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
          >
            {busy === 'sync_live' ? 'Syncing...' : 'Sync All to Stripe'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200 px-4 py-2.5 text-xs font-medium">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-200 px-4 py-2.5 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {notice}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                active
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW & STRIPE CONNECTION */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="text-[11px] font-mono text-slate-400 uppercase">Pricing Health</div>
              <div className="text-2xl font-black text-cyan-300 mt-1">{healthScore}/100</div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400" style={{ width: `${healthScore}%` }} />
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="text-[11px] font-mono text-slate-400 uppercase">Managed SKUs</div>
              <div className="text-2xl font-black text-white mt-1">{totalSkusCount}</div>
              <div className="text-[11px] text-slate-400 mt-1">{state?.optimizerSummary?.annualMissingCount || 0} missing annual plan</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="text-[11px] font-mono text-slate-400 uppercase">Active Sales &amp; Promos</div>
              <div className="text-2xl font-black text-emerald-300 mt-1">{activePromosCount}</div>
              <div className="text-[11px] text-slate-400 mt-1">{(state?.verifiedOffers?.offers || []).length} synced to AutoPilot</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="text-[11px] font-mono text-slate-400 uppercase">Running A/B Tests</div>
              <div className="text-2xl font-black text-amber-300 mt-1">{activeExperimentsCount}</div>
              <div className="text-[11px] text-slate-400 mt-1">{(state?.auditLog || []).length} audit snapshots</div>
            </div>
          </div>

          {syncPreview && (
            <div className="rounded-xl bg-slate-900/90 border border-cyan-500/30 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-200">
                <span>{syncPreview.dryRun ? 'Dry-Run Sync Preview' : 'Live Sync Result'} — {syncPreview.count} SKUs</span>
                <button type="button" onClick={() => setSyncPreview(null)} className="text-slate-400 hover:text-white cursor-pointer">Dismiss</button>
              </div>
              <div className="max-h-48 overflow-y-auto text-[11px] font-mono text-slate-300 space-y-1">
                {(syncPreview.results || []).slice(0, 25).map((r) => (
                  <div key={r.skuKey} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-1">
                    <span className="text-white">{r.skuKey}</span>
                    <span>
                      {r.dryRun
                        ? `wouldCreateProduct=${String(r.wouldCreateProduct)} | wouldCreatePrice=${String(r.wouldCreatePrice)} | ${formatMoney(r.nextPrice, r.currency)}`
                        : `synced ${r.synced?.stripePriceId || 'ok'}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stripe Connection Form */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-cyan-400" />
                  {isAdmin ? 'Platform & External Client Stripe Connection' : 'Connect Your Stripe Account'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Keys are encrypted at rest with AES-256-GCM and never exposed back to the browser.
                </p>
              </div>
              {state?.connection?.connected && (
                <button
                  type="button"
                  onClick={handlePullLive}
                  disabled={busy === 'pull'}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-xs font-bold text-cyan-200 hover:border-cyan-400 cursor-pointer"
                >
                  {busy === 'pull' ? 'Pulling...' : 'Pull Live Products from Stripe'}
                </button>
              )}
            </div>

            {!state?.envHints?.platformStripeConfigured && isAdmin && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 px-3.5 py-2.5 text-xs text-amber-200">
                Add <code className="font-mono bg-slate-950 px-1 rounded">STRIPE_SECRET_KEY</code> (and optional{' '}
                <code className="font-mono bg-slate-950 px-1 rounded">STRIPE_WEBHOOK_SECRET</code>,{' '}
                <code className="font-mono bg-slate-950 px-1 rounded">PRICING_ENCRYPTION_KEY</code>) in Netlify Environment Variables to enable live Stripe API writes for SentAIent.
              </div>
            )}

            <form onSubmit={handleConnect} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={connMode}
                onChange={(e) => setConnMode(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="api_key">Restricted / Secret API Key</option>
                <option value="connect">Stripe Connect Account ID</option>
              </select>
              {connMode === 'api_key' ? (
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="rk_live_... or rk_test_..."
                  className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white md:col-span-2"
                />
              ) : (
                <input
                  type="text"
                  value={connectAccountInput}
                  onChange={(e) => setConnectAccountInput(e.target.value)}
                  placeholder="acct_1234567890..."
                  className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white md:col-span-2"
                />
              )}
              <button
                type="submit"
                disabled={busy === 'connect'}
                className="rounded-lg bg-cyan-400 text-slate-950 font-extrabold text-xs px-4 py-2 hover:bg-cyan-300 cursor-pointer"
              >
                {busy === 'connect' ? 'Verifying...' : 'Verify & Connect'}
              </button>
              <input
                type="text"
                value={businessNameInput}
                onChange={(e) => setBusinessNameInput(e.target.value)}
                placeholder="Optional Workspace / Business Label"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white md:col-span-4"
              />
            </form>
          </div>
        </div>
      )}

      {/* 2. CATALOG & TIERS */}
      {subTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {availableGroups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    groupFilter === g
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {GROUP_LABELS[g] || g}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKU or app..."
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={() =>
                  setEditingSku({
                    skuKey: '',
                    name: '',
                    description: '',
                    group: 'custom',
                    price: 29,
                    annualPrice: 290,
                    mode: 'subscription',
                    interval: 'month',
                    credits: 0,
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New SKU
              </button>
            </div>
          </div>

          {editingSku && (
            <form onSubmit={handleSaveSku} className="rounded-2xl bg-slate-900 border border-cyan-400/40 p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                value={editingSku.skuKey}
                onChange={(e) => setEditingSku({ ...editingSku, skuKey: e.target.value })}
                placeholder="SKU key (e.g. app_legaleagle_pro)"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
              />
              <input
                required
                value={editingSku.name}
                onChange={(e) => setEditingSku({ ...editingSku, name: e.target.value })}
                placeholder="Product Name"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white md:col-span-2"
              />
              <input
                required
                type="number"
                step="0.01"
                value={editingSku.price}
                onChange={(e) => setEditingSku({ ...editingSku, price: e.target.value })}
                placeholder="Price ($)"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                step="0.01"
                value={editingSku.annualPrice ?? ''}
                onChange={(e) => setEditingSku({ ...editingSku, annualPrice: e.target.value })}
                placeholder="Annual Price ($ optional)"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              />
              <select
                value={editingSku.mode}
                onChange={(e) => setEditingSku({ ...editingSku, mode: e.target.value })}
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="subscription">Subscription</option>
                <option value="payment">One-Time Payment</option>
              </select>
              <input
                value={editingSku.description || ''}
                onChange={(e) => setEditingSku({ ...editingSku, description: e.target.value })}
                placeholder="Description"
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white md:col-span-3"
              />
              <div className="md:col-span-3 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setEditingSku(null)} className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={busy === 'save_sku'} className="px-4 py-1.5 rounded-lg bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer">
                  {busy === 'save_sku' ? 'Saving...' : 'Save & Version in Stripe'}
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/70 text-slate-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="px-3 py-2.5">SKU / Product</th>
                  <th className="px-3 py-2.5">Group</th>
                  <th className="px-3 py-2.5">Price</th>
                  <th className="px-3 py-2.5">Annual</th>
                  <th className="px-3 py-2.5">Stripe Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {catalogEntries.map((sku) => (
                  <tr key={sku.key} className="hover:bg-slate-800/30">
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-white">{sku.name}</div>
                      <div className="font-mono text-[10px] text-slate-400">{sku.key} • v{sku.version || 1}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">{GROUP_LABELS[sku.group] || sku.group}</td>
                    <td className="px-3 py-2.5 font-mono text-emerald-300 font-bold">
                      {formatMoney(sku.price, sku.currency)}{sku.mode === 'subscription' ? `/${sku.interval === 'year' ? 'yr' : 'mo'}` : ''}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-cyan-200">
                      {sku.annualPrice ? `${formatMoney(sku.annualPrice, sku.currency)}/yr` : '—'}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[10px]">
                      {sku.stripePriceId ? (
                        <span className="text-emerald-300">{sku.stripePriceId.slice(0, 18)}…</span>
                      ) : (
                        <span className="text-amber-300">Pending sync</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      {sku.paymentLinkUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(sku.paymentLinkUrl);
                            flash(`Copied Payment Link for ${sku.key}.`);
                          }}
                          className="px-2 py-1 rounded bg-slate-800 text-slate-200 hover:text-cyan-300 cursor-pointer"
                          title="Copy Payment Link"
                        >
                          <Copy className="w-3 h-3 inline" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingSku({ ...sku, skuKey: sku.key, annualPrice: sku.annualPrice ?? '' })}
                        className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer font-bold"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. AI PRICING OPTIMIZER */}
      {subTab === 'optimizer' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <input
              type="text"
              value={optimizerScope}
              onChange={(e) => setOptimizerScope(e.target.value)}
              placeholder="Optional app filter (e.g. legaleagle, autopilot, mindwave)"
              className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white flex-1"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleRunOptimizer(false)}
                disabled={busy === 'opt_det'}
                className="px-3.5 py-2 rounded-lg bg-slate-800 border border-slate-600 text-xs font-bold text-white hover:border-cyan-400 cursor-pointer flex items-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5" /> {busy === 'opt_det' ? 'Analyzing...' : 'Run Economic Audit'}
              </button>
              <button
                type="button"
                onClick={() => handleRunOptimizer(true)}
                disabled={busy === 'opt_ai'}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> {busy === 'opt_ai' ? 'Thinking...' : 'Run AI Strategist'}
              </button>
            </div>
          </div>

          {optimizerReport?.aiAdvisor && (
            <div className="rounded-2xl bg-cyan-500/10 border border-cyan-400/40 p-4 space-y-2">
              <div className="text-xs font-mono text-cyan-300 uppercase">AI Monetization Advisor ({optimizerReport.aiAdvisor.model})</div>
              <p className="text-sm text-white">{optimizerReport.aiAdvisor.executiveSummary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                {(optimizerReport.aiAdvisor.topMoves || []).map((m, idx) => (
                  <div key={idx} className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs space-y-1">
                    <div className="font-bold text-emerald-300">{m.title}</div>
                    <div className="text-slate-300">{m.rationale}</div>
                    {m.promoCodeIdea && <div className="font-mono text-[10px] text-amber-300">Promo Idea: {m.promoCodeIdea}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {optimizerReport && (
            <div className="space-y-2.5">
              {(optimizerReport.recommendations || []).map((rec) => (
                <div key={rec.id} className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        rec.severity === 'high' ? 'bg-rose-500/20 text-rose-300' : rec.severity === 'medium' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-300'
                      }`}>{rec.severity}</span>
                      <span className="text-[10px] font-mono text-cyan-300 uppercase">{rec.category}</span>
                      <span className="text-[10px] font-mono text-emerald-300 flex items-center gap-0.5">
                        <TrendingUp className="w-3 h-3" /> +{rec.projectedMrrLiftPct}% est. lift
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white">{rec.title}</div>
                    <p className="text-xs text-slate-400">{rec.rationale}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busy === rec.id}
                    onClick={() => handleApplyRecommendation(rec)}
                    className="px-3.5 py-2 rounded-lg bg-cyan-400 text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer hover:bg-cyan-300"
                  >
                    {busy === rec.id ? 'Applying...' : rec.actionPayload?.type === 'create_experiment' ? 'Launch A/B Test' : 'Apply to Catalog'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. SALES & PROMO CODES */}
      {subTab === 'promos' && (
        <div className="space-y-4">
          <form onSubmit={handleCreatePromo} className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2"><Percent className="w-4 h-4 text-emerald-400" /> Create Coupon &amp; Scheduled Sale</h3>
              <button type="button" onClick={handleReconcilePromos} className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-600 text-[11px] font-bold text-cyan-200 cursor-pointer">
                Reconcile Schedule Windows
              </button>
            </div>
            <input required value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} placeholder="CODE (e.g. LAUNCH20)" className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white font-mono" />
            <input value={promoForm.title} onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })} placeholder="Campaign Title" className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white md:col-span-2" />
            <select value={promoForm.discountType} onChange={(e) => setPromoForm({ ...promoForm, discountType: e.target.value })} className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white">
              <option value="percent">% Off</option>
              <option value="amount">$ Off</option>
            </select>
            {promoForm.discountType === 'percent' ? (
              <input type="number" min="1" max="95" value={promoForm.percentOff} onChange={(e) => setPromoForm({ ...promoForm, percentOff: e.target.value })} placeholder="Percent off" className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white" />
            ) : (
              <input type="number" step="0.5" min="0.5" value={promoForm.amountOffDollars} onChange={(e) => setPromoForm({ ...promoForm, amountOffDollars: e.target.value })} placeholder="Amount off ($)" className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white" />
            )}
            <select value={promoForm.duration} onChange={(e) => setPromoForm({ ...promoForm, duration: e.target.value })} className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white">
              <option value="once">Once</option>
              <option value="repeating">Repeating</option>
              <option value="forever">Forever</option>
            </select>
            <input type="datetime-local" value={promoForm.startsAt} onChange={(e) => setPromoForm({ ...promoForm, startsAt: e.target.value })} className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white" title="Start time" />
            <input type="datetime-local" value={promoForm.expiresAt} onChange={(e) => setPromoForm({ ...promoForm, expiresAt: e.target.value })} className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white" title="Expiration time" />
            <label className="flex items-center gap-2 text-xs text-slate-300 md:col-span-2">
              <input type="checkbox" checked={promoForm.syncToAutopilot} onChange={(e) => setPromoForm({ ...promoForm, syncToAutopilot: e.target.checked })} />
              Sync active promo to AutoPilot Verified Offers
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={promoForm.firstTimeOnly} onChange={(e) => setPromoForm({ ...promoForm, firstTimeOnly: e.target.checked })} />
              First-time buyers only
            </label>
            <button type="submit" disabled={busy === 'create_promo'} className="rounded-lg bg-emerald-400 text-slate-950 text-xs font-extrabold px-4 py-2 cursor-pointer">
              {busy === 'create_promo' ? 'Creating...' : 'Create Promotion'}
            </button>
          </form>

          <div className="space-y-2">
            {(state?.promotions || []).length === 0 ? (
              <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-6 text-center text-xs text-slate-400">
                No promotions created yet. Create a coupon or scheduled sale above.
              </div>
            ) : (
              (state?.promotions || []).map((p) => (
                <div key={p.id || p.code} className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{p.code}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                        {p.status}
                      </span>
                      <span className="text-xs text-cyan-300 font-bold">
                        {p.discountType === 'amount' ? `$${p.amountOffDollars} off` : `${p.percentOff}% off`}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {p.title} • {p.duration} {p.syncToAutopilot ? '• Synced to AutoPilot' : ''}
                    </div>
                  </div>
                  <button type="button" onClick={() => handleTogglePromo(p)} className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-600 text-xs font-bold text-white cursor-pointer">
                    {p.active ? 'Pause' : 'Activate'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. A/B PRICE EXPERIMENTS & AUDIT ROLLBACK */}
      {subTab === 'experiments' && (
        <div className="space-y-5">
          <form onSubmit={handleCreateExperiment} className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <select required value={expForm.skuKey} onChange={(e) => setExpForm({ ...expForm, skuKey: e.target.value })} className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white">
              <option value="">Select SKU…</option>
              {Object.entries(state?.catalog || {}).map(([k, v]) => (
                <option key={k} value={k}>{v.name} ({formatMoney(v.price, v.currency)})</option>
              ))}
            </select>
            <input required type="number" step="0.01" value={expForm.variantPrice} onChange={(e) => setExpForm({ ...expForm, variantPrice: e.target.value })} placeholder="Variant Price ($)" className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white" />
            <input value={expForm.name} onChange={(e) => setExpForm({ ...expForm, name: e.target.value })} placeholder="Experiment Name (optional)" className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white" />
            <button type="submit" disabled={busy === 'create_exp'} className="rounded-lg bg-cyan-400 text-slate-950 text-xs font-extrabold px-4 py-2 cursor-pointer flex items-center justify-center gap-1.5">
              <Zap className="w-3.5 h-3.5" /> Launch A/B Test
            </button>
          </form>

          <div className="space-y-2.5">
            {(state?.experiments || []).map((exp) => (
              <div key={exp.id} className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white text-sm">{exp.name}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {exp.skuKey} • Control ${exp.controlPrice} vs Variant ${exp.variantPrice} • Split {exp.trafficSplit}% • Status: {exp.status}
                    </div>
                  </div>
                  {exp.status === 'active' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handlePromoteWinner(exp, 'control')} className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-[11px] font-bold text-slate-200 cursor-pointer">
                        Keep Control
                      </button>
                      <button type="button" onClick={() => handlePromoteWinner(exp, 'variant')} className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-extrabold cursor-pointer">
                        Promote Variant
                      </button>
                    </div>
                  )}
                </div>
                {exp.stats && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                    <div className="rounded bg-slate-950 px-2.5 py-1.5 text-slate-300">Control CR: {exp.stats.controlCr}%</div>
                    <div className="rounded bg-slate-950 px-2.5 py-1.5 text-cyan-200">Variant CR: {exp.stats.variantCr}%</div>
                    <div className="rounded bg-slate-950 px-2.5 py-1.5 text-emerald-300">Confidence: {exp.stats.confidencePct}%</div>
                    <div className="rounded bg-slate-950 px-2.5 py-1.5 text-amber-300">Rec: {exp.stats.recommendedWinner}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" /> Price Change Audit Log &amp; 1-Click Rollback
            </h3>
            {(state?.auditLog || []).length === 0 ? (
              <div className="text-xs text-slate-400">No price changes recorded yet.</div>
            ) : (
              <div className="space-y-1.5 max-h-80 overflow-y-auto">
                {(state?.auditLog || []).map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/70 border border-slate-800 px-3 py-2 text-[11px]">
                    <div className="font-mono text-slate-300">
                      <span className="text-cyan-300">{a.action}</span> • <span className="text-white">{a.skuKey}</span>{' '}
                      {a.prevPrice !== null && a.prevPrice !== undefined ? `$${a.prevPrice} → $${a.nextPrice}` : `$${a.nextPrice}`}{' '}
                      <span className="text-slate-500">by {a.actor}</span>
                    </div>
                    {a.prevStripePriceId && a.prevPrice !== null && (
                      <button
                        type="button"
                        onClick={() => handleRollback(a.skuKey, a.id)}
                        disabled={busy === `rb_${a.id}`}
                        className="px-2 py-1 rounded bg-slate-800 border border-slate-600 text-amber-200 hover:border-amber-400 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
