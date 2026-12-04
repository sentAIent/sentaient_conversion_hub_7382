import React, { useState } from 'react';
import { ShieldCheck, AlertCircle, RefreshCw, CheckCircle2, GitCommit, Terminal, Wrench } from 'lucide-react';
import { useEffect, useCallback } from 'react';

export default function SelfHealingSentry() {
    const [isHealing, setIsHealing] = useState(false);
    const [healedStatus, setHealedStatus] = useState(null);
    const [forensics, setForensics] = useState(null);
    const [crashes, setCrashes] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadTelemetry = useCallback(async () => {
        try {
            const [forensicsRes, crashesRes] = await Promise.all([
                fetch('/api/matrix/git-forensics'),
                fetch('/api/matrix/crashes'),
            ]);
            if (forensicsRes.ok) {
                setForensics(await forensicsRes.json());
            }
            if (crashesRes.ok) {
                const crashJson = await crashesRes.json();
                setCrashes(crashJson.crashes || []);
            }
        } catch (err) {
            setHealedStatus(`Telemetry fetch warning: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadTelemetry();
    }, [loadTelemetry]);

    const handleTriggerSelfHealing = async () => {
        setIsHealing(true);
        setHealedStatus('Running live Git Forensics audit & Tier A readiness dry-run...');
        try {
            const [forensicsRes, autofixRes] = await Promise.all([
                fetch('/api/matrix/git-forensics', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ depth: 18 }),
                }),
                fetch('/api/matrix/readiness/autofix', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ clientId: 'sentaient', targetId: 'matrix', dryRun: true }),
                }),
            ]);
            const fJson = forensicsRes.ok ? await forensicsRes.json() : null;
            const aJson = autofixRes.ok ? await autofixRes.json() : null;
            if (fJson) setForensics(fJson);
            const passing = fJson?.engineeringChecks?.filter((c) => c.passed).length || 0;
            const totalChecks = fJson?.engineeringChecks?.length || 0;
            const fixCount = aJson?.summary?.fixed || 0;
            setHealedStatus(
                `Audit verified: ${passing}/${totalChecks} engineering checks passing, ${fJson?.totalPendingFiles ?? 0} clobbered files pending, ${fixCount} Tier A fixes queued.`
            );
        } catch (err) {
            setHealedStatus(`Self-heal check failed: ${err.message}`);
        } finally {
            setIsHealing(false);
        }
    };

    const passingChecks = forensics?.engineeringChecks?.filter((c) => c.passed).length ?? 0;
    const totalChecks = forensics?.engineeringChecks?.length ?? 0;

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <ShieldCheck size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Self-Healing Git &amp; Runtime Sentry
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Live Forensics Watchdog
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Collision Shield Telemetry • Runtime Crash Ledger • Tier A Self-Check</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleTriggerSelfHealing}
                    disabled={isHealing}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        isHealing
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                    }`}
                >
                    {isHealing ? <RefreshCw size={13} className="animate-spin" /> : <Wrench size={13} />}
                    {isHealing ? 'Auditing System...' : 'Run Live Sentry Check'}
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {healedStatus && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs text-emerald-400">
                        <CheckCircle2 size={16} className="shrink-0" />
                        <span className="font-mono">{healedStatus}</span>
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Scanned Commits</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{forensics?.scannedCommits ?? '—'}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Clobbered Pending</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{forensics?.totalPendingFiles ?? 0}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Engineering Hygiene</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">{passingChecks} / {totalChecks}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Logged Crashes</p>
                        <p className="text-xl font-bold text-slate-200 mt-1">{crashes.length}</p>
                    </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between">
                        <span>Engineering Hygiene Checks &amp; Crash Ledger</span>
                        <span className="font-mono text-[10px] text-slate-500">Live /api/matrix/git-forensics</span>
                    </div>
                    {loading && !forensics ? (
                        <div className="p-6 text-center text-xs font-mono text-slate-400">Loading forensics telemetry...</div>
                    ) : (
                        <div className="divide-y divide-slate-800/70">
                            {(forensics?.engineeringChecks || []).map((chk) => (
                                <div key={chk.id} className="p-3.5 space-y-1.5 hover:bg-slate-800/30 transition-colors">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                                            <GitCommit size={13} className="text-indigo-400" />
                                            {chk.label}
                                        </span>
                                        <span
                                            className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                                                chk.passed
                                                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                                                    : 'text-amber-300 bg-amber-500/10 border-amber-500/30'
                                            }`}
                                        >
                                            {chk.passed ? 'PASS' : 'WARN'}
                                        </span>
                                    </div>
                                    <p className="text-[11px] font-mono text-slate-400">{chk.detail}</p>
                                </div>
                            ))}
                            {crashes.slice(0, 3).map((cr) => (
                                <div key={cr.id} className="p-3.5 space-y-1 bg-red-950/15">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-red-300 flex items-center gap-1.5">
                                            <AlertCircle size={13} /> {cr.platform} • {cr.error}
                                        </span>
                                        <span className="text-[10px] font-mono text-slate-400">{cr.status}</span>
                                    </div>
                                    <p className="text-[11px] font-mono text-slate-400 truncate">{cr.stack}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <Terminal size={14} className="text-emerald-400" />
                        Collision Shield: <strong>Active pre-commit check guarding workspace integrity.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">{crashes.length === 0 ? '0 Active Crashes' : `${crashes.length} Logged`}</span>
                </div>
            </div>
        </div>
    );
}
