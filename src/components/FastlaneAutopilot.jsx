import React, { useState } from 'react';
import { Rocket, Apple, Play, CheckCircle2, RefreshCw, Terminal, UploadCloud, Shield, ExternalLink, GitBranch } from 'lucide-react';

export default function FastlaneAutopilot() {
    const [selectedLane, setSelectedLane] = useState('testflight'); // 'testflight' | 'google_play' | 'dual_release'
    const [isRunning, setIsRunning] = useState(false);
    const [buildStep, setBuildStep] = useState(0);

    const runLane = () => {
        setIsRunning(true);
        setBuildStep(1);

        setTimeout(() => setBuildStep(2), 1200);
        setTimeout(() => setBuildStep(3), 2600);
        setTimeout(() => setBuildStep(4), 4000);

        setTimeout(() => {
            setIsRunning(false);
            setBuildStep(5);
        }, 5400);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-pink-500/10 border border-pink-500/20 text-pink-400">
                        <Rocket size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Fastlane CI/CD Autopilot
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
                                App Store & Play Console
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Autonomous TestFlight Deployments & Play Console Internal Tracks</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={runLane}
                        disabled={isRunning}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                            isRunning
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-pink-600 hover:bg-pink-500 text-white shadow-lg shadow-pink-500/20'
                        }`}
                    >
                        {isRunning ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}
                        {isRunning ? 'Executing Lane...' : 'Run Fastlane Deployment'}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Latest iOS Build</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">v2.4.0 <span className="text-xs text-indigo-400 font-mono">(#148)</span></p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">TestFlight Status</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">Ready to Test</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Google Internal Track</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">Deployed <span className="text-xs text-slate-500">(100%)</span></p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Signing Certs</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">Match Valid</p>
                    </div>
                </div>

                {/* Lane Selector */}
                <div className="grid grid-cols-3 gap-2.5">
                    <div
                        onClick={() => setSelectedLane('testflight')}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${selectedLane === 'testflight' ? 'border-pink-500 bg-pink-500/10' : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'}`}
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <Apple size={14} className="text-indigo-400" />
                            <h4 className="text-xs font-bold text-slate-200">lane :beta_apple</h4>
                        </div>
                        <p className="text-[11px] text-slate-400">Match certs, gym build .ipa, upload to TestFlight testers.</p>
                    </div>

                    <div
                        onClick={() => setSelectedLane('google_play')}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${selectedLane === 'google_play' ? 'border-pink-500 bg-pink-500/10' : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'}`}
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <Play size={14} className="text-emerald-400" />
                            <h4 className="text-xs font-bold text-slate-200">lane :internal_google</h4>
                        </div>
                        <p className="text-[11px] text-slate-400">Gradle assembleRelease .aab, sign with upload key, push to Internal track.</p>
                    </div>

                    <div
                        onClick={() => setSelectedLane('dual_release')}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all ${selectedLane === 'dual_release' ? 'border-pink-500 bg-pink-500/10' : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'}`}
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <Rocket size={14} className="text-amber-400" />
                            <h4 className="text-xs font-bold text-slate-200">lane :dual_production</h4>
                        </div>
                        <p className="text-[11px] text-slate-400">Dual submission to App Store Review & Google Play Production.</p>
                    </div>
                </div>

                {/* Execution Terminal Stream */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 font-mono text-xs space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
                        <span className="flex items-center gap-2">
                            <Terminal size={13} className="text-pink-400" />
                            Fastlane Runner: <strong>fastlane {selectedLane === 'testflight' ? 'beta_apple' : selectedLane === 'google_play' ? 'internal_google' : 'dual_production'}</strong>
                        </span>
                        <span>Asynq Worker #2 (Bare-Metal Mac Studio)</span>
                    </div>

                    <div className="space-y-1.5 pt-1 text-[11px]">
                        <div className={`flex items-center gap-2 ${buildStep >= 1 ? 'text-slate-200' : 'text-slate-600'}`}>
                            <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${buildStep > 1 ? 'bg-emerald-500/20 text-emerald-400' : buildStep === 1 ? 'bg-pink-500/20 text-pink-400 animate-pulse' : 'bg-slate-800'}`}>1</span>
                            <span>[Fastlane] Synchronizing Apple App Store Connect API keys & Keystore secrets...</span>
                        </div>
                        <div className={`flex items-center gap-2 ${buildStep >= 2 ? 'text-slate-200' : 'text-slate-600'}`}>
                            <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${buildStep > 2 ? 'bg-emerald-500/20 text-emerald-400' : buildStep === 2 ? 'bg-pink-500/20 text-pink-400 animate-pulse' : 'bg-slate-800'}`}>2</span>
                            <span>[Match] Decrypting git-hosted provisioning profiles & distribution certificates...</span>
                        </div>
                        <div className={`flex items-center gap-2 ${buildStep >= 3 ? 'text-slate-200' : 'text-slate-600'}`}>
                            <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${buildStep > 3 ? 'bg-emerald-500/20 text-emerald-400' : buildStep === 3 ? 'bg-pink-500/20 text-pink-400 animate-pulse' : 'bg-slate-800'}`}>3</span>
                            <span>[Gym/Gradle] Compiling native binary targets with bitcode stripped...</span>
                        </div>
                        <div className={`flex items-center gap-2 ${buildStep >= 4 ? 'text-slate-200' : 'text-slate-600'}`}>
                            <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${buildStep > 4 ? 'bg-emerald-500/20 text-emerald-400' : buildStep === 4 ? 'bg-pink-500/20 text-pink-400 animate-pulse' : 'bg-slate-800'}`}>4</span>
                            <span>[Pilot/Supply] Uploading binary to TestFlight & Google Play Console...</span>
                        </div>
                        {buildStep === 5 && (
                            <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded text-emerald-400 font-semibold flex items-center gap-2 mt-2">
                                <CheckCircle2 size={13} />
                                Deployment Succeeded: TestFlight build #148 is now live for external testers!
                            </div>
                        )}
                    </div>
                </div>

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <Shield size={14} className="text-pink-400" />
                        Zero-Secret Leakage: <strong>App Store Connect API keys stored exclusively in encrypted environment variables.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">Automated CI/CD Ready</span>
                </div>
            </div>
        </div>
    );
}
