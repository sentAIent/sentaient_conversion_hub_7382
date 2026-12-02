import React, { useState, useEffect } from 'react';
import { Rocket, Apple, Play, Download, RefreshCw, CheckCircle2, XCircle, Copy, Check } from 'lucide-react';

export default function FastlaneAutopilot() {
    const [selectedLane, setSelectedLane] = useState('testflight'); // 'testflight' | 'google_play'
    const [status, setStatus] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    const inspectMobileToolchain = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('/api/matrix/mobile-build-check', { method: 'POST' });
            if (res.ok) setStatus(await res.json());
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        inspectMobileToolchain();
    }, []);

    const fastfileContent = selectedLane === 'testflight'
        ? `default_platform(:ios)\n\nplatform :ios do\n  lane :beta_apple do\n    match(type: "appstore")\n    build_app(workspace: "ios/App/App.xcworkspace", scheme: "App")\n    upload_to_testflight(skip_waiting_for_build_processing: true)\n  end\nend\n`
        : `default_platform(:android)\n\nplatform :android do\n  lane :internal_google do\n    gradle(task: "bundle", build_type: "Release", project_dir: "android/")\n    upload_to_play_store(track: "internal")\n  end\nend\n`;

    const handleDownloadFastfile = () => {
        const blob = new Blob([fastfileContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Fastfile';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-pink-500/10 border border-pink-500/20 text-pink-400">
                        <Rocket size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Fastlane CI/CD Autopilot</h3>
                        <p className="text-[11px] text-slate-400">Toolchain Inspector &amp; Real Fastfile Generator</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={inspectMobileToolchain}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} /> Refresh
                    </button>
                    <button
                        onClick={handleDownloadFastfile}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-pink-600 hover:bg-pink-500 text-white flex items-center gap-1.5"
                    >
                        <Download size={13} /> Download Fastfile
                    </button>
                    <button
                        type="button"
                        onClick={async () => {
                            try {
                                await navigator.clipboard?.writeText(fastfileContent);
                                setCopied(true);
                                setTimeout(() => setCopied(false), 2000);
                            } catch {}
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-cyan-400" />}
                        <span>{copied ? 'Copied!' : 'Copy Fastfile'}</span>
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
                        <span>fastlane CLI</span>
                        {status?.tools?.fastlane?.available ? <CheckCircle2 size={15} className="text-emerald-400" /> : <XCircle size={15} className="text-amber-400" />}
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
                        <span>fastlane/ folder</span>
                        {status?.hasFastlane ? <CheckCircle2 size={15} className="text-emerald-400" /> : <XCircle size={15} className="text-amber-400" />}
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
                        <span>Capacitor Ready</span>
                        {status?.hasCap ? <CheckCircle2 size={15} className="text-emerald-400" /> : <XCircle size={15} className="text-amber-400" />}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                    <button
                        onClick={() => setSelectedLane('testflight')}
                        className={`p-3.5 rounded-xl border text-left transition-all ${selectedLane === 'testflight' ? 'border-pink-500 bg-pink-500/10' : 'border-slate-800 bg-slate-900/70'}`}
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <Apple size={14} className="text-indigo-400" />
                            <h4 className="text-xs font-bold text-slate-200">lane :beta_apple</h4>
                        </div>
                        <p className="text-[11px] text-slate-400">Match certs, build .ipa, upload to TestFlight.</p>
                    </button>

                    <button
                        onClick={() => setSelectedLane('google_play')}
                        className={`p-3.5 rounded-xl border text-left transition-all ${selectedLane === 'google_play' ? 'border-pink-500 bg-pink-500/10' : 'border-slate-800 bg-slate-900/70'}`}
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <Play size={14} className="text-emerald-400" />
                            <h4 className="text-xs font-bold text-slate-200">lane :internal_google</h4>
                        </div>
                        <p className="text-[11px] text-slate-400">Gradle release .aab, upload to Play Internal Track.</p>
                    </button>
                </div>

                <pre className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl text-[11px] font-mono text-pink-300 overflow-x-auto">
                    {fastfileContent}
                </pre>
            </div>
        </div>
    );
}
