import React, { useState } from 'react';
import { AlertCircle, ShieldAlert, CheckCircle2, RefreshCw, GitBranch, Terminal, Zap, Bug, Sparkles, ArrowRight } from 'lucide-react';

export default function CrashlyticsHotfixSentry() {
    const [isHotfixing, setIsHotfixing] = useState(false);
    const [hotfixStatus, setHotfixStatus] = useState(null);

    const [crashes, setCrashes] = useState([
        {
            id: 'crash_991',
            platform: 'Apple iOS 18.1',
            device: 'iPhone 16 Pro Max',
            error: 'Fatal Exception: WebGL Context Lost on glTF Canvas',
            stack: 'at AssetOptimizer3D.jsx:84 in requestAnimationFrame',
            status: 'hotfixed',
            patch: 'Auto-injected WebGL contextrestored recovery listener & 2D fallback thumbnail.',
            deploy: 'TestFlight Build #149 Deployed'
        },
        {
            id: 'crash_992',
            platform: 'Google Android 15',
            device: 'Google Pixel 9 Pro',
            error: 'NullPointerException: BiometricPrompt dismissed during payment flow',
            stack: 'at UniversalMobileBridge.kt:142 in onAuthenticationError',
            status: 'hotfixed',
            patch: 'Added null-safe fallback to standard device PIN/passcode.',
            deploy: 'Google Play Internal Track #149 Pushed'
        },
        {
            id: 'crash_993',
            platform: 'Production Web (Netlify Edge)',
            device: 'Chrome 131 Desktop',
            error: '504 Gateway Timeout on Stripe Webhook Burst',
            stack: 'at RevenueRecoveryEngine.js:68 in handleWebhookSync',
            status: 'resolved',
            patch: 'Moved synchronous analytics write to Asynq Go Redis queue.',
            deploy: 'Netlify Edge Hotfix Live'
        }
    ]);

    const handleSimulateAndHotfix = () => {
        setIsHotfixing(true);
        setHotfixStatus('Ingesting production crash telemetry trace from iOS 18 Crashlytics...');

        setTimeout(() => {
            setHotfixStatus('GitNexus mapping error stack trace to exact line in src/components/AssetOptimizer3D.jsx...');
        }, 1200);

        setTimeout(() => {
            setHotfixStatus('Dual-Model Santa Loop compiling surgical patch and running regression tests...');
        }, 2400);

        setTimeout(() => {
            setIsHotfixing(false);
            setHotfixStatus('Autonomous Hotfix Complete: TestFlight Build #150 & Netlify Edge deployed with 0 downtime!');
        }, 3800);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                        <Bug size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Crashlytics & Autonomous Hotfix Sentry
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                99.98% Crash-Free Users
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Real-Time Mobile Crash Telemetry • GitNexus Auto-Patch & Fastlane Push</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleSimulateAndHotfix}
                        disabled={isHotfixing}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            isHotfixing
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 font-bold'
                        }`}
                    >
                        {isHotfixing ? <RefreshCw size={13} className="animate-spin" /> : <Zap size={13} />}
                        {isHotfixing ? 'Patching Crash...' : 'Simulate Crash & Auto-Hotfix'}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Crash-Free Sessions</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">99.98% <span className="text-xs text-slate-500">(Top Tier)</span></p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Active Incidents</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">0 Unresolved</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Mean Time to Hotfix</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">3.8 minutes</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Autonomous Patches</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">14 Deployed</p>
                    </div>
                </div>

                {/* Hotfix Notice */}
                {hotfixStatus && (
                    <div className="p-3.5 bg-slate-900/80 border border-red-500/30 rounded-xl flex items-center gap-3 text-xs font-mono text-emerald-400 animate-in fade-in">
                        {isHotfixing ? <RefreshCw size={14} className="animate-spin text-red-400" /> : <CheckCircle2 size={14} className="text-emerald-400" />}
                        <span>{hotfixStatus}</span>
                    </div>
                )}

                {/* Crash Stream Table */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between">
                        <span>Production Crash Intelligence & Autonomous Hotfixes</span>
                        <span className="font-mono text-[10px] text-slate-500">Firebase & Sentry Webhook Ingest Active</span>
                    </div>
                    <div className="divide-y divide-slate-800/70 text-xs">
                        {crashes.map((c) => (
                            <div key={c.id} className="p-4 space-y-2 hover:bg-slate-800/30 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                                            {c.platform} • {c.device}
                                        </span>
                                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                            {c.status.toUpperCase()}
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-mono text-emerald-400 font-semibold">{c.deploy}</span>
                                </div>
                                <p className="font-mono text-xs text-red-400 font-semibold">{c.error}</p>
                                <p className="font-mono text-[11px] text-slate-500">{c.stack}</p>
                                <div className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-lg text-[11px] text-slate-300 flex items-start gap-2">
                                    <GitBranch size={13} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                                    <span><strong>Autonomous Patch:</strong> {c.patch}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <Sparkles size={14} className="text-red-400" />
                        Autonomous Reliability: <strong>Production errors trigger instant git branches, adversarial verification, and automated build distribution.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">100% Self-Healing</span>
                </div>
            </div>
        </div>
    );
}
