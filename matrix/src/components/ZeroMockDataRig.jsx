import React, { useState, useEffect } from 'react';
import { Database, CheckCircle2, AlertTriangle, RefreshCw, ShieldCheck, Table } from 'lucide-react';

export default function ZeroMockDataRig() {
    const [isScanning, setIsScanning] = useState(false);
    const [scanResult, setScanResult] = useState(null);
    const [error, setError] = useState(null);

    const handleRunDataVerification = async () => {
        setIsScanning(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/zero-mock-scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target: 'matrix/src' }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            setScanResult(data);
        } catch (err) {
            setError(`Matrix Backend unreachable (${err.message}). Start it via: npm run matrix:server`);
        } finally {
            setIsScanning(false);
        }
    };

    useEffect(() => {
        handleRunDataVerification();
    }, []);

    const counts = scanResult?.counts || { timers: 0, mocks: 0, todos: 0, deadButtons: 0 };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <Database size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Zero-Mock Data Rig &amp; Static Residue Scanner
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Live Filesystem Scan
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Scans matrix/src for hardcoded mock identifiers, simulated timers &amp; dead buttons</p>
                    </div>
                </div>

                <button
                    onClick={handleRunDataVerification}
                    disabled={isScanning}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                        isScanning
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                    }`}
                >
                    {isScanning ? <RefreshCw size={13} className="animate-spin" /> : <Table size={13} />}
                    {isScanning ? 'Scanning Source...' : 'Run Zero-Mock Scan'}
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {error && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-mono">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Files Scanned</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{scanResult?.filesScanned ?? '—'}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Mock Identifiers</p>
                        <p className={`text-xl font-bold mt-1 ${counts.mocks === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {counts.mocks}
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Timer Delays</p>
                        <p className={`text-xl font-bold mt-1 ${counts.timers === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {counts.timers}
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Dead Buttons</p>
                        <p className={`text-xl font-bold mt-1 ${counts.deadButtons === 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {counts.deadButtons}
                        </p>
                    </div>
                </div>

                {scanResult && (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between">
                            <span className="flex items-center gap-2">
                                {scanResult.clean ? <CheckCircle2 size={14} className="text-emerald-400" /> : <AlertTriangle size={14} className="text-amber-400" />}
                                Real Static Scan Findings ({scanResult.scannedRoot})
                            </span>
                            <span className="font-mono text-[10px] text-slate-500">{new Date(scanResult.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <div className="p-3.5 space-y-2 text-xs font-mono max-h-60 overflow-y-auto">
                            {counts.mocks === 0 && counts.timers === 0 && counts.deadButtons === 0 && counts.todos === 0 ? (
                                <p className="text-emerald-400">Zero mocks, zero fake timers, zero dead buttons detected.</p>
                            ) : (
                                <>
                                    {scanResult.findings.deadButtons.map((d, i) => (
                                        <div key={`db_${i}`} className="text-red-400">[DEAD BUTTON] {d.file}:{d.line}</div>
                                    ))}
                                    {scanResult.findings.mocks.map((m, i) => (
                                        <div key={`mk_${i}`} className="text-amber-400">[MOCK] {m.file}:{m.line} — {m.snippet}</div>
                                    ))}
                                    {scanResult.findings.timers.map((t, i) => (
                                        <div key={`tm_${i}`} className="text-slate-400">[TIMER] {t.file}:{t.line} — {t.snippet}</div>
                                    ))}
                                    {scanResult.findings.todos.map((td, i) => (
                                        <div key={`td_${i}`} className="text-indigo-400">[TODO] {td.file}:{td.line} — {td.snippet}</div>
                                    ))}
                                </>
                            )}
                        </div>
                    </div>
                )}

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5">
                        <ShieldCheck size={14} className="text-emerald-400" />
                        Reports actual source line counts from disk via Matrix Backend (/api/matrix/zero-mock-scan).
                    </span>
                </div>
            </div>
        </div>
    );
}
