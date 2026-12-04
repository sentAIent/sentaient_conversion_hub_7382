import React, { useState, useRef } from 'react';
import { Mic, MicOff, Code2, CheckCircle2, RefreshCw, Wand2, Copy, Check } from 'lucide-react';

export default function VoiceDevPod() {
    const [isListening, setIsListening] = useState(false);
    const [isExecuting, setIsExecuting] = useState(false);
    const [speechPrompt, setSpeechPrompt] = useState('matrix');
    const [scanResult, setScanResult] = useState(null);
    const [copied, setCopied] = useState(false);
    const recognitionRef = useRef(null);

    const toggleVoiceInput = () => {
        const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
        if (!SpeechRec) {
            setIsListening(false);
            return;
        }
        if (isListening && recognitionRef.current) {
            recognitionRef.current.stop();
            setIsListening(false);
            return;
        }
        const rec = new SpeechRec();
        rec.lang = 'en-US';
        rec.onresult = (e) => {
            const transcript = e.results?.[0]?.[0]?.transcript || '';
            if (transcript) setSpeechPrompt(transcript);
            setIsListening(false);
        };
        rec.onerror = () => setIsListening(false);
        rec.onend = () => setIsListening(false);
        recognitionRef.current = rec;
        rec.start();
        setIsListening(true);
    };

    const handleExecuteVoiceAudit = async () => {
        setIsExecuting(true);
        try {
            const query = speechPrompt.trim() || 'autofix';
            const [zeroMockRes, searchRes, dryFixRes] = await Promise.all([
                fetch('/api/matrix/zero-mock-scan', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ target: 'matrix/src' }),
                }),
                fetch('/api/matrix/workspace-search', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query, maxResults: 5 }),
                }),
                fetch('/api/matrix/readiness/autofix', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ clientId: 'sentaient', targetId: 'matrix', dryRun: true }),
                }),
            ]);
            setScanResult({
                query,
                zeroMock: zeroMockRes.ok ? await zeroMockRes.json() : null,
                search: searchRes.ok ? await searchRes.json() : null,
                dryFix: dryFixRes.ok ? await dryFixRes.json() : null,
            });
        } finally {
            setIsExecuting(false);
        }
    };

    const handleCopy = async () => {
        if (!scanResult) return;
        try {
            await navigator.clipboard?.writeText(JSON.stringify(scanResult, null, 2));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                        <Code2 size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Voice &amp; Query DevPod</h3>
                        <p className="text-[11px] text-slate-400">WebSpeech Input + Live Code Search &amp; Tier A Check</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={toggleVoiceInput}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border ${
                            isListening ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                        }`}
                    >
                        {isListening ? <Mic size={13} /> : <MicOff size={13} />}
                        {isListening ? 'Listening...' : 'Voice'}
                    </button>
                    <button
                        type="button"
                        onClick={handleExecuteVoiceAudit}
                        disabled={isExecuting}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white flex items-center gap-1.5"
                    >
                        {isExecuting ? <RefreshCw size={13} className="animate-spin" /> : <Wand2 size={13} />}
                        {isExecuting ? 'Running...' : 'Run Live Query'}
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-3">
                <input
                    type="text"
                    value={speechPrompt}
                    onChange={(e) => setSpeechPrompt(e.target.value)}
                    placeholder="Enter symbol or keyword to audit..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />

                {scanResult && (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="font-mono text-emerald-400 flex items-center gap-1.5">
                                <CheckCircle2 size={13} />
                                Matches: {scanResult.search?.totalMatches ?? 0} · Timers: {scanResult.zeroMock?.counts?.timers ?? 0} · Pending Tier A: {scanResult.dryFix?.summary?.fixed ?? 0}
                            </span>
                            <button type="button" onClick={handleCopy} className="px-2 py-0.5 rounded bg-slate-800 text-[11px] flex items-center gap-1">
                                {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                                {copied ? 'Copied!' : 'Copy JSON'}
                            </button>
                        </div>
                        <div className="space-y-1 max-h-40 overflow-y-auto font-mono text-[11px] text-slate-400">
                            {(scanResult.search?.results || []).map((r, i) => (
                                <div key={`${r.file}-${r.line}-${i}`} className="truncate">{r.file}:{r.line} — {r.snippet}</div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
