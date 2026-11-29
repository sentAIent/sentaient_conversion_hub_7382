import React, { useState } from 'react';
import { Flame, Zap, RefreshCw, GitPullRequest, ShieldAlert } from 'lucide-react';
import { AISdkClient } from '../services/aiSdkClient';

export default function AdversarialReviewHarness() {
    const [codeInput, setCodeInput] = useState('async function checkout(req, res) {\n  const { cartId, userId } = req.body;\n  await db.query(`UPDATE carts SET paid=true WHERE id=${cartId}`);\n  return res.json({ ok: true });\n}');
    const [isEvaluating, setIsEvaluating] = useState(false);
    const [implementerReview, setImplementerReview] = useState(null);
    const [criticReview, setCriticReview] = useState(null);
    const [error, setError] = useState(null);

    const handleRunConvergenceLoop = async () => {
        if (!codeInput.trim()) return;
        setIsEvaluating(true);
        setError(null);
        try {
            const [impl, crit] = await Promise.all([
                AISdkClient.generate(`As Agent A (Implementer), review this code for correctness, edge cases, and suggest a clean fix:\n\n${codeInput}`),
                AISdkClient.generate(`As Agent B (Adversarial Security Critic), find SQL injection, auth bypass, race conditions, or missing validation in this code:\n\n${codeInput}`),
            ]);
            setImplementerReview(impl);
            setCriticReview(crit);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsEvaluating(false);
        }
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                        <Flame size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Dual-Model Adversarial Reviewer</h3>
                        <p className="text-[11px] text-slate-400">Live Implementer vs. Security Critic LLM Evaluation (via AISdkClient)</p>
                    </div>
                </div>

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
                    {isEvaluating ? 'Running Dual Review...' : 'Run Adversarial Review'}
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                <textarea
                    rows={4}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Paste code or git diff to review..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-red-500"
                />

                {error && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-mono">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3.5">
                    <div className="p-4 bg-slate-900/70 border border-indigo-500/30 rounded-xl space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 pb-2 border-b border-slate-800">
                            <GitPullRequest size={13} /> Agent A (Implementer)
                        </div>
                        <pre className="text-[11px] text-slate-300 whitespace-pre-wrap font-sans max-h-48 overflow-y-auto">
                            {implementerReview || 'Click "Run Adversarial Review" to evaluate code with live LLM.'}
                        </pre>
                    </div>

                    <div className="p-4 bg-slate-900/70 border border-red-500/30 rounded-xl space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-red-400 pb-2 border-b border-slate-800">
                            <ShieldAlert size={13} /> Agent B (Adversarial Critic)
                        </div>
                        <pre className="text-[11px] text-slate-300 whitespace-pre-wrap font-sans max-h-48 overflow-y-auto">
                            {criticReview || 'Awaiting adversarial security & concurrency review...'}
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
}
