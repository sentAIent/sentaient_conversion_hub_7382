import React, { useState } from 'react';
import { Smartphone, Apple, Play, Download, CheckCircle2, RefreshCw, Layers, ShieldCheck, Terminal, Cpu, Box, ExternalLink } from 'lucide-react';

export default function UniversalMobileBridge() {
    const [targetPlatform, setTargetPlatform] = useState('ios'); // 'ios' | 'android' | 'pwa'
    const [isCompiling, setIsCompiling] = useState(false);
    const [compileOutput, setCompileOutput] = useState(null);

    const [plugins, setPlugins] = useState({
        camera: true,
        biometrics: true,
        pushNotifications: true,
        inAppPurchase: true,
        haptics: true
    });

    const handleCompileNativeProject = () => {
        setIsCompiling(true);
        setCompileOutput('Generating native Xcode workspace & Gradle bundle structures...');

        setTimeout(() => {
            setCompileOutput('Linking native Capacitor / Tauri plugins (StoreKit 2, Biometrics FaceID, Push SDK)...');
        }, 1400);

        setTimeout(() => {
            setCompileOutput('Synchronizing web assets into native container & generating asset catalogs...');
        }, 2800);

        setTimeout(() => {
            setIsCompiling(false);
            setCompileOutput(
                targetPlatform === 'ios'
                    ? 'iOS Workspace Compiled: ios/App/App.xcworkspace ready for TestFlight export.'
                    : targetPlatform === 'android'
                    ? 'Android Bundle Compiled: android/app/build/outputs/bundle/release/app-release.aab ready.'
                    : 'PWA Manifest & Service Worker compiled with offline WebGPU caching.'
            );
        }, 4200);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Smartphone size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Universal Mobile Runtime Bridge
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                Capacitor 6 • Tauri Mobile
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Compile Vite Web Apps into Native iOS Swift & Android Kotlin Binaries</p>
                    </div>
                </div>

                <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs">
                    <button
                        onClick={() => setTargetPlatform('ios')}
                        className={`px-3 py-1 rounded font-medium flex items-center gap-1.5 transition-all ${targetPlatform === 'ios' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <Apple size={12} /> iOS (Swift)
                    </button>
                    <button
                        onClick={() => setTargetPlatform('android')}
                        className={`px-3 py-1 rounded font-medium flex items-center gap-1.5 transition-all ${targetPlatform === 'android' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <Smartphone size={12} /> Android (Kotlin)
                    </button>
                    <button
                        onClick={() => setTargetPlatform('pwa')}
                        className={`px-3 py-1 rounded font-medium transition-all ${targetPlatform === 'pwa' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        PWA Web
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Native Framework</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">Capacitor v6.2</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Active Plugins</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">5 Native SDKs</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Target iOS / SDK</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">iOS 18 / SDK 35</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Cold Start Time</p>
                        <p className="text-xl font-bold text-slate-200 mt-1">280ms <span className="text-[10px] text-emerald-400">(Native)</span></p>
                    </div>
                </div>

                {/* Compile Banner or Status */}
                {compileOutput && (
                    <div className="p-3.5 bg-slate-900/80 border border-indigo-500/30 rounded-xl flex items-center gap-3 text-xs font-mono text-indigo-300 animate-in fade-in">
                        {isCompiling ? <RefreshCw size={14} className="animate-spin text-indigo-400" /> : <CheckCircle2 size={14} className="text-emerald-400" />}
                        <span>{compileOutput}</span>
                    </div>
                )}

                {/* Configuration Panel */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                        <div>
                            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                                {targetPlatform === 'ios' ? 'Apple iOS Package Settings' : targetPlatform === 'android' ? 'Google Play Package Settings' : 'Progressive Web App Settings'}
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">App Identifier: <span className="font-mono text-indigo-300">com.sentaient.conversionhub</span></p>
                        </div>
                        <button
                            onClick={handleCompileNativeProject}
                            disabled={isCompiling}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                isCompiling
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                            }`}
                        >
                            {isCompiling ? <RefreshCw size={13} className="animate-spin" /> : <Cpu size={13} />}
                            {isCompiling ? 'Compiling Workspace...' : 'Compile Native Project'}
                        </button>
                    </div>

                    {/* Native Plugin Bridge Toggles */}
                    <div className="space-y-2 pt-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Connected Hardware Plugins</span>
                        <div className="grid grid-cols-3 gap-2.5 text-xs">
                            <label className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-lg flex items-center gap-2 cursor-pointer text-slate-300">
                                <input
                                    type="checkbox"
                                    checked={plugins.camera}
                                    onChange={(e) => setPlugins({ ...plugins, camera: e.target.checked })}
                                    className="rounded border-slate-700 bg-slate-900 text-indigo-600"
                                />
                                <span>Native Camera & AR</span>
                            </label>
                            <label className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-lg flex items-center gap-2 cursor-pointer text-slate-300">
                                <input
                                    type="checkbox"
                                    checked={plugins.biometrics}
                                    onChange={(e) => setPlugins({ ...plugins, biometrics: e.target.checked })}
                                    className="rounded border-slate-700 bg-slate-900 text-indigo-600"
                                />
                                <span>FaceID & Biometrics</span>
                            </label>
                            <label className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-lg flex items-center gap-2 cursor-pointer text-slate-300">
                                <input
                                    type="checkbox"
                                    checked={plugins.inAppPurchase}
                                    onChange={(e) => setPlugins({ ...plugins, inAppPurchase: e.target.checked })}
                                    className="rounded border-slate-700 bg-slate-900 text-indigo-600"
                                />
                                <span>StoreKit 2 / Google Billing</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <ShieldCheck size={14} className="text-emerald-400" />
                        Compilation Guard: <strong>Automatic synchronization between web Vite bundle and native Xcode/Gradle schemes.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">Universal Build Ready</span>
                </div>
            </div>
        </div>
    );
}
