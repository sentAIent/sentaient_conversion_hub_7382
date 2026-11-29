import React, { useState } from 'react';
import JSZip from 'jszip';
import { FileCheck, Download, CheckCircle2, ShieldCheck, Key, FileText, Globe, Sparkles, RefreshCw } from 'lucide-react';

export default function AppStoreComplianceCockpit() {
    const [isGenerating, setIsGenerating] = useState(false);
    const [exportNotice, setExportNotice] = useState(null);
    const [zipBlob, setZipBlob] = useState(null);

    const [metadata, setMetadata] = useState({
        appName: 'Sentaient • Store AI',
        subtitle: 'Autonomous 3D & Voice Concierge',
        keywords: 'ecommerce,conversion,ai concierge,3d viewer,voice agent,apple pay,retail,ar shopping',
        promoText: 'Experience autonomous 1-click shopping with live voice assistance and photorealistic 3D product visualization.',
        reviewerEmail: 'appstore-review@sentaient.com',
        reviewerPass: 'ReviewPass2026!',
        privacyPolicyUrl: 'https://sentaient.com/privacy',
        eulaUrl: 'https://sentaient.com/terms'
    });

    const keywordCount = metadata.keywords.split(',').filter((k) => k.trim()).length;
    const nameOk = metadata.appName.length <= 30;
    const subOk = metadata.subtitle.length <= 30;

    const handleGeneratePackage = async () => {
        setIsGenerating(true);
        try {
            const zip = new JSZip();

            const privacyManifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>NSPrivacyTracking</key>
    <false/>
    <key>NSPrivacyTrackingDomains</key>
    <array/>
    <key>NSPrivacyCollectedDataTypes</key>
    <array>
        <dict>
            <key>NSPrivacyCollectedDataType</key>
            <string>NSPrivacyCollectedDataTypeEmailAddress</string>
            <key>NSPrivacyCollectedDataTypeLinked</key>
            <true/>
            <key>NSPrivacyCollectedDataTypeTracking</key>
            <false/>
            <key>NSPrivacyCollectedDataTypePurposes</key>
            <array>
                <string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string>
            </array>
        </dict>
    </array>
    <key>NSPrivacyAccessedAPITypes</key>
    <array>
        <dict>
            <key>NSPrivacyAccessedAPIType</key>
            <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
            <key>NSPrivacyAccessedAPITypeReasons</key>
            <array>
                <string>CA92.1</string>
            </array>
        </dict>
    </array>
</dict>
</plist>`;

            const dataSafetyJson = JSON.stringify({
                appName: metadata.appName,
                privacyPolicyUrl: metadata.privacyPolicyUrl,
                collectsData: true,
                encryptedInTransit: true,
                supportsAccountDeletion: true,
                dataTypes: [
                    { category: 'Personal info', type: 'Email address', purpose: 'App functionality, Account management', optional: false },
                    { category: 'App activity', type: 'App interactions', purpose: 'Analytics', optional: true }
                ]
            }, null, 2);

            zip.file('ios/PrivacyInfo.xcprivacy', privacyManifestXml);
            zip.file('android/google_data_safety.json', dataSafetyJson);
            zip.file('fastlane/metadata/en-US/name.txt', metadata.appName);
            zip.file('fastlane/metadata/en-US/subtitle.txt', metadata.subtitle);
            zip.file('fastlane/metadata/en-US/keywords.txt', metadata.keywords);
            zip.file('fastlane/metadata/en-US/promotional_text.txt', metadata.promoText);
            zip.file('fastlane/metadata/en-US/privacy_url.txt', metadata.privacyPolicyUrl);
            zip.file('fastlane/metadata/review_information/notes.txt',
                `Demo Account Email: ${metadata.reviewerEmail}\nDemo Account Password: ${metadata.reviewerPass}\nPrivacy Policy: ${metadata.privacyPolicyUrl}\nTerms / EULA: ${metadata.eulaUrl}\n`);

            const blob = await zip.generateAsync({ type: 'blob' });
            setZipBlob(blob);
            setExportNotice(`Compiled real submission ZIP (${(blob.size / 1024).toFixed(1)} KB): PrivacyInfo.xcprivacy, google_data_safety.json, Fastlane metadata & reviewer notes.`);
        } catch (err) {
            setExportNotice(`Error compiling ZIP: ${err.message}`);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDownloadZip = () => {
        if (!zipBlob) return;
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'matrix-store-submission-pack.zip';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <FileCheck size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            App Store Submission &amp; Compliance Cockpit
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                Real JSZip Exporter
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Generates PrivacyInfo.xcprivacy, Google Data Safety JSON &amp; Fastlane Metadata</p>
                    </div>
                </div>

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
                    {isGenerating ? 'Compiling ZIP...' : 'Generate Submission Pack'}
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {exportNotice && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-400">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={16} />
                            <span>{exportNotice}</span>
                        </div>
                        {zipBlob && (
                            <button
                                onClick={handleDownloadZip}
                                className="underline font-semibold text-[11px] flex items-center gap-1 hover:text-emerald-300"
                            >
                                Download ZIP <Download size={11} />
                            </button>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">App Name Limit</p>
                        <p className={`text-xl font-bold mt-1 ${nameOk ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {metadata.appName.length}/30 chars
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Subtitle Limit</p>
                        <p className={`text-xl font-bold mt-1 ${subOk ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {metadata.subtitle.length}/30 chars
                        </p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Keyword Density</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">{keywordCount} tags ({metadata.keywords.length}/100)</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">ZIP Bundle</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">{zipBlob ? 'Compiled' : 'Ready'}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                            <label className="text-[10px] text-slate-400 block mb-0.5">ASO Keywords (100 chars max)</label>
                            <input
                                type="text"
                                value={metadata.keywords}
                                onChange={(e) => setMetadata({ ...metadata, keywords: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">Promotional Text</label>
                            <textarea
                                rows={2}
                                value={metadata.promoText}
                                onChange={(e) => setMetadata({ ...metadata, promoText: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                        </div>
                    </div>

                    <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2.5">
                        <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                            <Key size={13} className="text-emerald-400" />
                            Reviewer Sandbox &amp; Legal URLs
                        </h4>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">Reviewer Demo Email</label>
                            <input
                                type="email"
                                value={metadata.reviewerEmail}
                                onChange={(e) => setMetadata({ ...metadata, reviewerEmail: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">Reviewer Demo Password</label>
                            <input
                                type="text"
                                value={metadata.reviewerPass}
                                onChange={(e) => setMetadata({ ...metadata, reviewerPass: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">Privacy Policy URL</label>
                            <input
                                type="url"
                                value={metadata.privacyPolicyUrl}
                                onChange={(e) => setMetadata({ ...metadata, privacyPolicyUrl: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">EULA / Terms URL</label>
                            <input
                                type="url"
                                value={metadata.eulaUrl}
                                onChange={(e) => setMetadata({ ...metadata, eulaUrl: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                            />
                        </div>
                    </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5">
                        <ShieldCheck size={14} className="text-emerald-400" />
                        Exports valid Apple <strong>PrivacyInfo.xcprivacy</strong>, Google <strong>Data Safety JSON</strong>, and Fastlane metadata in a real ZIP.
                    </span>
                    <span className="flex items-center gap-1 text-indigo-400 font-mono">
                        <Globe size={12} /> Ready
                    </span>
                </div>
            </div>
        </div>
    );
}
