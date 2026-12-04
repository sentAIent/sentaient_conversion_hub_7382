import React, { useState } from 'react';
import { UploadCloud, FileText, Search, Database, Loader2, Sparkles } from 'lucide-react';

export default function RAGDocumentHub() {
    const [uploadedDocs, setUploadedDocs] = useState([]);
    const [isDragging, setIsDragging] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchReport, setSearchReport] = useState(null);
    const [error, setError] = useState(null);

    const handleFiles = (fileList) => {
        for (const file of Array.from(fileList || [])) {
            const reader = new FileReader();
            reader.onload = () => {
                setUploadedDocs((prev) => [
                    {
                        id: `${file.name}-${Date.now()}`,
                        name: file.name,
                        size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                        content: String(reader.result || ''),
                    },
                    ...prev,
                ]);
            };
            reader.readAsText(file);
        }
    };

    const runWorkspaceSearch = async () => {
        const q = searchQuery.trim();
        if (!q) return;
        setIsSearching(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/workspace-search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: q, maxResults: 20 }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

            const needle = q.toLowerCase();
            const localHits = uploadedDocs
                .filter((d) => d.content.toLowerCase().includes(needle))
                .map((d) => ({ file: `uploaded:${d.name}`, line: 1, snippet: d.content.slice(0, 120) }));

            setSearchReport({
                ...data,
                results: [...localHits, ...(data.results || [])],
            });
        } catch (err) {
            setError(`Search failed: ${err.message}`);
        } finally {
            setIsSearching(false);
        }
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Database size={18} className="text-indigo-400" />
                    <h3 className="font-bold text-slate-200 text-sm">Workspace &amp; Document Search Hub</h3>
                </div>
                <div className="text-[10px] font-mono bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded border border-indigo-500/20 flex items-center gap-1.5">
                    <Sparkles size={12} />
                    Live Code &amp; Text Index
                </div>
            </div>

            <div className="flex flex-col md:flex-row flex-1">
                <div className="w-full md:w-2/5 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/50 p-4 flex flex-col gap-4">
                    <label
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
                        className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${isDragging ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-700 bg-slate-900 hover:border-slate-500'}`}
                    >
                        <UploadCloud size={26} className={isDragging ? 'text-indigo-400' : 'text-slate-500'} />
                        <p className="text-xs font-semibold text-slate-300 mt-2">Drop or Select Text / Markdown / JSON</p>
                        <input type="file" multiple accept=".txt,.md,.json,.csv,.mjs,.js,.jsx" onChange={(e) => handleFiles(e.target.files)} className="hidden" />
                    </label>

                    <div className="space-y-2">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Uploaded Client Docs ({uploadedDocs.length})</h4>
                        {uploadedDocs.length === 0 ? (
                            <p className="text-xs text-slate-500">Searching live Matrix `src/`, `server/`, and `tests/` by default.</p>
                        ) : (
                            uploadedDocs.map((doc) => (
                                <div key={doc.id} className="flex items-center justify-between p-2.5 bg-slate-800/50 rounded-lg border border-slate-700 text-xs">
                                    <span className="flex items-center gap-2 truncate"><FileText size={14} className="text-indigo-400 shrink-0" />{doc.name}</span>
                                    <span className="text-[10px] font-mono text-emerald-400">{doc.size}</span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="w-full md:w-3/5 p-4 flex flex-col bg-[#0b0c10] space-y-3">
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') runWorkspaceSearch(); }}
                                placeholder="Search codebase & uploaded docs (e.g. autofix, Stripe)..."
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={runWorkspaceSearch}
                            disabled={isSearching}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50"
                        >
                            {isSearching ? <Loader2 size={14} className="animate-spin" /> : 'Search'}
                        </button>
                    </div>

                    {error && <div className="text-xs text-red-400 font-mono">{error}</div>}

                    <div className="flex-1 max-h-64 overflow-y-auto space-y-2 pr-1">
                        {searchReport && (
                            <div className="text-[11px] font-mono text-indigo-300">
                                Found {searchReport.totalMatches} matches across {searchReport.filesScanned} workspace files:
                            </div>
                        )}
                        {(searchReport?.results || []).map((r, i) => (
                            <div key={`${r.file}-${r.line}-${i}`} className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-xs space-y-1">
                                <div className="font-mono text-[11px] text-cyan-300">{r.file}:{r.line}</div>
                                <div className="font-mono text-[11px] text-slate-400 truncate">{r.snippet}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
