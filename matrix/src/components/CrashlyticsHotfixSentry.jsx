import React, { useState, useEffect } from 'react';
import { Bug, RefreshCw, Zap, CheckCircle2, AlertCircle } from 'lucide-react';

export default function CrashlyticsHotfixSentry() {
    const [crashes, setCrashes] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorText, setErrorText] = useState('TypeError: Cannot read properties of undefined');
    const [stackInput, setStackInput] = useState('at AssetOptimizer3D.jsx:20');
    const [statusMsg, setStatusMsg] = useState(null);

    const loadCrashes = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('/api/matrix/crashes');
            const data = await res.json();
            if (res.ok) setCrashes(data.crashes || []);
        } catch (err) {
            setStatusMsg(`Backend unreachable: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadCrashes();
    }, []);

    const handleIngestCrash = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setStatusMsg(null);
        try {
            const res = await fetch('/api/matrix/crashes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    platform: 'Web / Mobile Runtime',
                    error: errorText,
                    stack: stackInput,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            setCrashes(data.crashes || []);
            setStatusMsg(
                data.crash?.sourceMatch
                    ? `Located source at ${data.crash.sourceMatch.file}:${data.crash.sourceMatch.line}`
                    : 'Crash persisted to matrix/server/crashes.json (no local file:line match).'
            );
        } catch (err) {
            setStatusMsg(`Failed to log crash: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                        <Bug size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Crashlytics &amp; Stack-Trace Source Locator</h3>
                        <p className="text-[11px] text-slate-400">Persists crash telemetry &amp; resolves exact source lines on disk</p>
                    </div>
                </div>

                <button
                    onClick={loadCrashes}
                    disabled={isLoading}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
                >
                    <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} /> Refresh
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                <form onSubmit={handleIngestCrash} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input
                        type="text"
                        required
                        value={errorText}
                        onChange={(e) => setErrorText(e.target.value)}
                        placeholder="Error message..."
                        className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-red-500"
                    />
                    <input
                        type="text"
                        required
                        value={stackInput}
                        onChange={(e) => setStackInput(e.target.value)}
                        placeholder="e.g. at AssetOptimizer3D.jsx:20"
                        className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-red-500"
                    />
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white flex items-center justify-center gap-1.5"
                    >
                        <Zap size={13} /> Ingest &amp; Locate Source
                    </button>
                </form>

                {statusMsg && (
                    <div className="p-2.5 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-emerald-400 flex items-center gap-2">
                        <CheckCircle2 size={14} /> {statusMsg}
                    </div>
                )}

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-800/70">
                    {crashes.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                            <AlertCircle size={20} className="text-slate-600" />
                            No crashes logged yet. Submit a stack frame above (e.g. <code>at AssetOptimizer3D.jsx:20</code>) to resolve real source lines.
                        </div>
                    ) : (
                        crashes.map((c) => (
                            <div key={c.id} className="p-4 space-y-2 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-red-400">{c.error}</span>
                                    <span className="font-mono text-[10px] text-slate-500">{new Date(c.timestamp).toLocaleString()}</span>
                                </div>
                                <div className="font-mono text-[11px] text-slate-400">{c.stack}</div>
                                {c.sourceMatch && (
                                    <pre className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] font-mono text-emerald-300 overflow-x-auto">
                                        {`// ${c.sourceMatch.file}:${c.sourceMatch.line}\n${c.sourceMatch.snippet}`}
                                    </pre>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
