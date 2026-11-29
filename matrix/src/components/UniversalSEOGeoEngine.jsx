import React, { useState } from 'react';
import { Globe, Search, CheckCircle2, Copy, Download, RefreshCw } from 'lucide-react';

export default function UniversalSEOGeoEngine() {
    const [activeTab, setActiveTab] = useState('jsonld'); // 'jsonld' | 'geo_mirror' | 'deep_links'
    const [targetUrl, setTargetUrl] = useState('https://sentaient.com');
    const [isAuditing, setIsAuditing] = useState(false);
    const [auditData, setAuditData] = useState(null);
    const [auditError, setAuditError] = useState(null);
    const [copiedStatus, setCopiedStatus] = useState(false);

    const runLiveSeoAudit = async (e) => {
        e?.preventDefault();
        if (!targetUrl.trim()) return;
        setIsAuditing(true);
        setAuditError(null);
        try {
            const res = await fetch('/api/matrix/seo-audit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: targetUrl.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            setAuditData(data);
        } catch (err) {
            setAuditError(`Live fetch failed: ${err.message}`);
        } finally {
            setIsAuditing(false);
        }
    };

    const siteName = auditData?.title || 'Sentaient Matrix Lab';
    const siteDesc = auditData?.description || 'Autonomous software engineering, compliance, and conversion optimization suite.';

    const jsonLdPayload = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                name: siteName,
                url: auditData?.url || targetUrl,
                operatingSystem: 'iOS, Android, Web',
                applicationCategory: 'DeveloperApplication',
            },
            {
                '@type': 'Organization',
                name: siteName,
                url: auditData?.url || targetUrl,
                description: siteDesc,
            },
        ],
    }, null, 2);

    const geoMarkdownMirror = `# ${siteName}

> Generated Semantic Markdown Mirror for AI Search Engines (Perplexity, ChatGPT, Claude, Gemini)

- **URL:** ${auditData?.url || targetUrl}
- **Description:** ${siteDesc}
- **Canonical:** ${auditData?.canonical || targetUrl}
- **Structured Data Blocks Detected:** ${auditData?.jsonLdCount ?? 0}
`;

    const universalLinksPayload = JSON.stringify({
        'apple-app-site-association': {
            applinks: {
                apps: [],
                details: [{ appID: 'TEAMID.com.sentaient.matrix', paths: ['/matrix/*', '/app/*'] }],
            },
        },
        'assetlinks.json': [
            {
                relation: ['delegate_permission/common.handle_all_urls'],
                target: {
                    namespace: 'android_app',
                    package_name: 'com.sentaient.matrix',
                    sha256_cert_fingerprints: ['REPLACE_WITH_RELEASE_SHA256'],
                },
            },
        ],
    }, null, 2);

    const activeContent = activeTab === 'jsonld' ? jsonLdPayload : activeTab === 'geo_mirror' ? geoMarkdownMirror : universalLinksPayload;
    const activeFilename = activeTab === 'jsonld' ? 'schema.jsonld' : activeTab === 'geo_mirror' ? 'llms.txt' : 'universal-links.json';

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        setCopiedStatus(true);
        setTimeout(() => setCopiedStatus(false), 2000);
    };

    const handleDownload = (text, filename) => {
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-pink-500/10 border border-pink-500/20 text-pink-400">
                        <Globe size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Universal SEO, GEO &amp; Deep-Link Engine</h3>
                        <p className="text-[11px] text-slate-400">Live URL HTML/Meta Audit • Schema.org JSON-LD • AI llms.txt &amp; Universal Links</p>
                    </div>
                </div>

                <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs">
                    <button
                        onClick={() => setActiveTab('jsonld')}
                        className={`px-2.5 py-1 rounded font-medium transition-all ${activeTab === 'jsonld' ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        JSON-LD
                    </button>
                    <button
                        onClick={() => setActiveTab('geo_mirror')}
                        className={`px-2.5 py-1 rounded font-medium transition-all ${activeTab === 'geo_mirror' ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        llms.txt Mirror
                    </button>
                    <button
                        onClick={() => setActiveTab('deep_links')}
                        className={`px-2.5 py-1 rounded font-medium transition-all ${activeTab === 'deep_links' ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        Universal Links
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                <form onSubmit={runLiveSeoAudit} className="flex gap-2">
                    <input
                        type="url"
                        required
                        value={targetUrl}
                        onChange={(e) => setTargetUrl(e.target.value)}
                        placeholder="https://example.com"
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-pink-500 font-mono"
                    />
                    <button
                        type="submit"
                        disabled={isAuditing}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-pink-600 hover:bg-pink-500 text-white flex items-center gap-1.5 disabled:opacity-50"
                    >
                        {isAuditing ? <RefreshCw size={12} className="animate-spin" /> : <Search size={12} />}
                        {isAuditing ? 'Auditing...' : 'Audit Live URL'}
                    </button>
                </form>

                {auditError && (
                    <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-300 font-mono">
                        {auditError}
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">HTTP Status / TTFB</p>
                        <p className="text-lg font-bold text-emerald-400 mt-1">
                            {auditData ? `${auditData.status} (${auditData.latencyMs}ms)` : 'Not Audited'}
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">JSON-LD Blocks</p>
                        <p className="text-lg font-bold text-slate-100 mt-1">{auditData ? auditData.jsonLdCount : '—'}</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">H1 / Missing Alt</p>
                        <p className="text-lg font-bold text-indigo-400 mt-1">
                            {auditData ? `${auditData.h1Count} H1 / ${auditData.imgsMissingAlt} alt` : '—'}
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">OG / Canonical</p>
                        <p className="text-lg font-bold text-slate-200 mt-1">
                            {auditData ? `${auditData.ogTitle ? 'OG ✓' : 'No OG'} / ${auditData.canonical ? 'Can ✓' : 'No Can'}` : '—'}
                        </p>
                    </div>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
                        <span className="font-mono text-pink-400">{activeFilename}</span>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => handleCopy(activeContent)}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 text-[11px]"
                            >
                                {copiedStatus ? <CheckCircle2 size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                {copiedStatus ? 'Copied' : 'Copy'}
                            </button>
                            <button
                                onClick={() => handleDownload(activeContent, activeFilename)}
                                className="px-2.5 py-1 rounded bg-pink-600/20 hover:bg-pink-600/30 text-pink-300 border border-pink-500/30 flex items-center gap-1 text-[11px]"
                            >
                                <Download size={12} /> Download
                            </button>
                        </div>
                    </div>
                    <pre className="p-4 text-[11px] font-mono text-slate-300 whitespace-pre-wrap break-words overflow-x-auto max-h-96">
                        {activeContent}
                    </pre>
                </div>
            </div>
        </div>
    );
}
