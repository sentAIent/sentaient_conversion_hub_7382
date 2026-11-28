import React, { useState, useMemo, useEffect } from 'react';
import { 
    GitCompare, 
    Upload, 
    AlertTriangle, 
    ShieldAlert, 
    Download, 
    Layers, 
    Columns, 
    Copy,
    Check,
    FileText
} from 'lucide-react';
import { parseDocument } from '@/utils/documentParser';
import { computeContractDiff, type DiffResult } from '@/utils/diffEngine';
import { notifyStealthTrickDetected } from '@/services/webhookService';
import { exportToWord } from '@/services/exportService';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';
import type { Theme, Recommendation, Severity } from '@/types';

interface ContractDiffViewProps {
    currentTheme?: Theme;
    initialTextA?: string;
    initialTextB?: string;
}

export const ContractDiffView: React.FC<ContractDiffViewProps> = ({
    initialTextA = '',
    initialTextB = ''
}) => {
    const [textA, setTextA] = useState(initialTextA || '');
    const [textB, setTextB] = useState(initialTextB || '');
    const [nameA, setNameA] = useState('Draft A (Original)');
    const [nameB, setNameB] = useState('Draft B (Counterparty Revised)');
    const [viewMode, setViewMode] = useState<'sideBySide' | 'unified'>('sideBySide');
    const [isParsingA, setIsParsingA] = useState(false);
    const [isParsingB, setIsParsingB] = useState(false);
    const [copied, setCopied] = useState(false);

    const fileInputRefA = React.useRef<HTMLInputElement>(null);
    const fileInputRefB = React.useRef<HTMLInputElement>(null);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'A' | 'B') => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (target === 'A') {
            setIsParsingA(true);
            try {
                const content = await parseDocument(file);
                setTextA(content);
                setNameA(file.name);
                toast.success(`Loaded ${file.name} as Draft A`);
            } catch (err: any) {
                toast.error(`Failed to parse file: ${err.message}`);
            } finally {
                setIsParsingA(false);
            }
        } else {
            setIsParsingB(true);
            try {
                const content = await parseDocument(file);
                setTextB(content);
                setNameB(file.name);
                toast.success(`Loaded ${file.name} as Draft B`);
            } catch (err: any) {
                toast.error(`Failed to parse file: ${err.message}`);
            } finally {
                setIsParsingB(false);
            }
        }
    };

    // Compute diff and sneaky trick alerts
    const diff: DiffResult = useMemo(() => {
        return computeContractDiff(textA, textB);
    }, [textA, textB]);

    useEffect(() => {
        if (diff.trickAlerts.length > 0 && textA && textB) {
            const top = diff.trickAlerts[0];
            notifyStealthTrickDetected(nameB, top.title, top.explanation).catch(() => {});
        }
    }, [diff.trickAlerts.length, textA, textB, nameB]);

    const handleExportMemo = () => {
        if (!textA || !textB) {
            toast.error('Please provide both contract drafts to generate comparison memo.');
            return;
        }

        const doc = new jsPDF();
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text('LEGAL EAGLE - CONTRACT REVISION AUDIT MEMORANDUM', 14, 20);

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
        doc.text(`Original Draft: ${nameA}`, 14, 34);
        doc.text(`Counterparty Draft: ${nameB}`, 14, 40);
        doc.text(`Similarity: ${diff.similarityScore}% | Added Tokens: ${diff.addedCount} | Removed Tokens: ${diff.deletedCount}`, 14, 46);

        let y = 56;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('COUNTERPARTY TRICK DETECTOR FINDINGS', 14, y);
        y += 8;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        if (diff.trickAlerts.length === 0) {
            doc.text('✓ No stealth modification patterns detected. Changes appear within standard drafting bounds.', 14, y);
            y += 8;
        } else {
            for (const alert of diff.trickAlerts) {
                if (y > 270) {
                    doc.addPage();
                    y = 20;
                }
                doc.setFont('helvetica', 'bold');
                doc.text(`[${alert.severity}] ${alert.title}`, 14, y);
                y += 5;
                doc.setFont('helvetica', 'normal');
                const splitDesc = doc.splitTextToSize(alert.explanation, 180);
                doc.text(splitDesc, 14, y);
                y += splitDesc.length * 5 + 4;
            }
        }

        doc.save(`Contract_Diff_Memo_${Date.now()}.pdf`);
        toast.success('Downloaded Contract Diff Audit Memo (PDF)');
    };

    const handleExportWordRedline = async () => {
        if (!textA || !textB) {
            toast.error('Please provide both contract drafts to export Word Track Changes.');
            return;
        }

        try {
            // Convert diff parts into recommendations for docx generator
            const recs: Recommendation[] = diff.trickAlerts.map((alert, idx) => ({
                id: idx + 1,
                section: alert.category,
                severity: (alert.severity === 'CRITICAL' ? 'Critical' : alert.severity === 'HIGH' ? 'High' : 'Medium') as Severity,
                category: 'Stealth Modification',
                title: alert.title,
                currentText: alert.originalSnippet || textA.slice(0, 100),
                proposedText: alert.revisedSnippet || textB.slice(0, 100),
                legalBasis: alert.explanation,
                scoreImpact: 10,
                accepted: true
            }));

            await exportToWord(textA, recs, `${nameA.replace(/\.[^/.]+$/, "")}_Redline_Comparison`);
            toast.success('Exported Track-Changes Word (.docx) Redline!');
        } catch (err: any) {
            toast.error(`Export to Word failed: ${err.message}`);
        }
    };

    const handleCopySummary = () => {
        const summaryText = `Legal Eagle Contract Diff Summary:\nDraft A: ${nameA}\nDraft B: ${nameB}\nSimilarity: ${diff.similarityScore}%\nTricks Found: ${diff.trickAlerts.length}\n${diff.trickAlerts.map(a => `• [${a.severity}] ${a.title}: ${a.explanation}`).join('\n')}`;
        navigator.clipboard.writeText(summaryText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success('Copied diff summary to clipboard!');
    };

    const loadSampleDiff = () => {
        setTextA(`1. Term. This Agreement shall commence on the Effective Date and continue for a period of one (1) year.
2. Liability. In no event shall either party's aggregate liability exceed the total fees paid under this Agreement in the preceding 12 months.
3. Termination. Either party may terminate this Agreement upon sixty (60) days prior written notice for convenience.
4. Non-Compete. Neither party shall be restricted from competing in any market.`);
        
        setTextB(`1. Term. This Agreement shall commence on the Effective Date and automatically renew for successive 1-year terms unless canceled.
2. Liability. In no event shall Provider's aggregate liability exceed $500, while Client's liability remains unlimited.
3. Termination. Provider may terminate upon ten (10) days written notice; Client has no right of termination for convenience.
4. Non-Compete. Client agrees not to engage in any competitive business activities within North America for a period of two (2) years.`);
        
        setNameA('Original SaaS Master Agreement.txt');
        setNameB('Counterparty_Revised_Draft_v2.docx');
        toast.success('Loaded sample comparison data with detected stealth changes.');
    };

    return (
        <div className="flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden">
            {/* Header Toolbar */}
            <div className="p-4 border-b border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                        <GitCompare className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold flex items-center gap-2">
                            Contract Version Diff & Counterparty Trick Detector
                        </h1>
                        <p className="text-xs text-slate-400">
                            Detect stealth clause swaps, gutted liability caps, and unilateral traps between drafts.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadSampleDiff}
                        className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition"
                    >
                        Load Sample
                    </button>

                    <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
                        <button
                            onClick={() => setViewMode('sideBySide')}
                            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition ${viewMode === 'sideBySide' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            <Columns className="w-3.5 h-3.5" /> Side-by-Side
                        </button>
                        <button
                            onClick={() => setViewMode('unified')}
                            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition ${viewMode === 'unified' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            <Layers className="w-3.5 h-3.5" /> Unified Redline
                        </button>
                    </div>

                    <button
                        onClick={handleCopySummary}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition"
                    >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        Copy Summary
                    </button>

                    <button
                        onClick={handleExportWordRedline}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-md transition"
                    >
                        <FileText className="w-3.5 h-3.5" /> Export Redline (.docx)
                    </button>

                    <button
                        onClick={handleExportMemo}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-md transition"
                    >
                        <Download className="w-3.5 h-3.5" /> Export Memo (PDF)
                    </button>
                </div>
            </div>

            {/* Trick Detector Alert Banner */}
            {diff.trickAlerts.length > 0 && (
                <div className="bg-red-950/40 border-b border-red-800/50 p-3 px-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 animate-pulse" />
                        <div>
                            <span className="text-xs font-bold text-red-400 uppercase tracking-wider">
                                Trick Detector Alert: {diff.trickAlerts.length} Stealth Trap{diff.trickAlerts.length > 1 ? 's' : ''} Identified
                            </span>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {diff.trickAlerts.map((a, idx) => (
                                    <span key={idx} className="inline-flex items-center gap-1 text-[11px] bg-red-900/40 text-red-200 border border-red-700/60 px-2 py-0.5 rounded-md">
                                        <AlertTriangle className="w-3 h-3 text-red-400" />
                                        <strong>{a.title}</strong>
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="text-right shrink-0">
                        <div className="text-xs text-slate-400">Similarity Match</div>
                        <div className={`text-lg font-bold ${diff.similarityScore < 80 ? 'text-amber-400' : 'text-emerald-400'}`}>
                            {diff.similarityScore}%
                        </div>
                    </div>
                </div>
            )}

            {/* Input / Comparison Workspace */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Left: Draft A */}
                <div className="flex-1 flex flex-col border-r border-slate-800 min-w-0">
                    <div className="p-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2 truncate">
                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 truncate">
                                {nameA}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <input 
                                type="file" 
                                ref={fileInputRefA} 
                                onChange={(e) => handleFileUpload(e, 'A')} 
                                className="hidden" 
                                accept=".txt,.pdf,.docx,.md"
                            />
                            <button
                                onClick={() => fileInputRefA.current?.click()}
                                disabled={isParsingA}
                                className="flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition"
                            >
                                <Upload className="w-3 h-3" /> {isParsingA ? 'Parsing...' : 'Upload A'}
                            </button>
                        </div>
                    </div>
                    <textarea
                        value={textA}
                        onChange={(e) => setTextA(e.target.value)}
                        placeholder="Paste or upload original Draft A here..."
                        className="flex-1 w-full p-4 bg-slate-900/50 text-slate-200 font-mono text-xs resize-none outline-none focus:ring-1 ring-blue-500 border-none overflow-y-auto leading-relaxed"
                    />
                </div>

                {/* Right: Draft B */}
                <div className="flex-1 flex flex-col min-w-0">
                    <div className="p-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2 truncate">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 truncate">
                                {nameB}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <input 
                                type="file" 
                                ref={fileInputRefB} 
                                onChange={(e) => handleFileUpload(e, 'B')} 
                                className="hidden" 
                                accept=".txt,.pdf,.docx,.md"
                            />
                            <button
                                onClick={() => fileInputRefB.current?.click()}
                                disabled={isParsingB}
                                className="flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition"
                            >
                                <Upload className="w-3 h-3" /> {isParsingB ? 'Parsing...' : 'Upload B'}
                            </button>
                        </div>
                    </div>
                    <textarea
                        value={textB}
                        onChange={(e) => setTextB(e.target.value)}
                        placeholder="Paste or upload revised Draft B here..."
                        className="flex-1 w-full p-4 bg-slate-900/50 text-slate-200 font-mono text-xs resize-none outline-none focus:ring-1 ring-emerald-500 border-none overflow-y-auto leading-relaxed"
                    />
                </div>
            </div>

            {/* Bottom: Diff Visualizer Panel */}
            <div className="h-64 border-t border-slate-800 bg-slate-950 flex flex-col">
                <div className="p-2.5 px-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-4 font-mono">
                        <span className="flex items-center gap-1 text-emerald-400">
                            <strong>+{diff.addedCount}</strong> inserted
                        </span>
                        <span className="flex items-center gap-1 text-rose-400">
                            <strong>-{diff.deletedCount}</strong> deleted
                        </span>
                        <span>{diff.unchangedCount} unchanged tokens</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                        {viewMode === 'sideBySide' ? 'Displaying Token-Level Side-by-Side Highlight' : 'Displaying Unified Inline Redline'}
                    </div>
                </div>

                <div className="flex-1 p-4 overflow-y-auto font-mono text-xs leading-relaxed select-text">
                    {diff.tokens.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                            Paste or upload both drafts above to view token-level visual redline diff.
                        </div>
                    ) : (
                        <div className="whitespace-pre-wrap">
                            {diff.tokens.map((token, index) => {
                                if (token.type === 'insert') {
                                    return (
                                        <span 
                                            key={index} 
                                            className="bg-emerald-500/20 text-emerald-300 underline decoration-emerald-500 decoration-2 px-0.5 rounded font-semibold"
                                            title="Added in Draft B"
                                        >
                                            {token.value}
                                        </span>
                                    );
                                }
                                if (token.type === 'delete') {
                                    return (
                                        <span 
                                            key={index} 
                                            className="bg-rose-500/20 text-rose-400 line-through decoration-rose-500 decoration-2 px-0.5 rounded opacity-80"
                                            title="Removed from Draft A"
                                        >
                                            {token.value}
                                        </span>
                                    );
                                }
                                return <span key={index} className="text-slate-300">{token.value}</span>;
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
