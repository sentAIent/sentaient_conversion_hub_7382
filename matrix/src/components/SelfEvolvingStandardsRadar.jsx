import React, { useState } from 'react';
import { Radar, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function SelfEvolvingStandardsRadar() {
    const [isScanning, setIsScanning] = useState(false);
    const [lastSync, setLastSync] = useState('Not synced yet');
    const [syncErrors, setSyncErrors] = useState([]);

    const [rules, setRules] = useState([
        {
            id: 'rule_radar_1',
            source: 'Baseline Policy Profile',
            title: 'Apple Privacy Manifest Signature Verification Mandate (PrivacyInfo.xcprivacy)',
            impact: 'Critical (App Store Review)',
            status: 'baseline',
            actionTaken: 'Verified by AppStoreRejectionShield & exported by AppStoreComplianceCockpit.'
        },
        {
            id: 'rule_radar_2',
            source: 'Baseline Policy Profile',
            title: 'Google Play Target SDK 35+ Requirement',
            impact: 'High (Build Pipeline)',
            status: 'baseline',
            actionTaken: 'Checked live against android/app/build.gradle.'
        },
        {
            id: 'rule_radar_3',
            source: 'Baseline Policy Profile',
            title: 'Core Web Vitals INP Threshold (<150ms)',
            impact: 'Medium (SEO)',
            status: 'baseline',
            actionTaken: 'Measured via UniversalSEOGeoEngine live audit.'
        }
    ]);

    const handleRunCrawl = async () => {
        setIsScanning(true);
        setSyncErrors([]);
        try {
            const res = await fetch('/api/matrix/standards-sync', { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            if (data.items?.length) {
                setRules(data.items);
            }
            if (data.errors?.length) {
                setSyncErrors(data.errors);
            }
            setLastSync(new Date(data.syncedAt).toLocaleTimeString());
        } catch (err) {
            setSyncErrors([`Matrix Backend unreachable: ${err.message}`]);
        } finally {
            setIsScanning(false);
        }
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                        <Radar size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Self-Evolving Standards &amp; Policy Radar
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                Live RSS Feed Sync
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Fetches live Apple Developer News &amp; Google Search Central RSS feeds</p>
                    </div>
                </div>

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
                    {isScanning ? 'Fetching Live Feeds...' : 'Sync Live Feeds'}
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {syncErrors.length > 0 && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-mono space-y-1">
                        {syncErrors.map((e, i) => (
                            <div key={i} className="flex items-center gap-2"><AlertTriangle size={13} /> {e}</div>
                        ))}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Monitored Feeds</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">Apple + Google RSS</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Loaded Items</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{rules.length}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Last Live Sync</p>
                        <p className="text-sm font-bold text-slate-200 mt-1 font-mono">{lastSync}</p>
                    </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="divide-y divide-slate-800/70 text-xs">
                        {rules.map((r) => (
                            <div key={r.id} className="p-4 space-y-1.5 hover:bg-slate-800/30 transition-colors">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                                        {r.source}
                                    </span>
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                                        <CheckCircle2 size={10} /> {r.impact}
                                    </span>
                                </div>
                                <h4 className="font-bold text-slate-100 text-xs">{r.title}</h4>
                                <p className="text-[11px] text-slate-400">{r.actionTaken}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
