import React, { useState, useEffect } from 'react';
import {
    CreditCard,
    RefreshCw,
    CheckCircle2,
    AlertTriangle,
    ExternalLink,
    Copy,
    Key,
    Plus,
    Save,
    Zap,
} from 'lucide-react';

export default function StripePriceManager({ clientName = 'sentAIent' }) {
    const groups = [
        { id: 'all', label: 'All SKUs' },
        { id: 'apps', label: `${clientName} Apps — Pro` },
        { id: 'apps_premium', label: `${clientName} Apps — Premium` },
        { id: 'apps_enterprise', label: `${clientName} Apps — Enterprise` },
        { id: 'bundles', label: '2–3 App Bundles' },
        { id: 'stacks', label: '3–4 App Suites' },
        { id: 'credits', label: 'Aether Credits & Subs' },
        { id: 'consulting', label: 'Consulting & Retainers' },
        { id: 'custom', label: 'Custom SKUs' },
    ];
    const [status, setStatus] = useState(null);
    const [catalog, setCatalog] = useState({});
    const [drafts, setDrafts] = useState({});
    const [activeGroup, setActiveGroup] = useState('all');
    const [showKeyForm, setShowKeyForm] = useState(false);
    const [secretKeyInput, setSecretKeyInput] = useState('');
    const [pubKeyInput, setPubKeyInput] = useState('');
    const [webhookSecretInput, setWebhookSecretInput] = useState('');
    const [showNewSku, setShowNewSku] = useState(false);
    const [newSku, setNewSku] = useState({ key: '', name: '', description: '', price: '49', billing: 'monthly' });
    const [busyKey, setBusyKey] = useState(null);
    const [isSyncingAll, setIsSyncingAll] = useState(false);
    const [notice, setNotice] = useState(null);
    const [error, setError] = useState(null);
    const [copiedKey, setCopiedKey] = useState(null);

    const loadAll = async () => {
        setError(null);
        try {
            const [stRes, catRes] = await Promise.all([
                fetch('/api/matrix/stripe/status'),
                fetch('/api/matrix/stripe/catalog'),
            ]);
            const stData = await stRes.json();
            const catData = await catRes.json();
            setStatus(stData);
            if (!stData.configured) setShowKeyForm(true);
            if (catData.catalog) {
                setCatalog(catData.catalog);
                const nextDrafts = {};
                for (const [k, item] of Object.entries(catData.catalog)) {
                    nextDrafts[k] = {
                        name: item.name,
                        price: String(item.price),
                        billing: item.mode === 'subscription' ? (item.interval === 'year' ? 'yearly' : 'monthly') : 'one_time',
                    };
                }
                setDrafts(nextDrafts);
            }
        } catch (err) {
            setError(`Unable to reach Matrix Stripe API (${err.message}). Ensure Matrix server is running on port 5176.`);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const handleSaveCredentials = async (e) => {
        e.preventDefault();
        setBusyKey('creds');
        setError(null);
        setNotice(null);
        try {
            const res = await fetch('/api/matrix/stripe/credentials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    secretKey: secretKeyInput,
                    publishableKey: pubKeyInput,
                    webhookSecret: webhookSecretInput,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            setStatus(data);
            setSecretKeyInput('');
            setShowKeyForm(false);
            setNotice(`Connected to Stripe (${data.livemode ? 'LIVE' : 'TEST'} Mode — ${data.businessName}). All purchasing links are active!`);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyKey(null);
        }
    };

    const billingToModeInterval = (billing) => {
        if (billing === 'monthly') return { mode: 'subscription', interval: 'month' };
        if (billing === 'yearly') return { mode: 'subscription', interval: 'year' };
        return { mode: 'payment', interval: null };
    };

    const handleSavePrice = async (key, andSync = false) => {
        const draft = drafts[key];
        const orig = catalog[key];
        if (!draft || !orig) return;
        setBusyKey(key);
        setError(null);
        setNotice(null);
        try {
            const { mode, interval } = billingToModeInterval(draft.billing);
            const saveRes = await fetch('/api/matrix/stripe/update-item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...orig,
                    key,
                    name: draft.name,
                    price: Number(draft.price),
                    mode,
                    interval,
                }),
            });
            const saveData = await saveRes.json();
            if (!saveRes.ok) throw new Error(saveData.error || 'Failed to update price');
            setCatalog(saveData.catalog);

            if (andSync) {
                const syncRes = await fetch('/api/matrix/stripe/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ key, origin: window.location.origin }),
                });
                const syncData = await syncRes.json();
                if (!syncRes.ok) throw new Error(syncData.error || 'Stripe sync failed');
                setCatalog(syncData.catalog);
                setNotice(`Synced "${syncData.item.name}" ($${syncData.item.price}) -> Stripe Price ${syncData.item.stripePriceId} & Payment Link ready.`);
            } else {
                setNotice(`Saved updated price for "${saveData.item.name}" ($${saveData.item.price}).`);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyKey(null);
        }
    };

    const handleCreateNewSku = async (e) => {
        e.preventDefault();
        setBusyKey('new_sku');
        setError(null);
        setNotice(null);
        try {
            const { mode, interval } = billingToModeInterval(newSku.billing);
            const res = await fetch('/api/matrix/stripe/update-item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    key: newSku.key,
                    group: 'custom',
                    name: newSku.name,
                    description: newSku.description,
                    price: Number(newSku.price),
                    mode,
                    interval,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to create SKU');
            setCatalog(data.catalog);
            setDrafts((prev) => ({
                ...prev,
                [data.item.key]: {
                    name: data.item.name,
                    price: String(data.item.price),
                    billing: newSku.billing,
                },
            }));
            setNewSku({ key: '', name: '', description: '', price: '49', billing: 'monthly' });
            setShowNewSku(false);
            setNotice(`Created SKU "${data.item.name}" (${data.item.key}). Click "Sync Stripe" to generate its buy.stripe.com Payment Link.`);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyKey(null);
        }
    };

    const handleSyncAll = async () => {
        setIsSyncingAll(true);
        setError(null);
        setNotice(null);
        try {
            const res = await fetch('/api/matrix/stripe/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    all: true,
                    group: activeGroup === 'all' ? null : activeGroup,
                    origin: window.location.origin,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Batch Stripe sync failed');
            setCatalog(data.catalog);
            setNotice(`Synced ${data.syncedCount} SKUs with Stripe Products, Prices & Payment Links!`);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSyncingAll(false);
        }
    };

    const handleTestCheckout = async (key) => {
        setBusyKey(`test_${key}`);
        setError(null);
        try {
            const res = await fetch('/api/matrix/stripe/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productKey: key, origin: window.location.origin }),
            });
            const data = await res.json();
            if (!res.ok || !data.url) throw new Error(data.error || 'Checkout test failed');
            window.open(data.url, '_blank', 'noopener,noreferrer');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyKey(null);
        }
    };

    const handleCopyPurchaseUrl = (item) => {
        const shareUrl = item.paymentLinkUrl || `${window.location.origin}/pricing?buy=${encodeURIComponent(item.key)}`;
        navigator.clipboard?.writeText(shareUrl);
        setCopiedKey(item.key);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const entries = Object.values(catalog).filter(
        (item) => activeGroup === 'all' || (item.group || 'custom') === activeGroup
    );

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                        <CreditCard size={18} />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-bold text-sm sm:text-base text-slate-100 flex flex-wrap items-center gap-2">
                            <span>Stripe API Price &amp; Purchasing Link Studio</span>
                            {status?.configured ? (
                                <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${
                                    status.livemode
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                        : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                }`}>
                                    {status.livemode ? 'STRIPE LIVE' : 'STRIPE TEST'} • {status.businessName}
                                </span>
                            ) : (
                                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/40">
                                    API Key Needed for Live Checkout
                                </span>
                            )}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Set prices across Consulting, StackBuilder, Aether Credits &amp; {clientName} Apps • Auto-provisions Stripe Products, Prices &amp; buy.stripe.com Payment Links
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() => setShowKeyForm((v) => !v)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        <Key size={13} className="text-amber-400" />
                        <span>{status?.configured ? `API Key (${status.maskedSecretKey})` : 'Connect Stripe API Key'}</span>
                    </button>
                    <button
                        onClick={() => setShowNewSku((v) => !v)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        <Plus size={13} className="text-cyan-400" />
                        <span>New SKU</span>
                    </button>
                    <button
                        onClick={handleSyncAll}
                        disabled={isSyncingAll}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 disabled:opacity-50 shadow-lg shadow-emerald-500/20"
                    >
                        <RefreshCw size={13} className={isSyncingAll ? 'animate-spin' : ''} />
                        <span>{isSyncingAll ? 'Syncing with Stripe...' : `Sync ${activeGroup === 'all' ? 'All' : 'Group'} to Stripe API`}</span>
                    </button>
                </div>
            </div>

            <div className="p-4 sm:p-6 bg-[#0a0d14] space-y-4">
                {error && (
                    <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2 break-words">
                        <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}

                {notice && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-start gap-2 break-words">
                        <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                        <span>{notice}</span>
                    </div>
                )}

                {/* Stripe API Key Vault Form */}
                {showKeyForm && (
                    <form onSubmit={handleSaveCredentials} className="p-4 bg-slate-900/80 border border-amber-500/30 rounded-xl space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                                <Key size={13} /> Stripe API Credentials (Stored Locally in Gitignored .env.local)
                            </h4>
                            <a
                                href="https://dashboard.stripe.com/apikeys"
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                            >
                                Open Stripe API Keys Dashboard <ExternalLink size={11} />
                            </a>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                                <label className="text-[11px] text-slate-400 block mb-1">Stripe Secret Key (Required: sk_test_... or sk_live_...)</label>
                                <input
                                    type="password"
                                    required
                                    value={secretKeyInput}
                                    onChange={(e) => setSecretKeyInput(e.target.value)}
                                    placeholder="sk_live_... or sk_test_..."
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-[11px] text-slate-400 block mb-1">Publishable Key (Optional: pk_test_... or pk_live_...)</label>
                                <input
                                    type="text"
                                    value={pubKeyInput}
                                    onChange={(e) => setPubKeyInput(e.target.value)}
                                    placeholder={status?.publishableKey || 'pk_live_... or pk_test_...'}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-[11px] text-slate-400 block mb-1">Webhook Signing Secret (Optional: whsec_...)</label>
                                <input
                                    type="password"
                                    value={webhookSecretInput}
                                    onChange={(e) => setWebhookSecretInput(e.target.value)}
                                    placeholder="whsec_..."
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowKeyForm(false)}
                                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={busyKey === 'creds'}
                                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                            >
                                {busyKey === 'creds' ? 'Verifying with Stripe...' : 'Verify & Activate Stripe API'}
                            </button>
                        </div>
                    </form>
                )}

                {/* Add Custom SKU Form */}
                {showNewSku && (
                    <form onSubmit={handleCreateNewSku} className="p-4 bg-slate-900/80 border border-cyan-500/30 rounded-xl space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">Create New Purchasable SKU</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <input
                                required
                                value={newSku.key}
                                onChange={(e) => setNewSku({ ...newSku, key: e.target.value })}
                                placeholder="SKU Key (e.g. custom_pilot)"
                                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
                            />
                            <input
                                required
                                value={newSku.name}
                                onChange={(e) => setNewSku({ ...newSku, name: e.target.value })}
                                placeholder="Display Name"
                                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                            />
                            <input
                                required
                                type="number"
                                step="0.01"
                                min="0.50"
                                value={newSku.price}
                                onChange={(e) => setNewSku({ ...newSku, price: e.target.value })}
                                placeholder="Price USD"
                                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
                            />
                            <select
                                value={newSku.billing}
                                onChange={(e) => setNewSku({ ...newSku, billing: e.target.value })}
                                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                            >
                                <option value="one_time">One-Time Payment</option>
                                <option value="monthly">Monthly Subscription</option>
                                <option value="yearly">Annual Subscription</option>
                            </select>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setShowNewSku(false)} className="px-3 py-1.5 text-xs text-slate-400">
                                Cancel
                            </button>
                            <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white">
                                Create SKU
                            </button>
                        </div>
                    </form>
                )}

                {/* Group Filter Bar */}
                <div className="flex flex-wrap items-center gap-2">
                    {groups.map((g) => (
                        <button
                            key={g.id}
                            onClick={() => setActiveGroup(g.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                activeGroup === g.id
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            {g.label}
                        </button>
                    ))}
                </div>

                {/* Editable SKU & Purchasing Link Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {entries.map((item) => {
                        const draft = drafts[item.key] || {
                            name: item.name,
                            price: String(item.price),
                            billing: item.mode === 'subscription' ? (item.interval === 'year' ? 'yearly' : 'monthly') : 'one_time',
                        };
                        const isBusy = busyKey === item.key;
                        return (
                            <div
                                key={item.key}
                                className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-3 flex flex-col justify-between"
                            >
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-[11px] font-mono text-cyan-400 break-all">{item.key}</span>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {item.stripePriceId && !item.needsStripeSync ? (
                                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                                    Synced: {item.stripePriceId}
                                                </span>
                                            ) : (
                                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                                                    Dynamic Checkout Ready {item.stripePriceId ? '(Re-Sync Needed)' : ''}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                        <div className="sm:col-span-6">
                                            <label className="text-[10px] text-slate-500 uppercase block mb-0.5">Product Name</label>
                                            <input
                                                type="text"
                                                value={draft.name}
                                                onChange={(e) =>
                                                    setDrafts((prev) => ({
                                                        ...prev,
                                                        [item.key]: { ...draft, name: e.target.value },
                                                    }))
                                                }
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                                            />
                                        </div>
                                        <div className="sm:col-span-3">
                                            <label className="text-[10px] text-slate-500 uppercase block mb-0.5">Price (USD $)</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0.50"
                                                value={draft.price}
                                                onChange={(e) =>
                                                    setDrafts((prev) => ({
                                                        ...prev,
                                                        [item.key]: { ...draft, price: e.target.value },
                                                    }))
                                                }
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-emerald-300"
                                            />
                                        </div>
                                        <div className="sm:col-span-3">
                                            <label className="text-[10px] text-slate-500 uppercase block mb-0.5">Billing</label>
                                            <select
                                                value={draft.billing}
                                                onChange={(e) =>
                                                    setDrafts((prev) => ({
                                                        ...prev,
                                                        [item.key]: { ...draft, billing: e.target.value },
                                                    }))
                                                }
                                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200"
                                            >
                                                <option value="one_time">One-Time</option>
                                                <option value="monthly">Monthly</option>
                                                <option value="yearly">Yearly</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                            onClick={() => handleSavePrice(item.key, false)}
                                            disabled={isBusy}
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1"
                                        >
                                            <Save size={11} /> Save Price
                                        </button>
                                        <button
                                            onClick={() => handleSavePrice(item.key, true)}
                                            disabled={isBusy}
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 flex items-center gap-1"
                                        >
                                            <Zap size={11} /> {isBusy ? 'Syncing...' : 'Sync Stripe'}
                                        </button>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                            onClick={() => handleCopyPurchaseUrl(item)}
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 flex items-center gap-1"
                                        >
                                            <Copy size={11} />
                                            <span>{copiedKey === item.key ? 'Copied!' : item.paymentLinkUrl ? 'Copy Stripe Link' : 'Copy Buy URL'}</span>
                                        </button>
                                        <button
                                            onClick={() => handleTestCheckout(item.key)}
                                            disabled={busyKey === `test_${item.key}`}
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 flex items-center gap-1"
                                        >
                                            <ExternalLink size={11} />
                                            <span>Test Checkout</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
