import React, { useState, useEffect } from 'react';
import { Smartphone, Apple, Download, RefreshCw, CheckCircle2, XCircle, Copy, Check } from 'lucide-react';

export default function UniversalMobileBridge() {
    const [targetPlatform, setTargetPlatform] = useState('ios'); // 'ios' | 'android' | 'pwa'
    const [isChecking, setIsChecking] = useState(false);
    const [workspaceStatus, setWorkspaceStatus] = useState(null);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);

    const checkWorkspace = async () => {
        setIsChecking(true);
        setError(null);
        try {
            const res = await fetch('/api/matrix/mobile-build-check', { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            setWorkspaceStatus(data);
        } catch (err) {
            setError(`Backend unreachable: ${err.message}`);
        } finally {
            setIsChecking(false);
        }
    };

    useEffect(() => {
        checkWorkspace();
    }, []);

    const capacitorConfigJson = JSON.stringify({
        appId: 'com.sentaient.matrix',
        appName: 'Matrix Lab',
        webDir: 'dist',
        server: { androidScheme: 'https' },
        plugins: {
            PushNotifications: { presentationOptions: ['badge', 'sound', 'alert'] },
        },
    }, null, 2);

    const handleDownloadCapacitorConfig = () => {
        const blob = new Blob([capacitorConfigJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'capacitor.config.json';
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleCopyCapacitorConfig = async () => {
        try {
            await navigator.clipboard?.writeText(capacitorConfigJson);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Smartphone size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Universal Mobile Runtime Bridge</h3>
                        <p className="text-[11px] text-slate-400">Live iOS/Android Native Directory &amp; Toolchain Inspector</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={checkWorkspace}
                        disabled={isChecking}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        <RefreshCw size={12} className={isChecking ? 'animate-spin' : ''} /> Inspect Workspace
                    </button>
                    <button
                        onClick={handleDownloadCapacitorConfig}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
                    >
                        <Download size={12} /> Export capacitor.config.json
                    </button>
                    <button
                        type="button"
                        onClick={handleCopyCapacitorConfig}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5"
                    >
                        {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} className="text-cyan-400" />}
                        <span>{copied ? 'Copied!' : 'Copy Config'}</span>
                    </button>
                </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {error && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-mono">{error}</div>
                )}

                <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs w-fit">
                    <button
                        onClick={() => setTargetPlatform('ios')}
                        className={`px-3 py-1 rounded font-medium flex items-center gap-1.5 ${targetPlatform === 'ios' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                    >
                        <Apple size={12} /> iOS
                    </button>
                    <button
                        onClick={() => setTargetPlatform('android')}
                        className={`px-3 py-1 rounded font-medium ${targetPlatform === 'android' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                    >
                        Android
                    </button>
                    <button
                        onClick={() => setTargetPlatform('pwa')}
                        className={`px-3 py-1 rounded font-medium ${targetPlatform === 'pwa' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                    >
                        PWA
                    </button>
                </div>

                {workspaceStatus && (
                    <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 bg-slate-900/70 border border-slate-800 rounded-xl flex items-center justify-between">
                            <span>ios/ Native Project</span>
                            {workspaceStatus.hasIos ? <CheckCircle2 size={16} className="text-emerald-400" /> : <XCircle size={16} className="text-red-400" />}
                        </div>
                        <div className="p-3.5 bg-slate-900/70 border border-slate-800 rounded-xl flex items-center justify-between">
                            <span>android/ Native Project</span>
                            {workspaceStatus.hasAndroid ? <CheckCircle2 size={16} className="text-emerald-400" /> : <XCircle size={16} className="text-red-400" />}
                        </div>
                        <div className="p-3.5 bg-slate-900/70 border border-slate-800 rounded-xl flex items-center justify-between">
                            <span>xcodebuild CLI</span>
                            <span className="font-mono text-[11px] text-slate-300">
                                {workspaceStatus.tools?.xcodebuild?.available ? workspaceStatus.tools.xcodebuild.path : 'Not installed'}
                            </span>
                        </div>
                        <div className="p-3.5 bg-slate-900/70 border border-slate-800 rounded-xl flex items-center justify-between">
                            <span>CocoaPods (pod)</span>
                            <span className="font-mono text-[11px] text-slate-300">
                                {workspaceStatus.tools?.pod?.available ? workspaceStatus.tools.pod.path : 'Not installed'}
                            </span>
                        </div>
                    </div>
                )}

                <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl font-mono text-[11px] text-slate-300 space-y-1">
                    <div className="text-indigo-400 font-bold mb-1">Build Commands ({targetPlatform.toUpperCase()})</div>
                    {targetPlatform === 'ios' && (
                        <>
                            <div>$ npm run build &amp;&amp; npx cap sync ios</div>
                            <div>$ npx cap open ios</div>
                        </>
                    )}
                    {targetPlatform === 'android' && (
                        <>
                            <div>$ npm run build &amp;&amp; npx cap sync android</div>
                            <div>$ cd android &amp;&amp; ./gradlew bundleRelease</div>
                        </>
                    )}
                    {targetPlatform === 'pwa' && (
                        <div>$ npm run build &amp;&amp; npx vite preview</div>
                    )}
                </div>
            </div>
        </div>
    );
}
