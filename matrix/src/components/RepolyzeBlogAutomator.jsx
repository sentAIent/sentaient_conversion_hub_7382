import React, { useState } from 'react';
import { TrendingUp, Play, CheckCircle2, Loader2, Download, Copy, Check } from 'lucide-react';

export default function RepolyzeBlogAutomator() {
    const [loading, setLoading] = useState(false);
    const [blogDraft, setBlogDraft] = useState('');
    const [copied, setCopied] = useState(false);

    const generateLiveEngineeringDigest = async () => {
        setLoading(true);
        try {
            const [forensicsRes, radarRes] = await Promise.all([
                fetch('/api/matrix/git-forensics'),
                fetch('/api/matrix/radar'),
            ]);
            const forensics = forensicsRes.ok ? await forensicsRes.json() : null;
            const radar = radarRes.ok ? await radarRes.json() : null;

            const passing = forensics?.engineeringChecks?.filter((c) => c.passed).length || 0;
            const totalChecks = forensics?.engineeringChecks?.length || 0;
            const deadlines = (radar?.deadlines || []).slice(0, 5);
            const news = (radar?.updates || []).slice(0, 4);

            const md = [
                `# sentAIent Engineering & Store Compliance Digest (${new Date().toISOString().slice(0, 10)})`,
                '',
                '## Workspace Hygiene & Git Forensics',
                `- Commits audited: ${forensics?.scannedCommits ?? 0}`,
                `- Engineering checks passing: ${passing}/${totalChecks}`,
                `- Clobbered scope files pending: ${forensics?.totalPendingFiles ?? 0}`,
                '',
                '## Upcoming App Store & Regulatory Deadlines',
                ...(deadlines.length > 0
                    ? deadlines.map((d) => `- **${d.date} — ${d.title}**: ${d.action || d.summary || ''}`)
                    : ['- No urgent regulatory deadlines returned.']),
                '',
                '## Recent Policy & SOTA Radar Highlights',
                ...(news.length > 0
                    ? news.map((u) => `- [${u.source || 'Radar'}] **${u.title}**`)
                    : ['- Run Live Sweep in Intelligence Radar to fetch external RSS updates.']),
            ].join('\n');
            setBlogDraft(md);
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async () => {
        if (!blogDraft) return;
        try {
            await navigator.clipboard?.writeText(blogDraft);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <TrendingUp size={18} className="text-orange-500" />
                    <h3 className="font-bold text-sm">Engineering &amp; Policy Digest Generator</h3>
                </div>
                <button
                    type="button"
                    onClick={generateLiveEngineeringDigest}
                    disabled={loading}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white flex items-center gap-1.5"
                >
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    {loading ? 'Generating...' : 'Generate Live Digest'}
                </button>
            </div>

            <div className="flex-1 p-5 bg-[#0b0c10] space-y-3">
                {!blogDraft ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                        Click <strong>Generate Live Digest</strong> to compile real Markdown release &amp; compliance notes from Git Forensics and Policy Radar.
                    </div>
                ) : (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                                <CheckCircle2 size={15} /> Live Digest Ready
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleCopy}
                                    className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5"
                                >
                                    {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                    {copied ? 'Copied!' : 'Copy Markdown'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const blob = new Blob([blogDraft], { type: 'text/markdown;charset=utf-8' });
                                        const url = URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = 'matrix-engineering-digest.md';
                                        a.click();
                                        URL.revokeObjectURL(url);
                                    }}
                                    className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5"
                                >
                                    <Download size={12} /> Download .md
                                </button>
                            </div>
                        </div>
                        <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 whitespace-pre-wrap max-h-64 overflow-y-auto">
                            {blogDraft}
                        </pre>
                    </>
                )}
            </div>
        </div>
    );
}
