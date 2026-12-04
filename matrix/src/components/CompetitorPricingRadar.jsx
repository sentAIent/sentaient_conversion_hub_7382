import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, RefreshCw, Shield, Eye, Zap, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function CompetitorPricingRadar() {
    const [verticals, setVerticals] = useState([]);
    const [radarState, setRadarState] = useState(null);
    const [selectedId, setSelectedId] = useState('matrix');
    const [loading, setLoading] = useState(true);
    const [sweeping, setSweeping] = useState(false);
    const [updatingPrice, setUpdatingPrice] = useState(false);
    const [banner, setBanner] = useState(null);

    const loadLiveRadarData = useCallback(async () => {
        try {
            const [compRes, radarRes] = await Promise.all([
                fetch('/api/matrix/competitive-analysis'),
                fetch('/api/matrix/radar'),
            ]);
            if (compRes.ok) {
                const compData = await compRes.json();
                setVerticals(compData.verticals || []);
            }
            if (radarRes.ok) {
                const radarData = await radarRes.json();
                setRadarState(radarData);
            }
        } catch (err) {
            setBanner({ type: 'error', text: `Failed to load live pricing radar: ${err.message}` });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadLiveRadarData();
    }, [loadLiveRadarData]);

    const activeVertical = verticals.find((v) => v.id === selectedId) || verticals[0] || null;
    const totalCompetitors = verticals.reduce((acc, v) => acc + (v.competitors?.length || 0), 0);
    const upcomingDeadlines = radarState?.deadlines?.length || 0;

    const avgCompetitorPro = activeVertical?.competitors?.length
        ? Math.round(
              activeVertical.competitors.reduce(
                  (sum, c) => sum + Number(c.tcoFormula?.perSeatMonthly || c.tcoFormula?.baseMonthly || 29),
                  0
              ) / activeVertical.competitors.length
          )
        : 0;
    const recommendedProPrice = activeVertical
        ? Math.max(9, Math.min(Math.max(activeVertical.proMonthlyPrice, avgCompetitorPro - 5), Math.round(activeVertical.proMonthlyPrice * 1.15)))
        : 0;

    const runLiveSweep = async () => {
        setSweeping(true);
        setBanner(null);
        try {
            const res = await fetch('/api/matrix/radar/sweep', { method: 'POST' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const sweepData = await res.json();
            setRadarState(sweepData);
            await loadLiveRadarData();
            setBanner({
                type: 'success',
                text: `Live sweep complete across ${verticals.length} verticals (${sweepData.lastRunFeedCount || 0} regulatory & market updates checked).`,
            });
        } catch (err) {
            setBanner({ type: 'error', text: `Sweep failed: ${err.message}` });
        } finally {
            setSweeping(false);
        }
    };

    const applyAlignedProPrice = async () => {
        if (!activeVertical) return;
        const proSkuKey = `${activeVertical.id.replace(/-/g, '_')}_pro`;
        setUpdatingPrice(true);
        setBanner(null);
        try {
            const res = await fetch('/api/matrix/stripe/update-item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: proSkuKey, amountDollars: recommendedProPrice }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            await loadLiveRadarData();
            setBanner({
                type: 'success',
                text: `Persisted Pro tier update for ${activeVertical.name} to $${recommendedProPrice}/mo in live Stripe catalog.`,
            });
        } catch (err) {
            setBanner({ type: 'error', text: `Price update skipped: ${err.message}` });
        } finally {
            setUpdatingPrice(false);
        }
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                        <TrendingUp size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Dynamic Pricing & Competitor Radar
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                Live API Telemetry
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Live Competitive Intelligence & Policy Radar Sync</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {verticals.length > 0 && (
                        <select
                            aria-label="Select App Vertical"
                            value={activeVertical?.id || selectedId}
                            onChange={(e) => setSelectedId(e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                        >
                            {verticals.map((v) => (
                                <option key={v.id} value={v.id}>
                                    {v.name} (${v.proMonthlyPrice}/mo)
                                </option>
                            ))}
                        </select>
                    )}
                    <button
                        type="button"
                        onClick={runLiveSweep}
                        disabled={sweeping}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            sweeping
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold shadow-lg shadow-amber-500/20'
                        }`}
                    >
                        {sweeping ? <RefreshCw size={13} className="animate-spin" /> : <Eye size={13} />}
                        {sweeping ? 'Running Live Sweep...' : 'Run Live Radar Sweep'}
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {banner && (
                    <div
                        className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                            banner.type === 'error'
                                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        }`}
                    >
                        {banner.type === 'error' ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                        <span>{banner.text}</span>
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Tracked Verticals</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{verticals.length} apps</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Tracked Rivals</p>
                        <p className="text-xl font-bold text-amber-400 mt-1">{totalCompetitors} rivals</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Regulatory Deadlines</p>
                        <p className="text-xl font-bold text-cyan-400 mt-1">{upcomingDeadlines} active</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Pro vs Rival Avg</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">
                            {activeVertical ? `$${activeVertical.proMonthlyPrice} vs $${avgCompetitorPro}` : '—'}
                        </p>
                    </div>
                </div>

                {loading && !activeVertical ? (
                    <div className="p-8 text-center text-xs font-mono text-slate-400">Loading live competitive pricing catalog...</div>
                ) : activeVertical ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800">
                            <div>
                                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider">{activeVertical.categoryName}</span>
                                <h4 className="text-sm font-bold text-slate-100 mt-0.5">{activeVertical.name}</h4>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="text-right">
                                    <span className="text-[10px] text-slate-400 block">Live Pro / Prem / Ent</span>
                                    <span className="text-xs font-mono font-bold text-slate-200">
                                        ${activeVertical.proMonthlyPrice} / ${activeVertical.premiumMonthlyPrice} / ${activeVertical.enterpriseMonthlyPrice}
                                    </span>
                                </div>
                                <div className="text-right">
                                    <span className="text-[10px] text-slate-400 block">Market-Aligned Pro</span>
                                    <span className="text-sm font-bold text-emerald-400">${recommendedProPrice}/mo</span>
                                </div>
                                {recommendedProPrice !== activeVertical.proMonthlyPrice && (
                                    <button
                                        type="button"
                                        onClick={applyAlignedProPrice}
                                        disabled={updatingPrice}
                                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-md shadow-emerald-500/20 disabled:opacity-50"
                                    >
                                        <Zap size={13} />
                                        {updatingPrice ? 'Saving...' : 'Sync Pro Price'}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Live Vertical Competitors</span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                {(activeVertical.competitors || []).slice(0, 3).map((comp) => {
                                    const firstTier = comp.tiers?.[0];
                                    return (
                                        <div key={comp.name} className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-lg space-y-1">
                                            <p className="font-semibold text-slate-200 break-words">{comp.name}</p>
                                            <p className="text-sm font-mono font-bold text-cyan-300">{firstTier?.price || comp.billingModel}</p>
                                            <p className="text-[10px] text-slate-400 leading-snug">{comp.winWedge}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                ) : null}

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <Shield size={14} className="text-amber-400" />
                        Margin Guardrail: <strong>Direct Pro updates persist via Stripe Catalog Manager and stay capped at ±15%.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">
                        {radarState?.lastSweptAt ? `Last Sweep: ${new Date(radarState.lastSweptAt).toLocaleString()}` : 'Live Catalog Active'}
                    </span>
                </div>
            </div>
        </div>
    );
}
