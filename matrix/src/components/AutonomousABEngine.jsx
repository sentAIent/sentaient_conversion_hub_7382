import React, { useState, useEffect, useCallback } from 'react';
import { GitBranch, CheckCircle2, RefreshCw, Sliders, Copy, Check, Download } from 'lucide-react';

export default function AutonomousABEngine() {
    const [verticals, setVerticals] = useState([]);
    const [selectedId, setSelectedId] = useState('matrix');
    const [trafficSplit, setTrafficSplit] = useState({ pro: 50, premium: 30, enterprise: 20 });
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    const loadPricingTiers = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/matrix/competitive-analysis');
            if (res.ok) {
                const json = await res.json();
                setVerticals(json.verticals || []);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPricingTiers();
    }, [loadPricingTiers]);

    const activeVertical = verticals.find((v) => v.id === selectedId) || verticals[0] || null;

    const buildExperimentConfig = () => {
        if (!activeVertical) return '';
        return JSON.stringify(
            {
                appId: activeVertical.id,
                appName: activeVertical.name,
                category: activeVertical.categoryName,
                trafficAllocationPct: trafficSplit,
                variants: (activeVertical.ourTiers || []).slice(1).map((t) => ({
                    tier: t.tier,
                    priceMonthly: t.price,
                    cadence: t.cadence,
                    quota: t.quota,
                })),
                bundles: (activeVertical.ourBundles || []).map((b) => ({
                    tier: b.tier,
                    price: b.price,
                    appCount: b.appCount,
                })),
            },
            null,
            2
        );
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard?.writeText(buildExperimentConfig());
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    const handleExport = () => {
        const payload = buildExperimentConfig();
        if (!payload) return;
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeVertical.id}-ab-pricing-experiment.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const blendedArpu = activeVertical
        ? Math.round(
              ((activeVertical.proMonthlyPrice * trafficSplit.pro +
                  activeVertical.premiumMonthlyPrice * trafficSplit.premium +
                  activeVertical.enterpriseMonthlyPrice * trafficSplit.enterprise) /
                  Math.max(1, trafficSplit.pro + trafficSplit.premium + trafficSplit.enterprise)) *
                  100
          ) / 100
        : 0;

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-pink-500/10 border border-pink-500/20 text-pink-400">
                        <GitBranch size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Pricing Tier &amp; Experiment Configurator
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
                                Live Catalog Splits
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Test Pro / Premium / Enterprise Conversion Mixes Using Live App SKUs</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {verticals.length > 0 && (
                        <select
                            aria-label="Select Vertical Experiment"
                            value={activeVertical?.id || selectedId}
                            onChange={(e) => setSelectedId(e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                        >
                            {verticals.map((v) => (
                                <option key={v.id} value={v.id}>{v.name}</option>
                            ))}
                        </select>
                    )}
                    <button
                        type="button"
                        onClick={loadPricingTiers}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
                    </button>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} className="text-pink-400" />}
                        {copied ? 'Copied!' : 'Copy Config'}
                    </button>
                    <button
                        type="button"
                        onClick={handleExport}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-pink-600 hover:bg-pink-500 text-white flex items-center gap-1.5"
                    >
                        <Download size={12} /> Export JSON
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Live Pro Tier</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">${activeVertical?.proMonthlyPrice ?? '—'}/mo</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Live Premium Tier</p>
                        <p className="text-xl font-bold text-indigo-300 mt-1">${activeVertical?.premiumMonthlyPrice ?? '—'}/mo</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Live Enterprise Tier</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">${activeVertical?.enterpriseMonthlyPrice ?? '—'}/mo</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Weighted Blended ARPU</p>
                        <p className="text-xl font-bold text-pink-400 mt-1">${blendedArpu}/mo</p>
                    </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                        <span className="flex items-center gap-1.5"><Sliders size={13} className="text-pink-400" /> Conversion Traffic Mix Weights</span>
                        <span className="font-mono text-[11px] text-slate-400">
                            Pro {trafficSplit.pro}% · Premium {trafficSplit.premium}% · Enterprise {trafficSplit.enterprise}%
                        </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        {(['pro', 'premium', 'enterprise']).map((k) => (
                            <div key={k} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-1.5">
                                <div className="flex justify-between capitalize">
                                    <span className="text-slate-300 font-semibold">{k}</span>
                                    <span className="font-mono text-pink-300">{trafficSplit[k]}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={trafficSplit[k]}
                                    onChange={(e) => setTrafficSplit((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                                    className="w-full h-1.5 bg-slate-800 rounded-lg accent-pink-500 cursor-pointer"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {activeVertical && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {(activeVertical.ourBundles || []).map((b) => (
                            <div key={b.tier} className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl flex items-center justify-between gap-2">
                                <div>
                                    <div className="font-bold text-slate-200 flex items-center gap-1.5">
                                        <CheckCircle2 size={13} className="text-emerald-400" />
                                        {b.tier} ({b.appCount} apps)
                                    </div>
                                    <p className="text-[11px] text-slate-400 mt-0.5">{b.quota}</p>
                                </div>
                                <span className="font-mono font-bold text-emerald-300 shrink-0">{b.price}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
