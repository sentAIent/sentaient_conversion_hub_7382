import React, { useState } from 'react';
import { Sliders, ShieldCheck, Copy, Check, RefreshCw } from 'lucide-react';

export default function PersonaPromptStudio() {
    const [toneFormal, setToneFormal] = useState(80);
    const [conciseness, setConciseness] = useState(75);
    const [strictGrounding, setStrictGrounding] = useState(true);
    const [blockMockOutput, setBlockMockOutput] = useState(true);
    const [guardrailScan, setGuardrailScan] = useState(null);
    const [isChecking, setIsChecking] = useState(false);
    const [copied, setCopied] = useState(false);

    const compiledPrompt = [
        `Style: ${toneFormal >= 70 ? 'Executive & Direct' : 'Conversational'} (score ${toneFormal}/100).`,
        `Brevity Target: ${conciseness}/100.`,
        strictGrounding ? 'Grounding: Cite only verified file paths, line numbers, and observed test results.' : 'Grounding: Standard assistant mode.',
        blockMockOutput ? 'Safety Policy: Reject hardcoded mock arrays, placeholder secrets, and unverified external claims.' : 'Safety Policy: Standard.',
    ].join('\n');

    const handleValidateWorkspaceGuardrails = async () => {
        setIsChecking(true);
        try {
            const res = await fetch('/api/matrix/zero-mock-scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target: 'matrix/src' }),
            });
            if (res.ok) setGuardrailScan(await res.json());
        } finally {
            setIsChecking(false);
        }
    };

    const handleCopyPrompt = async () => {
        try {
            await navigator.clipboard?.writeText(compiledPrompt);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Sliders size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Agent Prompt &amp; Guardrail Studio
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                Zero-Mock Verified
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Compile System Guardrails &amp; Verify Workspace Code Hygiene</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleCopyPrompt}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-indigo-400" />}
                        {copied ? 'Copied!' : 'Copy Prompt'}
                    </button>
                    <button
                        type="button"
                        onClick={handleValidateWorkspaceGuardrails}
                        disabled={isChecking}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white flex items-center gap-1.5"
                    >
                        {isChecking ? <RefreshCw size={13} className="animate-spin" /> : <ShieldCheck size={13} />}
                        {isChecking ? 'Scanning...' : 'Validate Guardrails'}
                    </button>
                </div>
            </div>

            <div className="flex flex-col md:flex-row flex-1">
                <div className="w-full md:w-1/2 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/40 p-5 space-y-4">
                    <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                            <span className="text-slate-300 font-medium">Precision / Executive Tone</span>
                            <span className="text-indigo-400 font-mono font-bold">{toneFormal}%</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={toneFormal}
                            onChange={(e) => setToneFormal(Number(e.target.value))}
                            className="w-full h-1.5 bg-slate-800 rounded-lg accent-indigo-500 cursor-pointer"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                            <span className="text-slate-300 font-medium">Response Conciseness</span>
                            <span className="text-emerald-400 font-mono font-bold">{conciseness}%</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={conciseness}
                            onChange={(e) => setConciseness(Number(e.target.value))}
                            className="w-full h-1.5 bg-slate-800 rounded-lg accent-emerald-500 cursor-pointer"
                        />
                    </div>
                    <div className="space-y-2 pt-2 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                            <input type="checkbox" checked={strictGrounding} onChange={(e) => setStrictGrounding(e.target.checked)} className="accent-indigo-500" />
                            <span>Enforce strict evidence &amp; file-path grounding</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                            <input type="checkbox" checked={blockMockOutput} onChange={(e) => setBlockMockOutput(e.target.checked)} className="accent-indigo-500" />
                            <span>Enforce Zero-Mock &amp; Zero-Placeholder guard</span>
                        </label>
                    </div>
                </div>

                <div className="w-full md:w-1/2 p-5 bg-[#0a0d14] space-y-3">
                    <div className="text-[10px] font-mono uppercase text-slate-400">Compiled Guardrail Instruction</div>
                    <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-cyan-200 whitespace-pre-wrap">
                        {compiledPrompt}
                    </pre>
                    {guardrailScan && (
                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
                            Scanned {guardrailScan.filesScanned} files: {guardrailScan.counts?.mocks || 0} MOCK_ constants, {guardrailScan.counts?.timers || 0} timers, {guardrailScan.counts?.deadButtons || 0} dead buttons.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
