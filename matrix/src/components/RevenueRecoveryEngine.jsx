import React, { useState, useEffect, useCallback } from 'react';
import { DollarSign, RefreshCw, CheckCircle2, CreditCard } from 'lucide-react';

export default function RevenueRecoveryEngine() {
    const [loading, setLoading] = useState(true);
    const [catalog, setCatalog] = useState([]);
    const [stripeStatus, setStripeStatus] = useState(null);
    const [intel, setIntel] = useState(null);

    const loadRevenueData = useCallback(async () => {
        setLoading(true);
        try {
            const [catRes, statusRes, compRes] = await Promise.all([
                fetch('/api/matrix/stripe/catalog'),
                fetch('/api/matrix/stripe/status'),
                fetch('/api/matrix/competitive-analysis'),
            ]);
            if (catRes.ok) {
                const catJson = await catRes.json();
                setCatalog(catJson.items || catJson.catalog || []);
            }
            if (statusRes.ok) setStripeStatus(await statusRes.json());
            if (compRes.ok) setIntel(await compRes.json());
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadRevenueData();
    }, [loadRevenueData]);

    const proSkus = catalog.filter((i) => i.tier === 'pro');
    const entSkus = catalog.filter((i) => i.tier === 'enterprise');
    const bundleSkus = catalog.filter((i) => String(i.tier || '').startsWith('bundle'));

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <DollarSign size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Stripe SKU &amp; Monetization Telemetry
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Live Stripe Catalog
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Real-Time Tier Inventory, Multi-App Bundles &amp; Stripe Gateway Status</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={loadRevenueData}
                    disabled={loading}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white flex items-center gap-1.5"
                >
                    <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                    Refresh Catalog
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Total Live SKUs</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{catalog.length}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Verticals Priced</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{intel?.totalVerticals ?? proSkus.length}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Enterprise / Bundle</p>
                        <p className="text-xl font-bold text-cyan-400 mt-1">{entSkus.length} / {bundleSkus.length}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Stripe API</p>
                        <p className="text-xl font-bold text-indigo-300 mt-1">{stripeStatus?.configured ? 'Connected' : 'Local Mode'}</p>
                    </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl divide-y divide-slate-800 max-h-60 overflow-y-auto">
                    {catalog.slice(0, 10).map((item) => (
                        <div key={item.key} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                                <span className="font-semibold text-slate-200 truncate block">{item.name}</span>
                                <span className="text-[10px] font-mono text-slate-400">{item.key} · {item.tier}</span>
                            </div>
                            <span className="font-mono font-bold text-emerald-300 shrink-0 flex items-center gap-1">
                                <CheckCircle2 size={12} /> ${item.amountDollars}/mo
                            </span>
                        </div>
                    ))}
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <CreditCard size={14} className="text-emerald-400" />
                        Backed by live `stripeCatalog.mjs` &amp; `/api/matrix/stripe/*`.
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">{stripeStatus?.mode || 'Local Catalog'}</span>
                </div>
            </div>
        </div>
    );
}
