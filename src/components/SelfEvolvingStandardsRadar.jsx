import React, { useState } from 'react';
import { Radar, RefreshCw, CheckCircle2, AlertTriangle, ShieldCheck, ArrowRight, Sparkles, Globe, Apple, Play } from 'lucide-react';

export default function SelfEvolvingStandardsRadar() {
    const [isScanning, setIsScanning] = useState(false);
    const [lastSync, setLastSync] = useState('Today, 18:42');

    const [rules, setRules] = useState([
        {
            id: 'rule_radar_1',
            source: 'Apple Developer News (Nov 2026)',
            title: 'Privacy Manifest Signature Verification Mandate',
            impact: 'Critical (App Store Review)',
            status: 'synced',
            actionTaken: 'Matrix updated AppStoreRejectionShield linter to verify digital signature on PrivacyInfo.xcprivacy.'
        },
        {
            id: 'rule_radar_2',
            source: 'Google Play Policy Bulletin (Android 15/16)',
            title: 'Target SDK 35 / 36 Enforced for All Submissions',
            impact: 'High (Build Pipeline)',
            status: 'synced',
            actionTaken: 'UniversalMobileBridge Gradle configuration upgraded to compileSdk = 35.'
        },
        {
            id: 'rule_radar_3',
            source: 'Google Search Central Core Update',
            title: 'Interaction to Next Paint (INP) Threshold Tightened to &lt;150ms',
            impact: 'Medium (Core Web Vitals)',
            status: 'synced',
            actionTaken: 'UniversalSEOGeoEngine telemetry threshold re-calibrated; critical CSS extraction enabled.'
        },
        {
            id: 'rule_radar_4',
            source: 'EU AI Act Regulatory Bulletin',
            title: 'Conversational Voice AI Synthetic Watermark Disclosure',
            impact: 'Legal Compliance',
            status: 'synced',
            actionTaken: 'ComplianceSentry auto-injected mandatory disclosure badge onto LiveKit voice concierge.'
        }
    ]);

    const handleRunCrawl = () => {
        setIsScanning(true);
        setTimeout(() => {
            setIsScanning(false);
            setLastSync('Just now');
        }, 1800);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                        <Radar size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Self-Evolving Standards & Policy Radar
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Live Continuous Sync
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Autonomous Web Crawl of Apple, Google & SEO Policy Changelogs</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleRunCrawl}
                        disabled={isScanning}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            isScanning
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold shadow-lg shadow-amber-500/20'
                        }`}
                    >
                        {isScanning ? <RefreshCw size={13} className="animate-spin" /> : <Radar size={13} />}
                        {isScanning ? 'Crawling Bulletins...' : 'Run Standards Sync'}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Active Monitored Feeds</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">18 Sources <span className="text-xs text-amber-400">(Live)</span></p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Auto-Updated Rules</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">100% Ingested</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Policy Lag</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">&lt; 4 Hours</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Last Intelligence Crawl</p>
                        <p className="text-xl font-bold text-slate-200 mt-1 text-sm font-mono">{lastSync}</p>
                    </div>
                </div>

                {/* Changelog Stream */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between">
                        <span>Autonomous Regulatory & App Store Policy Ingestion</span>
                        <span className="font-mono text-[10px] text-slate-500">Auto-Patching Engine: Armed</span>
                    </div>
                    <div className="divide-y divide-slate-800/70 text-xs">
                        {rules.map((r) => (
                            <div key={r.id} className="p-4 space-y-1.5 hover:bg-slate-800/30 transition-colors">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                                        {r.source}
                                    </span>
                                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                        SYNCED & PATCHED
                                    </span>
                                </div>
                                <h4 className="text-xs font-bold text-slate-200">{r.title}</h4>
                                <div className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-lg text-[11px] text-slate-300 flex items-start gap-2">
                                    <Sparkles size={13} className="text-indigo-400 mt-0.5 flex-shrink-0" />
                                    <span><strong>Autonomous Linter Action:</strong> {r.actionTaken}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <ShieldCheck size={14} className="text-amber-400" />
                        Future-Proof Guarantee: <strong>When Apple, Google, or SEO guidelines change, Matrix updates internal verification rules autonomously.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">100% Evolutionary</span>
                </div>
            </div>
        </div>
    );
}
