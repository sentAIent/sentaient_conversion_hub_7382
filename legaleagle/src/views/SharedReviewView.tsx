import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Scale, CheckCircle2, XCircle, Sparkles, Download,
    ArrowLeft, ShieldCheck, AlertTriangle
} from 'lucide-react';
import { CompromiseModal } from '@/components/features/CompromiseModal';
import { SAMPLE_RECOMMENDATIONS } from '@/constants/sampleData';
import type { Recommendation } from '@/types';

interface ReviewClauseItem extends Recommendation {
    reviewStatus: 'pending' | 'accepted' | 'disputed' | 'compromised';
    counterDispute?: string;
    compromiseRationale?: string;
}

export const SharedReviewView: React.FC = () => {
    const { shareToken } = useParams<{ shareToken: string }>();
    const navigate = useNavigate();

    // Initialize review items from sample data or local draft
    const [clauses, setClauses] = useState<ReviewClauseItem[]>(() => {
        return SAMPLE_RECOMMENDATIONS.map((r, i) => ({
            ...r,
            id: r.id || i + 1,
            reviewStatus: i === 0 ? 'accepted' : 'pending',
            counterDispute: ''
        }));
    });

    const [activeCompromiseIndex, setActiveCompromiseIndex] = useState<number | null>(null);
    const [disputeInputIndex, setDisputeInputIndex] = useState<number | null>(null);
    const [disputeText, setDisputeText] = useState<string>('');

    const agreedCount = useMemo(
        () => clauses.filter(c => c.reviewStatus === 'accepted' || c.reviewStatus === 'compromised').length,
        [clauses]
    );

    const progressPercentage = Math.round((agreedCount / clauses.length) * 100);

    const handleAcceptClause = (id: number) => {
        setClauses(prev =>
            prev.map(c => c.id === id ? { ...c, reviewStatus: 'accepted' } : c)
        );
        if (disputeInputIndex !== null) setDisputeInputIndex(null);
    };

    const handleOpenDispute = (index: number) => {
        setDisputeInputIndex(index);
        setDisputeText(clauses[index].counterDispute || '');
    };

    const handleSaveDispute = (index: number) => {
        setClauses(prev =>
            prev.map((c, i) => i === index ? { ...c, reviewStatus: 'disputed', counterDispute: disputeText } : c)
        );
        setDisputeInputIndex(null);
    };

    const handleApplyCompromise = (compromiseText: string, rationale: string) => {
        if (activeCompromiseIndex === null) return;
        setClauses(prev =>
            prev.map((c, i) =>
                i === activeCompromiseIndex
                    ? {
                        ...c,
                        proposedText: compromiseText,
                        reviewStatus: 'compromised',
                        compromiseRationale: rationale
                    }
                    : c
            )
        );
        setActiveCompromiseIndex(null);
    };

    const handleExportAgreedDraft = () => {
        const fullAgreedText = clauses
            .map(c => `[${c.section}] ${c.title}\nStatus: ${c.reviewStatus.toUpperCase()}\n\n${c.proposedText}`)
            .join('\n\n----------------------------------------\n\n');

        const blob = new Blob([fullAgreedText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Negotiated_Agreement_${shareToken || 'Draft'}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
            {/* Top Navigation Bar */}
            <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-6 py-4 sticky top-0 z-30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        title="Back to Dashboard"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <Scale className="w-5 h-5 text-indigo-400" />
                            <h1 className="text-base font-bold text-white">
                                Collaborative Redline Review
                            </h1>
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                Token: {shareToken ? `${shareToken.slice(0, 10)}...` : 'DEMO-SECURE'}
                            </span>
                        </div>
                        <p className="text-xs text-slate-400">
                            Counterparty Redline Negotiation Portal • Zero Signup Required
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    {/* Progress Indicator */}
                    <div className="flex items-center gap-2">
                        <div className="text-right hidden sm:block">
                            <span className="text-xs font-bold text-white">
                                {agreedCount} of {clauses.length} Agreed
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                                {progressPercentage}% Complete
                            </span>
                        </div>
                        <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                            <div
                                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                                style={{ width: `${progressPercentage}%` }}
                            />
                        </div>
                    </div>

                    <button
                        onClick={handleExportAgreedDraft}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-900/20 transition-all"
                    >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Export Negotiated Draft</span>
                    </button>
                </div>
            </header>

            {/* Main Negotiation Canvas */}
            <main className="flex-1 max-w-5xl w-full mx-auto p-6 space-y-6">
                <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-white">
                                Master Services Agreement — Draft B Proposed Redlines
                            </h2>
                            <p className="text-xs text-slate-400">
                                Review the proposed revisions below. Accept each clause or propose a dispute to trigger AI compromise synthesis.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Tamper-Proof Link</span>
                    </div>
                </div>

                {/* Clauses List */}
                <div className="space-y-4">
                    {clauses.map((clause, index) => {
                        const isAccepted = clause.reviewStatus === 'accepted';
                        const isDisputed = clause.reviewStatus === 'disputed';
                        const isCompromised = clause.reviewStatus === 'compromised';

                        return (
                            <div
                                key={clause.id}
                                className={`rounded-2xl border transition-all p-5 ${
                                    isAccepted
                                        ? 'bg-slate-900/70 border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                                        : isCompromised
                                        ? 'bg-slate-900/70 border-indigo-500/40 shadow-lg shadow-indigo-950/20'
                                        : isDisputed
                                        ? 'bg-slate-900/70 border-amber-500/40 shadow-lg shadow-amber-950/20'
                                        : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-bold text-indigo-400">
                                            {clause.section}
                                        </span>
                                        <h3 className="text-sm font-bold text-white">
                                            {clause.title}
                                        </h3>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                            clause.severity === 'Critical'
                                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                                : clause.severity === 'High'
                                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                                : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                        }`}>
                                            {clause.severity}
                                        </span>
                                    </div>

                                    {/* Status Badge */}
                                    <div className="flex items-center gap-2">
                                        {isAccepted && (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                <span>Agreed</span>
                                            </span>
                                        )}
                                        {isCompromised && (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
                                                <Sparkles className="w-3.5 h-3.5" />
                                                <span>AI Compromised</span>
                                            </span>
                                        )}
                                        {isDisputed && (
                                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                                                <AlertTriangle className="w-3.5 h-3.5" />
                                                <span>Disputed</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Diff View: Original vs Proposed */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <div className="p-3.5 rounded-xl bg-red-950/10 border border-red-500/20 text-xs">
                                        <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider block mb-1">
                                            Original Term (Proposed for Removal)
                                        </span>
                                        <p className="font-mono text-slate-300 line-through opacity-70 leading-relaxed">
                                            {clause.currentText}
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-emerald-950/10 border border-emerald-500/20 text-xs">
                                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                                            {isCompromised ? 'Compromise Language' : 'Proposed Redline'}
                                        </span>
                                        <p className="font-mono text-emerald-300 leading-relaxed">
                                            {clause.proposedText}
                                        </p>
                                    </div>
                                </div>

                                {clause.compromiseRationale && (
                                    <div className="p-3 mb-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 text-xs text-indigo-300 flex items-start gap-2">
                                        <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                                        <span>Compromise Rationale: {clause.compromiseRationale}</span>
                                    </div>
                                )}

                                {/* Legal Basis / Citation */}
                                <div className="text-[11px] text-slate-400 mb-4 flex items-center gap-2">
                                    <span className="font-semibold text-slate-300">Legal Authority:</span>
                                    <span className="font-mono text-slate-400">{clause.citation || clause.legalBasis}</span>
                                </div>

                                {/* Dispute Input Box */}
                                {disputeInputIndex === index && (
                                    <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 mb-4 space-y-3 animate-in fade-in">
                                        <label className="text-xs font-bold text-slate-200 block">
                                            Specify Your Counter-Demand or Objection:
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={disputeText}
                                            onChange={(e) => setDisputeText(e.target.value)}
                                            placeholder="e.g. We require a 30-day cure period before any termination right can be exercised."
                                            className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                                        />
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleSaveDispute(index)}
                                                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs"
                                            >
                                                Save Dispute
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    handleSaveDispute(index);
                                                    setActiveCompromiseIndex(index);
                                                }}
                                                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5"
                                            >
                                                <Sparkles className="w-3.5 h-3.5" />
                                                <span>Synthesize Compromise Now</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDisputeInputIndex(null)}
                                                className="px-3 py-1.5 rounded-lg bg-slate-700 text-slate-300 text-xs"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleAcceptClause(clause.id)}
                                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                                isAccepted
                                                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                                                    : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20'
                                            }`}
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            <span>{isAccepted ? 'Clause Accepted' : 'Accept Clause'}</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleOpenDispute(index)}
                                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                                isDisputed
                                                    ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                                                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                                            }`}
                                        >
                                            <XCircle className="w-4 h-4" />
                                            <span>{isDisputed ? 'Edit Dispute' : 'Dispute / Propose Change'}</span>
                                        </button>
                                    </div>

                                    {(isDisputed || isCompromised) && (
                                        <button
                                            type="button"
                                            onClick={() => setActiveCompromiseIndex(index)}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 text-xs font-bold transition-all"
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            <span>AI Compromise Generator</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </main>

            {/* AI Compromise Modal */}
            {activeCompromiseIndex !== null && (
                <CompromiseModal
                    isOpen={activeCompromiseIndex !== null}
                    onClose={() => setActiveCompromiseIndex(null)}
                    originalClause={clauses[activeCompromiseIndex].currentText}
                    proposedClause={clauses[activeCompromiseIndex].proposedText}
                    disputeReason={clauses[activeCompromiseIndex].counterDispute}
                    clauseTitle={clauses[activeCompromiseIndex].title}
                    onApplyCompromise={handleApplyCompromise}
                />
            )}
        </div>
    );
};
