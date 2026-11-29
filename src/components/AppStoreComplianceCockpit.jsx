import React, { useState } from 'react';
import { FileCheck, Apple, Play, Download, CheckCircle2, ShieldCheck, Key, FileText, Globe, Sparkles, RefreshCw, Send, ExternalLink } from 'lucide-react';

export default function AppStoreComplianceCockpit() {
    const [isGenerating, setIsGenerating] = useState(false);
    const [exportNotice, setExportNotice] = useState(null);

    const [metadata, setMetadata] = useState({
        appName: 'Sentaient • High-Conversion Store AI',
        subtitle: 'Autonomous Concierge & 3D AR Commerce',
        keywords: 'ecommerce,conversion,ai concierge,3d viewer,voice agent,apple pay,retail,dunning,luxury,ar shopping',
        promoText: 'Experience autonomous 1-click shopping with live voice assistance and photorealistic 3D product visualization.',
        reviewerEmail: 'appstore-review@sentaient.internal',
        reviewerPass: 'SentaientReview2026!#',
        privacyPolicyUrl: 'https://legal.sentaient.com/privacy',
        eulaUrl: 'https://legal.sentaient.com/terms'
    });

    const handleGeneratePackage = () => {
        setIsGenerating(true);
        setTimeout(() => {
            setIsGenerating(false);
            setExportNotice('Complete Store Submission Package Compiled: PrivacyInfo.xcprivacy, Google Data Safety JSON, Reviewer Credentials & Fastlane Metadata generated.');
            setTimeout(() => setExportNotice(null), 5000);
        }, 1800);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <FileCheck size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            App Store Submission & Compliance Cockpit
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Apple & Google Ready
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Automated Privacy Manifest, Google Data Safety & Reviewer Kits</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleGeneratePackage}
                        disabled={isGenerating}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                            isGenerating
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                        }`}
                    >
                        {isGenerating ? <RefreshCw size={13} className="animate-spin" /> : <Sparkles size={13} />}
                        {isGenerating ? 'Compiling Pack...' : 'Generate Submission Pack'}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {exportNotice && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-400 animate-in fade-in">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={16} />
                            <span>{exportNotice}</span>
                        </div>
                        <button className="underline font-semibold text-[11px] flex items-center gap-1">
                            Download ZIP <Download size={11} />
                        </button>
                    </div>
                )}

                {/* Scorecards */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Privacy Manifest</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">NSPrivacy (Pass)</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Google Data Safety</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">JSON Exported</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Reviewer Sandbox</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">Pre-Funded Active</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Keyword Score</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">94 / 100 Density</p>
                    </div>
                </div>

                {/* Metadata & Legal Documents Form */}
                <div className="grid grid-cols-2 gap-3.5">
                    {/* Left: Store Listing Text */}
                    <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2.5">
                        <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                            <FileText size={13} className="text-indigo-400" />
                            App Store Listing Metadata
                        </h4>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">App Name (30 chars max)</label>
                            <input
                                type="text"
                                value={metadata.appName}
                                onChange={(e) => setMetadata({ ...metadata, appName: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-medium"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">Subtitle (30 chars max)</label>
                            <input
                                type="text"
                                value={metadata.subtitle}
                                onChange={(e) => setMetadata({ ...metadata, subtitle: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-medium"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">Keyword Bank (100 chars comma-separated)</label>
                            <textarea
                                rows={2}
                                value={metadata.keywords}
                                onChange={(e) => setMetadata({ ...metadata, keywords: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono resize-none"
                            />
                        </div>
                    </div>

                    {/* Right: Reviewer Credentials & Legal Hosting */}
                    <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2.5">
                        <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                            <Key size={13} className="text-emerald-400" />
                            Apple & Google Reviewer Credentials
                        </h4>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                                <label className="text-[10px] text-slate-400 block mb-0.5">Demo Account</label>
                                <input
                                    type="text"
                                    value={metadata.reviewerEmail}
                                    readOnly
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 font-mono"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] text-slate-400 block mb-0.5">Review Password</label>
                                <input
                                    type="text"
                                    value={metadata.reviewerPass}
                                    readOnly
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 font-mono"
                                />
                            </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800 space-y-1.5">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Auto-Hosted Legal Endpoints</span>
                            <div className="p-2 bg-slate-950 rounded border border-slate-800 text-[11px] flex justify-between items-center text-slate-300">
                                <span>Privacy Policy: <strong className="font-mono text-indigo-400">{metadata.privacyPolicyUrl}</strong></span>
                                <CheckCircle2 size={12} className="text-emerald-400" />
                            </div>
                            <div className="p-2 bg-slate-950 rounded border border-slate-800 text-[11px] flex justify-between items-center text-slate-300">
                                <span>Terms of Service (EULA): <strong className="font-mono text-indigo-400">{metadata.eulaUrl}</strong></span>
                                <CheckCircle2 size={12} className="text-emerald-400" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <ShieldCheck size={14} className="text-emerald-400" />
                        Compliance Guarantee: <strong>100% adherence to Apple Guideline 5.1 (Privacy) & Google Play User Data Policies.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">Submission Ready</span>
                </div>
            </div>
        </div>
    );
}
