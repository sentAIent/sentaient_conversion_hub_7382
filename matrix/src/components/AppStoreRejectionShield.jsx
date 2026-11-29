import React, { useState, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2, RefreshCw, Zap, XCircle } from 'lucide-react';

export default function AppStoreRejectionShield() {
    const [isScanning, setIsScanning] = useState(false);
    const [rules, setRules] = useState([]);
    const [summary, setSummary] = useState({ passCount: 0, total: 0, scorePct: 0, targetSdk: null });
    const [error, setError] = useState(null);

    const runPreFlightScan = async () => {
        setIsScanning(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/audit-store-compliance', { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            setRules(data.rules || []);
            setSummary(data.summary || { passCount: 0, total: 0, scorePct: 0, targetSdk: null });
        } catch (err) {
            setError(`Matrix Backend unreachable (${err.message}). Start it via: npm run matrix:server`);
        } finally {
            setIsScanning(false);
        }
    };

    useEffect(() => {
        runPreFlightScan();
    }, []);

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <ShieldCheck size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            App Store Pre-Flight &amp; Rejection Shield
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Live Workspace Scan
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Inspects real package.json, Info.plist, PrivacyInfo.xcprivacy &amp; build.gradle</p>
                    </div>
                </div>

                <button
                    onClick={runPreFlightScan}
                    disabled={isScanning}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        isScanning
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 font-bold'
                    }`}
                >
                    {isScanning ? <RefreshCw size={13} className="animate-spin" /> : <Zap size={13} />}
                    {isScanning ? 'Scanning Files...' : 'Run Pre-Flight Audit'}
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {error && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-mono">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Workspace Pass Rate</p>
                        <p className={`text-xl font-bold mt-1 ${summary.scorePct >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {summary.scorePct}% ({summary.passCount}/{summary.total})
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Android Target SDK</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">
                            {summary.targetSdk ? `SDK ${summary.targetSdk}` : 'Not Found'}
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Capacitor Config</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">
                            {summary.hasCapacitor ? 'Present' : 'Missing'}
                        </p>
                    </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="divide-y divide-slate-800/70 text-xs">
                        {rules.map((r) => (
                            <div key={r.id} className="p-3.5 space-y-1 hover:bg-slate-800/30 transition-colors">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-200 flex items-center gap-2">
                                        {r.status === 'pass' ? (
                                            <CheckCircle2 size={14} className="text-emerald-400" />
                                        ) : r.status === 'warn' ? (
                                            <AlertTriangle size={14} className="text-amber-400" />
                                        ) : (
                                            <XCircle size={14} className="text-red-400" />
                                        )}
                                        {r.guideline}
                                    </span>
                                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-bold ${
                                        r.status === 'pass'
                                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                            : r.status === 'warn'
                                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                            : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                    }`}>
                                        {r.status}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-400">{r.desc}</p>
                                <p className="text-[10px] font-mono text-indigo-300">Action: {r.fix}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
