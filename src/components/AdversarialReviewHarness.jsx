import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, RefreshCw, GitPullRequest, ArrowRight, Sparkles, Terminal, Flame, Zap } from 'lucide-react';

export default function AdversarialReviewHarness() {
    const [isEvaluating, setIsEvaluating] = useState(false);
    const [convergenceRound, setConvergenceRound] = useState(2); // 1: Failed, 2: Converged
    const [convergenceConfidence, setConvergenceConfidence] = useState('98.4%');

    const handleRunConvergenceLoop = () => {
        setIsEvaluating(true);
        setTimeout(() => {
            setIsEvaluating(false);
            setConvergenceRound(2);
            setConvergenceConfidence('99.1%');
        }, 2200);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                        <Flame size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Dual-Model Adversarial Reviewer (Santa Loop)
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Zero-Blindspot Merge Gate
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Adversarial Convergence Harness • Red-Team vs. Blue-Team Code Audit</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleRunConvergenceLoop}
                        disabled={isEvaluating}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            isEvaluating
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 font-bold'
                        }`}
                    >
                        {isEvaluating ? <RefreshCw size={13} className="animate-spin" /> : <Zap size={13} />}
                        {isEvaluating ? 'Converging Agents...' : 'Run Adversarial Review'}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Convergence Score</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{convergenceConfidence}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Rounds to Consensus</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{convergenceRound} Rounds</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Attacking Vectors</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">12 Stress Tests</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Production Merge Gate</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">UNLOCKED</p>
                    </div>
                </div>

                {/* Dual Agent Dialogue Comparison */}
                <div className="grid grid-cols-2 gap-3.5">
                    {/* Agent A: Implementer */}
                    <div className="p-4 bg-slate-900/70 border border-indigo-500/30 rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                            <span className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                                <GitPullRequest size={13} />
                                Agent A (Implementer)
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">Claude 3.7 Sonnet</span>
                        </div>
                        <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                            <p className="font-semibold text-slate-200">Proposed Patch: Checkout Concurrency Lock</p>
                            <p className="text-slate-400 text-[11px]">
                                Implemented Redis distributed mutex on <code className="text-indigo-300 font-mono">checkout:session:id</code> to prevent double-charging on rapid mobile double-taps. Added 4 unit tests covering 100% of branch logic.
                            </p>
                        </div>
                        <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded text-[10px] font-mono text-indigo-300">
                            ✓ 4/4 Unit Tests Passing • Coverage: 92.4%
                        </div>
                    </div>

                    {/* Agent B: Adversarial Critic */}
                    <div className="p-4 bg-slate-900/70 border border-red-500/30 rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                            <span className="text-xs font-bold text-red-400 flex items-center gap-1.5">
                                <Flame size={13} />
                                Agent B (Adversarial Critic)
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">DeepSeek R1 / o3-mini</span>
                        </div>
                        <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                            <p className="font-semibold text-slate-200">Adversarial Stress Assessment:</p>
                            <p className="text-slate-400 text-[11px]">
                                <strong>Round 1 Block:</strong> Detected memory leak risk if Redis connection drops during TTL lease. Requested automatic try-finally unlock with fallback timeout.
                            </p>
                            <p className="text-emerald-400 text-[11px] font-semibold">
                                <strong>Round 2 Resolution:</strong> Try-finally unlock pattern applied cleanly. Zero unhandled promise rejections. Approved for production merge.
                            </p>
                        </div>
                        <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded text-[10px] font-mono text-emerald-300 flex items-center gap-1.5">
                            <CheckCircle2 size={12} /> Dual Sign-Off Granted • Production Merge Safe
                        </div>
                    </div>
                </div>

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <Sparkles size={14} className="text-emerald-400" />
                        Santa Loop Gate: <strong>No pull request can deploy to production without dual-model independent consensus.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">Zero Hallucination Guaranteed</span>
                </div>
            </div>
        </div>
    );
}
