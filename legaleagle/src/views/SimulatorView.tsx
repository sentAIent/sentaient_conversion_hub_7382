import React, { useState } from 'react';
import { 
    Shield, 
    AlertTriangle, 
    CheckCircle2, 
    Sparkles, 
    Sliders, 
    ArrowRight, 
    Scale,
    Flame
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface RiskClause {
    id: string;
    section: string;
    originalText: string;
    riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
    riskCategory: string;
    explanation: string;
    compromise: string;
    standardMarket: string;
}

const SAMPLE_CLAUSES: RiskClause[] = [
    {
        id: '1',
        section: 'Section 8.2 - Unlimited Liability & Consequential Damages',
        originalText: 'Customer agrees that Vendor shall not be liable for any indirect damages, provided however that Customer shall indemnify and hold harmless Vendor against any and all claims, unlimited in aggregate liability.',
        riskLevel: 'HIGH',
        riskCategory: 'Liability Imbalance',
        explanation: 'One-way unilateral uncapped indemnification exposing customer to unbounded catastrophic third-party damages without reciprocating liability on Vendor.',
        compromise: 'Mutual aggregate liability capped at 12 months fees paid under this Agreement, excluding willful misconduct and gross negligence.',
        standardMarket: 'Mutual aggregate liability cap of 1x - 2x annual contract value (ACV).'
    },
    {
        id: '2',
        section: 'Section 11.4 - Unilateral Intellectual Property Assignment',
        originalText: 'All custom modifications, customer feedback, deliverables, and derivative works created during the Term shall immediately become the sole and exclusive intellectual property of Vendor.',
        riskLevel: 'HIGH',
        riskCategory: 'IP Expropriation',
        explanation: 'Assigns customer proprietary background data and custom-funded integration works to vendor in perpetuity without license back.',
        compromise: 'Customer retains ownership of Customer Pre-Existing IP and Customer Data; Vendor retains generic platform improvements with perpetual non-exclusive royalty-free license to customer.',
        standardMarket: 'Customer owns work product/deliverables funded under SOW; Vendor owns platform core.'
    },
    {
        id: '3',
        section: 'Section 4.1 - Auto-Renewal & Escalation Mechanism',
        originalText: 'This Agreement automatically renews for successive 24-month terms unless cancelled via certified mail 90 days prior, with an automatic 15% annual price escalation upon each renewal.',
        riskLevel: 'MEDIUM',
        riskCategory: 'Sticky Renewal & Fee Creep',
        explanation: 'Long 24-month auto-lockin with 15% compound fee escalation far exceeding typical CPI/cost-of-living adjustments.',
        compromise: 'Annual (12-month) renewal with 30-day notice via standard electronic email; price escalation capped at trailing 12-month CPI index (maximum 4%).',
        standardMarket: '12-month auto-renewal with 30-day email notice, cap at 3-5% or CPI.'
    },
    {
        id: '4',
        section: 'Section 14.3 - Non-Compete & Employee Non-Solicitation',
        originalText: 'During the Term and for 24 months thereafter, Customer shall not directly or indirectly hire, solicit, or engage any employee, contractor, or affiliate of Vendor under penalty of $250,000 liquidated damages.',
        riskLevel: 'MEDIUM',
        riskCategory: 'Restrictive Covenant',
        explanation: '24-month window is overly broad and liquidated damages penalty is punitive and likely unenforceable in several jurisdictions (e.g. CA, NY).',
        compromise: 'Mutual non-solicitation restricted to 12 months, expressly excluding general public recruitment advertisements and unsolicited applications.',
        standardMarket: 'Mutual 12-month non-solicitation with safe harbor for general job postings.'
    }
];

export const SimulatorView: React.FC = () => {
    const navigate = useNavigate();
    const [strictness, setStrictness] = useState<number>(75); // 0 (Lenient) to 100 (Aggressive)
    const [selectedRole, setSelectedRole] = useState<'BUYER' | 'VENDOR' | 'NEUTRAL'>('BUYER');
    const [roastMode, setRoastMode] = useState<boolean>(false);
    const [selectedClause, setSelectedClause] = useState<RiskClause>(SAMPLE_CLAUSES[0]);
    const [resolvedClauses, setResolvedClauses] = useState<Set<string>>(new Set());

    // Calculate dynamic health score
    const totalClauses = SAMPLE_CLAUSES.length;
    const resolvedCount = resolvedClauses.size;
    const baseScore = 48; // starting risk score
    const currentScore = Math.min(100, Math.round(baseScore + ((resolvedCount / totalClauses) * 47) - ((strictness - 50) * 0.15)));

    const toggleResolve = (id: string) => {
        setResolvedClauses(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30">
            {/* Header / Nav */}
            <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => navigate('/')} 
                        className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    >
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-600/30">
                            LE
                        </div>
                        <span className="font-bold text-lg text-white">LegalEagle</span>
                    </button>
                    <span className="text-slate-500 text-sm">/</span>
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold tracking-wide">
                        <Sparkles className="w-3.5 h-3.5" />
                        Interactive Trust Simulator
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/free-audit')}
                        className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                    >
                        Free Contract Audit
                    </button>
                    <button
                        onClick={() => navigate('/')}
                        className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all shadow-md shadow-indigo-600/20 flex items-center gap-2"
                    >
                        Launch Full App <ArrowRight className="w-4 h-4" />
                    </button>
                </div>
            </header>

            {/* Main Interactive Workspace */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 flex flex-col gap-6">
                {/* Intro Hero Card */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 p-6 md:p-8">
                    <div className="max-w-3xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-medium mb-3">
                            <Scale className="w-3.5 h-3.5 text-indigo-400" />
                            Multi-Agent Contract Negotiation Simulator
                        </div>
                        <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">
                            Simulate Legal Posture & Compromises in Real-Time
                        </h1>
                        <p className="text-slate-400 text-sm md:text-base mt-2 leading-relaxed">
                            Adjust review strictness, switch your negotiation perspective, and test LegalEagle's AI compromise engine against predatory vendor clauses.
                        </p>
                    </div>

                    {/* Quick Metric Bar */}
                    <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                            <span className="text-xs text-slate-400">Contract Health Score</span>
                            <div className="text-2xl font-bold flex items-baseline gap-2 mt-1">
                                <span className={currentScore >= 80 ? 'text-emerald-400' : currentScore >= 60 ? 'text-amber-400' : 'text-rose-400'}>
                                    {currentScore}/100
                                </span>
                                <span className="text-xs text-slate-500 font-normal">
                                    {currentScore >= 80 ? 'Low Risk' : currentScore >= 60 ? 'Moderate' : 'High Liability'}
                                </span>
                            </div>
                        </div>

                        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                            <span className="text-xs text-slate-400">Identified Traps</span>
                            <div className="text-2xl font-bold text-rose-400 mt-1">
                                {SAMPLE_CLAUSES.length - resolvedCount} <span className="text-xs text-slate-500 font-normal">remaining</span>
                            </div>
                        </div>

                        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                            <span className="text-xs text-slate-400">Compromises Applied</span>
                            <div className="text-2xl font-bold text-indigo-400 mt-1">
                                {resolvedCount} <span className="text-xs text-slate-500 font-normal">/ {totalClauses}</span>
                            </div>
                        </div>

                        <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                            <span className="text-xs text-slate-400">Active Bias Lens</span>
                            <div className="text-sm font-semibold text-slate-200 mt-2 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                {selectedRole === 'BUYER' ? 'Buyer / Licensee Shield' : selectedRole === 'VENDOR' ? 'Vendor / Licensor Shield' : 'Balanced Commercial Neutral'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Simulation Control Knobs */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Perspective Selector */}
                    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                <Scale className="w-4 h-4 text-indigo-400" />
                                Review Perspective
                            </label>
                            <p className="text-xs text-slate-500 mt-1">
                                Configures AI agent bias when detecting predatory clauses.
                            </p>
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-4">
                            {(['BUYER', 'VENDOR', 'NEUTRAL'] as const).map(role => (
                                <button
                                    key={role}
                                    onClick={() => setSelectedRole(role)}
                                    className={`py-2 text-xs font-semibold rounded-lg border transition-all ${
                                        selectedRole === role
                                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                                            : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                                    }`}
                                >
                                    {role === 'BUYER' ? 'Buyer' : role === 'VENDOR' ? 'Vendor' : 'Neutral'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Strictness Slider */}
                    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                    <Sliders className="w-4 h-4 text-indigo-400" />
                                    Risk Tolerance Threshold
                                </label>
                                <span className="text-xs font-bold text-indigo-400">{strictness}%</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                                Adjusts strictness of Redline warnings & indemnity triggers.
                            </p>
                        </div>
                        <div className="mt-4">
                            <input 
                                type="range" 
                                min="20" 
                                max="100" 
                                value={strictness}
                                onChange={(e) => setStrictness(Number(e.target.value))}
                                className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                            />
                            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                                <span>Fast-Track Commercial</span>
                                <span>Standard Enterprise</span>
                                <span>Zero-Tolerance Legal</span>
                            </div>
                        </div>
                    </div>

                    {/* Roast Mode Toggle */}
                    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                                    <Flame className="w-4 h-4 text-amber-500" />
                                    Roast & Stress-Test Mode
                                </label>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${roastMode ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
                                    {roastMode ? 'ACTIVE' : 'OFF'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                                Unfiltered ruthless partner critique to identify edge-case traps.
                            </p>
                        </div>
                        <button
                            onClick={() => setRoastMode(!roastMode)}
                            className={`mt-4 w-full py-2 px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-2 transition-all ${
                                roastMode 
                                    ? 'bg-gradient-to-r from-amber-600 to-rose-600 border-amber-500 text-white shadow-md' 
                                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                            }`}
                        >
                            <Flame className={`w-3.5 h-3.5 ${roastMode ? 'animate-bounce text-yellow-200' : 'text-slate-400'}`} />
                            {roastMode ? 'Disable Roast Mode' : 'Engage Ruthless Roast Mode'}
                        </button>
                    </div>
                </div>

                {/* Interactive Split View: Clause Inspection & Redline Generator */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Clause List (5 Cols) */}
                    <div className="lg:col-span-5 flex flex-col gap-3">
                        <div className="flex items-center justify-between px-1">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Detected High-Risk Provisions ({SAMPLE_CLAUSES.length})
                            </span>
                            <span className="text-xs text-slate-500">Click to inspect</span>
                        </div>

                        {SAMPLE_CLAUSES.map(clause => {
                            const isResolved = resolvedClauses.has(clause.id);
                            const isSelected = selectedClause.id === clause.id;

                            return (
                                <div
                                    key={clause.id}
                                    onClick={() => setSelectedClause(clause)}
                                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                                        isSelected 
                                            ? 'bg-slate-800/90 border-indigo-500 shadow-lg shadow-indigo-950/50' 
                                            : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2 mb-2">
                                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                            isResolved 
                                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                                : clause.riskLevel === 'HIGH'
                                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                        }`}>
                                            {isResolved ? (
                                                <>
                                                    <CheckCircle2 className="w-3 h-3" /> Compromise Applied
                                                </>
                                            ) : (
                                                <>
                                                    <AlertTriangle className="w-3 h-3" /> {clause.riskCategory}
                                                </>
                                            )}
                                        </span>

                                        <span className="text-[11px] text-slate-500">
                                            {clause.section.split(' - ')[0]}
                                        </span>
                                    </div>

                                    <h4 className="text-sm font-semibold text-slate-200 line-clamp-1">
                                        {clause.section}
                                    </h4>

                                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 italic font-mono bg-slate-950/50 p-2 rounded border border-slate-800/50">
                                        "{clause.originalText}"
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    {/* Detailed Analysis & Compromise Editor (7 Cols) */}
                    <div className="lg:col-span-7 bg-slate-900 rounded-xl border border-slate-800 p-6 flex flex-col gap-5">
                        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                            <div>
                                <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">
                                    Simulated Clause Analysis
                                </span>
                                <h3 className="text-lg font-bold text-white mt-0.5">
                                    {selectedClause.section}
                                </h3>
                            </div>
                            <button
                                onClick={() => toggleResolve(selectedClause.id)}
                                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                                    resolvedClauses.has(selectedClause.id)
                                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                        : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/30'
                                }`}
                            >
                                {resolvedClauses.has(selectedClause.id) ? (
                                    <>
                                        <CheckCircle2 className="w-4 h-4" /> Revert Compromise
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-4 h-4" /> Apply AI Compromise
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Unfiltered Legal Risk Diagnosis */}
                        <div className={`p-4 rounded-xl border text-sm ${
                            roastMode 
                                ? 'bg-amber-950/20 border-amber-600/40 text-amber-200' 
                                : 'bg-slate-950/70 border-slate-800 text-slate-300'
                        }`}>
                            <div className="flex items-center gap-2 font-semibold text-xs mb-1">
                                {roastMode ? (
                                    <>
                                        <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
                                        <span className="text-amber-400 uppercase tracking-wider">Ruthless Roast Diagnosis</span>
                                    </>
                                ) : (
                                    <>
                                        <Shield className="w-4 h-4 text-indigo-400" />
                                        <span className="text-indigo-400 uppercase tracking-wider">Legal Vulnerability Analysis</span>
                                    </>
                                )}
                            </div>
                            <p className="text-xs md:text-sm leading-relaxed">
                                {roastMode 
                                    ? `This clause is highway robbery disguised as standard boilerplate. ${selectedClause.explanation} You're signing over your business on a silver platter.`
                                    : selectedClause.explanation}
                            </p>
                        </div>

                        {/* Side-by-side or Replacement Comparison */}
                        <div className="flex flex-col gap-3">
                            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Original Draft vs. AI Redline Compromise
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="p-4 rounded-xl bg-slate-950 border border-rose-900/30">
                                    <div className="text-[11px] font-bold text-rose-400 uppercase mb-2 flex items-center gap-1.5">
                                        <AlertTriangle className="w-3.5 h-3.5" /> Original (Predatory)
                                    </div>
                                    <p className="text-xs text-rose-200/90 font-mono leading-relaxed bg-rose-950/20 p-2.5 rounded border border-rose-900/30">
                                        {selectedClause.originalText}
                                    </p>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-950 border border-emerald-900/30">
                                    <div className="text-[11px] font-bold text-emerald-400 uppercase mb-2 flex items-center gap-1.5">
                                        <Sparkles className="w-3.5 h-3.5" /> LegalEagle Suggested Redline
                                    </div>
                                    <p className="text-xs text-emerald-200/90 font-mono leading-relaxed bg-emerald-950/20 p-2.5 rounded border border-emerald-900/30">
                                        {selectedClause.compromise}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Market Standard Anchor */}
                        <div className="p-3.5 rounded-lg bg-slate-950/50 border border-slate-800 text-xs flex items-center justify-between text-slate-400">
                            <div className="flex items-center gap-2">
                                <Scale className="w-4 h-4 text-slate-500" />
                                <span>Market Benchmark: <strong className="text-slate-300 font-medium">{selectedClause.standardMarket}</strong></span>
                            </div>
                            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400">Validated 2026</span>
                        </div>

                        {/* CTA Bar */}
                        <div className="mt-2 pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <span className="text-xs text-slate-500">
                                Ready to run your firm's custom agreements through the full analyzer?
                            </span>
                            <button
                                onClick={() => navigate('/')}
                                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2"
                            >
                                Analyze Live Document <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};
