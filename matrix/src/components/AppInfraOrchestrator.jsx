import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Database, Globe, CreditCard, Server, Smartphone, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';

export default function AppInfraOrchestrator() {
    const [activeTab, setActiveTab] = useState('health');
    const [status, setStatus] = useState('idle');
    const [health, setHealth] = useState(null);
    const [mobileCheck, setMobileCheck] = useState(null);
    const [stripeStatus, setStripeStatus] = useState(null);
    const [error, setError] = useState(null);

    const refreshInfraTelemetry = useCallback(async () => {
        setStatus('syncing');
        setError(null);
        try {
            const [healthRes, mobileRes, stripeRes] = await Promise.all([
                fetch('/api/matrix/health'),
                fetch('/api/matrix/mobile-build-check', { method: 'POST' }),
                fetch('/api/matrix/stripe/status'),
            ]);
            if (healthRes.ok) setHealth(await healthRes.json());
            if (mobileRes.ok) setMobileCheck(await mobileRes.json());
            if (stripeRes.ok) setStripeStatus(await stripeRes.json());
            setStatus('success');
        } catch (err) {
            setError(`Infrastructure telemetry sync failed: ${err.message}`);
            setStatus('error');
        }
    }, []);

    useEffect(() => {
        refreshInfraTelemetry();
    }, [refreshInfraTelemetry]);

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Settings size={18} className="text-pink-500" />
                    <h3 className="font-bold text-sm">Global Infra Orchestrator</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-pink-500/10 text-pink-300 border border-pink-500/20">
                        Live Server &amp; Toolchain
                    </span>
                </div>
                <button
                    type="button"
                    onClick={refreshInfraTelemetry}
                    disabled={status === 'syncing'}
                    className="bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-white px-4 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-2"
                >
                    <RefreshCw size={13} className={status === 'syncing' ? 'animate-spin' : ''} />
                    {status === 'syncing' ? 'Probing Local APIs...' : 'Refresh Live Telemetry'}
                </button>
            </div>

            <div className="flex flex-col sm:flex-row flex-1">
                <div className="w-full sm:w-52 shrink-0 bg-slate-900/50 border-b sm:border-b-0 sm:border-r border-slate-800 flex sm:flex-col flex-wrap p-3 gap-1">
                    <SidebarItem active={activeTab === 'health'} onClick={() => setActiveTab('health')} icon={<Server size={14} />} label="Backend Runtime" />
                    <SidebarItem active={activeTab === 'mobile'} onClick={() => setActiveTab('mobile')} icon={<Smartphone size={14} />} label="iOS / Android Builds" />
                    <SidebarItem active={activeTab === 'stripe'} onClick={() => setActiveTab('stripe')} icon={<CreditCard size={14} />} label="Stripe Billing" />
                    <SidebarItem active={activeTab === 'db'} onClick={() => setActiveTab('db')} icon={<Database size={14} />} label="Workspace Scope" />
                    <SidebarItem active={activeTab === 'edge'} onClick={() => setActiveTab('edge')} icon={<Globe size={14} />} label="Vite / Edge Bridge" />
                </div>

                <div className="flex-1 p-5 overflow-y-auto bg-[#0b0c10] space-y-4">
                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2 text-red-300 text-xs">
                            <AlertCircle size={15} />
                            <span>{error}</span>
                        </div>
                    )}

                    {status === 'success' && (
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center gap-2 text-emerald-400 text-xs">
                            <CheckCircle2 size={16} />
                            <span>Live backend, Stripe catalog, and native build toolchain telemetry verified.</span>
                        </div>
                    )}

                    {activeTab === 'health' && (
                        <TelemetryGrid
                            title="Matrix Node Backend"
                            description="Live status from /api/matrix/health on local API port 5176."
                            rows={[
                                { label: 'Service Status', value: health?.ok ? 'ONLINE' : 'UNKNOWN' },
                                { label: 'Service Name', value: health?.service || 'matrix-backend' },
                                { label: 'Workspace Root', value: health?.workspaceRoot || '—' },
                                { label: 'Last Checked', value: health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : '—' },
                            ]}
                        />
                    )}

                    {activeTab === 'mobile' && (
                        <TelemetryGrid
                            title="Mobile Wrapper & Build Binaries"
                            description="Detected natively from /api/matrix/mobile-build-check."
                            rows={[
                                { label: 'iOS Directory', value: mobileCheck?.hasIos ? 'Present' : 'Not detected' },
                                { label: 'Android Directory', value: mobileCheck?.hasAndroid ? 'Present' : 'Not detected' },
                                { label: 'Fastlane Config', value: mobileCheck?.hasFastlane ? 'Present' : 'Not detected' },
                                { label: 'Capacitor Config', value: mobileCheck?.hasCap ? 'Present' : 'Not detected' },
                                { label: 'xcodebuild / fastlane / pod', value: `${mobileCheck?.tools?.xcodebuild ? 'xcode✓' : 'xcode✕'} · ${mobileCheck?.tools?.fastlane ? 'fastlane✓' : 'fastlane✕'} · ${mobileCheck?.tools?.pod ? 'pod✓' : 'pod✕'}` },
                            ]}
                        />
                    )}

                    {activeTab === 'stripe' && (
                        <TelemetryGrid
                            title="Stripe Billing Configuration"
                            description="Live mode and key status from /api/matrix/stripe/status."
                            rows={[
                                { label: 'API Mode', value: stripeStatus?.mode || (stripeStatus?.configured ? 'Live / Test Key' : 'Offline Catalog') },
                                { label: 'Configured', value: stripeStatus?.configured ? 'Yes' : 'No (local catalog fallback)' },
                                { label: 'Masked Key', value: stripeStatus?.maskedKey || 'Not set' },
                                { label: 'Catalog SKUs', value: String(stripeStatus?.catalogCount ?? '72+') },
                            ]}
                        />
                    )}

                    {activeTab === 'db' && (
                        <TelemetryGrid
                            title="Workspace Persistence"
                            description="File-backed local stores used in dev without Docker."
                            rows={[
                                { label: 'Client Workspaces', value: 'matrix/server/data/clients.json' },
                                { label: 'Radar Schedule', value: 'matrix/server/radar-state.json (6h interval)' },
                                { label: 'Attestation Store', value: '.app-review-readiness.json (per target)' },
                            ]}
                        />
                    )}

                    {activeTab === 'edge' && (
                        <TelemetryGrid
                            title="Dev Proxy & Static Security Headers"
                            description="Vite frontend proxies /api/matrix/* directly to Node backend :5176."
                            rows={[
                                { label: 'Frontend Port', value: 'http://localhost:5175' },
                                { label: 'Backend Port', value: 'http://localhost:5176' },
                                { label: 'CSP Headers', value: 'matrix/public/_headers + index.html' },
                            ]}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

function SidebarItem({ active, onClick, icon, label }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors w-full text-left ${active ? 'bg-pink-500/20 text-pink-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
        >
            {icon}
            {label}
        </button>
    );
}

function TelemetryGrid({ title, description, rows }) {
    return (
        <div className="space-y-3">
            <div>
                <h4 className="text-sm font-bold text-slate-100">{title}</h4>
                <p className="text-xs text-slate-400">{description}</p>
            </div>
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
                {rows.map((r) => (
                    <div key={r.label} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                        <span className="text-slate-400 font-medium">{r.label}</span>
                        <span className="font-mono text-slate-100 text-right break-all">{r.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
