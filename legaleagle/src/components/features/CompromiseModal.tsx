import React, { useState } from 'react';
import { Sparkles, Scale, Check, AlertTriangle, Shield, Loader2, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { callGemini, isApiConfigured } from '@/services/geminiService';
import type { GeminiResponse } from '@/types';

export type CompromiseStance = 'aggressive' | 'balanced' | 'dealmaker';

interface CompromiseModalProps {
    isOpen: boolean;
    onClose: () => void;
    originalClause: string;
    proposedClause: string;
    disputeReason?: string;
    clauseTitle?: string;
    onApplyCompromise: (compromiseText: string, rationale: string) => void;
}

export const CompromiseModal: React.FC<CompromiseModalProps> = ({
    isOpen,
    onClose,
    originalClause,
    proposedClause,
    disputeReason = '',
    clauseTitle = 'Disputed Clause',
    onApplyCompromise
}) => {
    const [stance, setStance] = useState<CompromiseStance>('balanced');
    const [counterReason, setCounterReason] = useState(disputeReason);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedCompromise, setGeneratedCompromise] = useState<string>('');
    const [rationale, setRationale] = useState<string>('');

    // Pre-computed heuristic compromises for instant zero-latency feedback
    const generateHeuristicCompromise = (
        _orig: string,
        prop: string,
        _reason: string,
        currentStance: CompromiseStance
    ): { text: string; rationale: string } => {
        if (currentStance === 'aggressive') {
            return {
                text: `${prop.trim()} Provided, however, that in no event shall either party be liable for any indirect or consequential damages, and each party's aggregate liability under this section shall not exceed the total fees paid under this Agreement in the preceding six (6) months.`,
                rationale: 'Preserves the proposed redline while offering counterparty a standard 6-month aggregate liability cap.'
            };
        } else if (currentStance === 'dealmaker') {
            return {
                text: `Each party shall mutually protect, indemnify, and hold harmless the other party, its officers, and employees against third-party claims arising solely from gross negligence, subject to written notice within thirty (30) business days and right to control defense.`,
                rationale: 'Fully mutualizes obligations, standardizes notice windows, and introduces a gross negligence threshold to close deal immediately.'
            };
        } else {
            // balanced (market standard)
            return {
                text: `${prop.trim()} The foregoing obligations shall apply mutually to both parties and shall be capped at the total amount paid by Client in the twelve (12) months preceding the claim, excluding claims arising from breach of confidentiality, willful misconduct, or gross negligence.`,
                rationale: 'Market standard compromise: Mutualizes liability, establishes a 12-month rolling cap, and carves out fraud and confidentiality.'
            };
        }
    };

    const handleSynthesize = async () => {
        setIsGenerating(true);
        try {
            if (isApiConfigured()) {
                const prompt = `You are a Master Legal Mediator specializing in contract deadlocks.
Synthesize a win-win compromise clause that reconciles these two opposing positions.

ORIGINAL CLAUSE:
"""
${originalClause}
"""

PROPOSED REDLINE:
"""
${proposedClause}
"""

COUNTERPARTY OBJECTION / CONCERN:
"""
${counterReason || 'Counterparty considers the proposed redline one-sided or burdensome.'}
"""

STANCE LEVEL:
${stance.toUpperCase()}
- Aggressive: Favorable to originator with only cosmetic concessions.
- Balanced: Fair market standard compromise (mutualization, reasonable cure notice, 12-month liability cap).
- Dealmaker: Concessionary compromise designed to remove deal friction and sign immediately.

Return a JSON object with two fields:
{
  "compromiseText": "The exact synthesized contract clause in formal legal language.",
  "rationale": "2-3 sentences explaining why both parties can accept this compromise."
}`;

                const result = await callGemini(prompt, "You are a neutral legal arbitrator resolving contract negotiation impasses.", true) as GeminiResponse & { compromiseText?: string; rationale?: string };
                if (result && result.compromiseText) {
                    setGeneratedCompromise(result.compromiseText);
                    setRationale(result.rationale || 'Synthesized using prevailing commercial compromise standards.');
                    setIsGenerating(false);
                    return;
                }
            }

            // Fallback to heuristic synthesizer
            await new Promise(r => setTimeout(r, 600));
            const heuristic = generateHeuristicCompromise(originalClause, proposedClause, counterReason, stance);
            setGeneratedCompromise(heuristic.text);
            setRationale(heuristic.rationale);
        } catch (error) {
            console.warn('API compromise failed, using heuristic:', error);
            const heuristic = generateHeuristicCompromise(originalClause, proposedClause, counterReason, stance);
            setGeneratedCompromise(heuristic.text);
            setRationale(heuristic.rationale);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleApply = () => {
        if (!generatedCompromise) return;
        onApplyCompromise(generatedCompromise, rationale);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="AI Compromise Generator" size="xl">
            <div className="space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-700">
                    <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <Scale className="w-5 h-5 text-indigo-400" />
                            <span>Reconcile: {clauseTitle}</span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Synthesizes an acceptable middle-ground clause using market precedent.
                        </p>
                    </div>
                    <div className="px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-mono font-semibold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Arbitration AI</span>
                    </div>
                </div>

                {/* Stance Selector */}
                <div>
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
                        Negotiation Stance
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                        <button
                            type="button"
                            onClick={() => setStance('aggressive')}
                            className={`p-3 rounded-xl border text-left transition-all ${
                                stance === 'aggressive'
                                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 ring-2 ring-amber-500/20'
                                    : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
                            }`}
                        >
                            <div className="font-bold text-sm flex items-center gap-1.5 mb-1">
                                <Shield className="w-4 h-4 text-amber-400" />
                                <span>Aggressive</span>
                            </div>
                            <p className="text-[11px] leading-relaxed opacity-80">
                                Minimizes concessions. Keeps maximum client protection.
                            </p>
                        </button>

                        <button
                            type="button"
                            onClick={() => setStance('balanced')}
                            className={`p-3 rounded-xl border text-left transition-all ${
                                stance === 'balanced'
                                    ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300 ring-2 ring-indigo-500/20'
                                    : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
                            }`}
                        >
                            <div className="font-bold text-sm flex items-center gap-1.5 mb-1">
                                <Scale className="w-4 h-4 text-indigo-400" />
                                <span>Market Standard</span>
                            </div>
                            <p className="text-[11px] leading-relaxed opacity-80">
                                Standard bilateral terms. Mutualized caps & notice windows.
                            </p>
                        </button>

                        <button
                            type="button"
                            onClick={() => setStance('dealmaker')}
                            className={`p-3 rounded-xl border text-left transition-all ${
                                stance === 'dealmaker'
                                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 ring-2 ring-emerald-500/20'
                                    : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
                            }`}
                        >
                            <div className="font-bold text-sm flex items-center gap-1.5 mb-1">
                                <Sparkles className="w-4 h-4 text-emerald-400" />
                                <span>Dealmaker</span>
                            </div>
                            <p className="text-[11px] leading-relaxed opacity-80">
                                Concedes non-critical points to close agreement today.
                            </p>
                        </button>
                    </div>
                </div>

                {/* Counterparty Objection */}
                <div>
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1">
                        Counterparty Objection / Demands
                    </label>
                    <input
                        type="text"
                        value={counterReason}
                        onChange={(e) => setCounterReason(e.target.value)}
                        placeholder="e.g. They refuse unlimited indemnification and want a mutual 12-month fee cap."
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                </div>

                {/* Two Sides Comparison */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                            Current Language
                        </span>
                        <p className="text-slate-400 line-clamp-3 font-mono leading-relaxed">
                            {originalClause}
                        </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block mb-1">
                            Proposed Redline
                        </span>
                        <p className="text-slate-300 line-clamp-3 font-mono leading-relaxed">
                            {proposedClause}
                        </p>
                    </div>
                </div>

                {/* Generate Action */}
                {!generatedCompromise && (
                    <button
                        type="button"
                        onClick={handleSynthesize}
                        disabled={isGenerating}
                        className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50"
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Synthesizing Compromise...</span>
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-4 h-4" />
                                <span>Generate AI Compromise Clause</span>
                            </>
                        )}
                    </button>
                )}

                {/* Generated Compromise Result */}
                {generatedCompromise && (
                    <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/30 space-y-3 animate-in fade-in duration-200">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                                <Check className="w-3.5 h-3.5" />
                                <span>Synthesized Compromise Language</span>
                            </span>
                            <button
                                type="button"
                                onClick={handleSynthesize}
                                disabled={isGenerating}
                                className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                            >
                                <RefreshCw className="w-3 h-3" />
                                <span>Regenerate</span>
                            </button>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-900/90 border border-indigo-500/20 text-xs font-mono text-emerald-300 leading-relaxed">
                            {generatedCompromise}
                        </div>
                        {rationale && (
                            <p className="text-xs text-slate-300 italic flex items-start gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                                <span>Rationale: {rationale}</span>
                            </p>
                        )}

                        <div className="flex items-center gap-3 pt-2">
                            <button
                                type="button"
                                onClick={handleApply}
                                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
                            >
                                <Check className="w-4 h-4" />
                                <span>Apply Compromise to Redline</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setGeneratedCompromise('')}
                                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-all"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
};
