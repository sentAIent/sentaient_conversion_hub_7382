import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, CheckCircle2, FileText, Download, RefreshCw, Scale, AlertCircle } from 'lucide-react';

export default function ComplianceSentry() {
    const [isScanning, setIsScanning] = useState(false);
    const [auditSuccess, setAuditSuccess] = useState(false);
    const [overallScore, setOverallScore] = useState(0);
    const [storeSummary, setStoreSummary] = useState(null);
    const [checklist, setChecklist] = useState([]);
    const [error, setError] = useState(null);

    const runLiveComplianceAudit = useCallback(async (showSuccessBanner = false) => {
        setIsScanning(true);
        setError(null);
        try {
            const [portfolioRes, storeRes] = await Promise.all([
                fetch('/api/matrix/evaluate-portfolio', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ clientId: 'sentaient', targetIds: ['matrix'], scanSource: 'local' }),
                }),
                fetch('/api/matrix/audit-store-compliance', { method: 'POST' }),
            ]);

            if (!portfolioRes.ok) throw new Error(`Portfolio HTTP ${portfolioRes.status}`);
            const portfolioJson = await portfolioRes.json();
            const matrixApp = portfolioJson.apps?.[0];
            setOverallScore(matrixApp?.overallPercentage || 0);

            if (storeRes.ok) {
                const storeJson = await storeRes.json();
                setStoreSummary(storeJson.summary || null);
            }

            const targetSections = (matrixApp?.sections || []).filter((s) =>
                s.id === 'legal_docs' || s.id === 'mirza_deep_compliance'
            );
            const liveItems = targetSections.flatMap((sec) =>
                (sec.items || []).map((item, idx) => ({
                    id: `${sec.id}_${idx}`,
                    category: sec.id === 'legal_docs' ? 'Legal & WCAG AA' : 'Store & EU 2026+',
                    item: item.label,
                    status: item.done ? 'pass' : 'fail',
                    detail: item.detail || item.hint || '',
                }))
            );
            setChecklist(liveItems);
            if (showSuccessBanner) setAuditSuccess(true);
        } catch (err) {
            setError(`Compliance audit failed: ${err.message}`);
        } finally {
            setIsScanning(false);
        }
    }, []);

    useEffect(() => {
        runLiveComplianceAudit(false);
    }, [runLiveComplianceAudit]);

    const passedCount = checklist.filter((c) => c.status === 'pass').length;
    const totalCount = checklist.length;
    const legalPct = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

    const handleDownloadCertificate = (format = 'html') => {
        const timestamp = new Date().toISOString();
        if (format === 'json') {
            const blob = new Blob(
                [JSON.stringify({ standard: 'WCAG 2.1 AA + EU AI Act + Store Compliance', timestamp, overallScore, legalPct, checks: checklist }, null, 2)],
                { type: 'application/json' }
            );
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'compliance-certificate.json';
            a.click();
            URL.revokeObjectURL(url);
            return;
        }
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>Compliance Certificate</title></head><body style="font-family:sans-serif;padding:40px;max-width:720px;margin:auto;"><h1>Accessibility, Legal &amp; Store Compliance Report</h1><p><strong>Generated:</strong> ${timestamp}</p><p><strong>Overall Score:</strong> ${overallScore}% | <strong>Legal &amp; Security Checks:</strong> ${passedCount}/${totalCount}</p><hr/><ul>${checklist.map((r) => `<li><strong>${r.item}</strong> (${r.status}): ${r.detail}</li>`).join('')}</ul></body></html>`;
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'compliance-certificate.html';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        <Scale size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            ADA &amp; Regulatory Compliance Sentry
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                WCAG 2.1 AA • EU AI Act • Store
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Live Matrix Repo Legal, Accessibility &amp; Mobile Store Verification</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => runLiveComplianceAudit(true)}
                        disabled={isScanning}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            isScanning
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                        }`}
                    >
                        {isScanning ? <RefreshCw size={13} className="animate-spin" /> : <ShieldCheck size={13} />}
                        {isScanning ? 'Auditing Repo...' : 'Run Full Compliance Audit'}
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {error && (
                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-xs text-red-300">
                        <AlertCircle size={15} />
                        <span>{error}</span>
                    </div>
                )}

                {auditSuccess && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-400">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={16} />
                            <span>Live audit refreshed: {passedCount}/{totalCount} Legal &amp; Security controls passing ({overallScore}% portfolio total).</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleDownloadCertificate('html')}
                            className="flex items-center gap-1 font-semibold underline text-[11px]"
                        >
                            Download Report <Download size={12} />
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Legal &amp; Security Score</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{legalPct}%</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Checks Verified</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{passedCount} / {totalCount}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Matrix Overall</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">{overallScore}%</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Store Native Rules</p>
                        <p className="text-xl font-bold text-cyan-400 mt-1">
                            {storeSummary ? `${storeSummary.passCount}/${storeSummary.total}` : '—'}
                        </p>
                    </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-between">
                        <span>Live Legal, Accessibility &amp; Mobile Store Controls</span>
                        <span className="font-mono text-[10px] text-slate-500">Backed by /api/matrix/evaluate-portfolio</span>
                    </div>
                    <div className="divide-y divide-slate-800/70 text-xs max-h-80 overflow-y-auto">
                        {checklist.map((c) => (
                            <div key={c.id} className="p-3.5 flex items-start justify-between gap-4 hover:bg-slate-800/30 transition-colors">
                                <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                            {c.category}
                                        </span>
                                        <h4 className="font-bold text-slate-200">{c.item}</h4>
                                    </div>
                                    <p className="text-xs text-slate-400 break-words">{c.detail}</p>
                                </div>
                                <span
                                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold shrink-0 ${
                                        c.status === 'pass'
                                            ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                                            : 'text-amber-300 bg-amber-500/10 border border-amber-500/30'
                                    }`}
                                >
                                    {c.status === 'pass' ? 'VERIFIED' : 'PENDING'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <FileText size={14} className="text-indigo-400" />
                        Compliance Ledger: <strong>Live file &amp; attestation evidence synced from workspace.</strong>
                    </span>
                    <button
                        type="button"
                        onClick={() => handleDownloadCertificate('json')}
                        className="text-indigo-400 hover:text-indigo-300 font-semibold underline flex items-center gap-1"
                    >
                        Export Certificate <Download size={11} />
                    </button>
                </div>
            </div>
        </div>
    );
}
