import React, { useState, useEffect, useCallback } from 'react';
import { Cpu, RefreshCw, Play, CheckCircle2, AlertCircle } from 'lucide-react';

export default function DistributedComputeRouter() {
    const [health, setHealth] = useState(null);
    const [mobileTools, setMobileTools] = useState(null);
    const [radar, setRadar] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [isDispatching, setIsDispatching] = useState(false);
    const [activeTab, setActiveTab] = useState('jobs');

    const loadRuntimeState = useCallback(async () => {
        try {
            const [hRes, mRes, rRes] = await Promise.all([
                fetch('/api/matrix/health'),
                fetch('/api/matrix/mobile-build-check', { method: 'POST' }),
                fetch('/api/matrix/radar'),
            ]);
            if (hRes.ok) setHealth(await hRes.json());
            if (mRes.ok) setMobileTools(await mRes.json());
            if (rRes.ok) setRadar(await rRes.json());
        } catch {}
    }, []);

    useEffect(() => {
        loadRuntimeState();
    }, [loadRuntimeState]);

    const dispatchLivePortfolioScan = async () => {
        setIsDispatching(true);
        const startedAt = Date.now();
        const jobId = `scan-${startedAt}`;
        setJobs((prev) => [{ id: jobId, name: 'Live Local Portfolio Readiness Evaluation', status: 'running', elapsed: '...' }, ...prev]);
        try {
            const res = await fetch('/api/matrix/evaluate-portfolio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId: 'sentaient', targetIds: ['matrix'], scanSource: 'local' }),
            });
            const json = res.ok ? await res.json() : null;
            const elapsed = `${Date.now() - startedAt}ms`;
            setJobs((prev) =>
                prev.map((j) =>
                    j.id === jobId
                        ? {
                              ...j,
                              status: res.ok ? 'completed' : 'failed',
                              elapsed,
                              detail: json?.apps?.[0] ? `${json.apps[0].name}: ${json.apps[0].overallPercentage}%` : `HTTP ${res.status}`,
                          }
                        : j
                )
            );
        } catch (err) {
            setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'failed', elapsed: `${Date.now() - startedAt}ms`, detail: err.message } : j)));
        } finally {
            setIsDispatching(false);
        }
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <Cpu size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Local Runtime &amp; Task Dispatcher
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Zero-Docker Local
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Live Node API, WebGPU Browser &amp; Native Toolchain Telemetry</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs">
                        <button
                            type="button"
                            onClick={() => setActiveTab('jobs')}
                            className={`px-3 py-1 rounded-md font-medium ${activeTab === 'jobs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            Task Runs ({jobs.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('nodes')}
                            className={`px-3 py-1 rounded-md font-medium ${activeTab === 'nodes' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            Capabilities
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={dispatchLivePortfolioScan}
                        disabled={isDispatching}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white flex items-center gap-1.5"
                    >
                        {isDispatching ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}
                        {isDispatching ? 'Running...' : 'Run Live Task'}
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Matrix API</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{health?.ok ? 'Healthy' : 'Offline'}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">WebGPU</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{typeof navigator !== 'undefined' && 'gpu' in navigator ? 'Available' : 'Fallback'}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Xcode CLI</p>
                        <p className="text-xl font-bold text-cyan-400 mt-1">{mobileTools?.tools?.xcodebuild ? 'Ready' : 'N/A'}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Radar Schedule</p>
                        <p className="text-xl font-bold text-indigo-300 mt-1">{radar?.schedulerActive ? '6h Auto' : 'Ready'}</p>
                    </div>
                </div>

                {activeTab === 'jobs' ? (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl divide-y divide-slate-800">
                        {jobs.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-400">
                                Click <strong>Run Live Task</strong> to execute a real Matrix readiness job and inspect latency.
                            </div>
                        ) : (
                            jobs.map((j) => (
                                <div key={j.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-2 min-w-0">
                                        {j.status === 'completed' ? (
                                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                                        ) : j.status === 'failed' ? (
                                            <AlertCircle size={14} className="text-red-400 shrink-0" />
                                        ) : (
                                            <RefreshCw size={14} className="text-cyan-400 animate-spin shrink-0" />
                                        )}
                                        <span className="font-semibold text-slate-200 truncate">{j.name}</span>
                                        {j.detail && <span className="text-slate-400 font-mono text-[11px] truncate">— {j.detail}</span>}
                                    </div>
                                    <span className="font-mono text-emerald-300 shrink-0">{j.elapsed}</span>
                                </div>
                            ))
                        )}
                    </div>
                ) : (
                    <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl text-xs space-y-1.5 font-mono text-slate-300">
                        <div>• Node API Root: {health?.workspaceRoot || '—'}</div>
                        <div>• Fastlane CLI: {mobileTools?.tools?.fastlane ? 'installed' : 'not installed'} | CocoaPods: {mobileTools?.tools?.pod ? 'installed' : 'not installed'}</div>
                        <div>• Tracked Radar Feeds: {(radar?.feeds || []).length} live sources</div>
                    </div>
                )}
            </div>
        </div>
    );
}
