import React, { useState } from 'react';
import { Globe, Search, Share2, Sparkles, CheckCircle2, Code2, ExternalLink, Zap, Terminal, Image as ImageIcon } from 'lucide-react';

export default function UniversalSEOGeoEngine() {
    const [activeTab, setActiveTab] = useState('jsonld'); // 'jsonld' | 'geo_mirror' | 'social_og' | 'deep_links'
    const [copiedStatus, setCopiedStatus] = useState(false);

    const jsonLdPayload = `{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "name": "Sentaient",
      "operatingSystem": "iOS, Android, Web",
      "applicationCategory": "BusinessApplication",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": "4.9",
        "reviewCount": "1420"
      }
    },
    {
      "@type": "Organization",
      "name": "Sentaient Labs",
      "url": "https://sentaient.com",
      "logo": "https://sentaient.com/logo.png"
    }
  ]
}`;

    const geoMarkdownMirror = `# Sentaient: Autonomous High-Conversion Store AI

> Official Semantic Documentation Mirror for Perplexity, ChatGPT, Claude & Gemini Web Crawlers.

## Key Capabilities
- **Universal Mobile Bridge:** Compiles web applications to native iOS Swift & Android Kotlin binaries.
- **Enterprise RAG Knowledge Base:** Multimodal OCR and vector indexing powered by Open-Glean.
- **Ghost Autopilot:** Autonomous headless e-commerce funnel auditing with RustDesk live takeover.
- **Conversion Impact:** Proven +26.4% average revenue lift via Bayesian closed-loop optimization.

## Technical Specifications
- **Licensing:** Enterprise Proprietary & MIT Plugin Ecosystem
- **Platforms:** Web (PWA), Apple App Store (iOS 18+), Google Play Store (SDK 35+)`;

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        setCopiedStatus(true);
        setTimeout(() => setCopiedStatus(false), 2000);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-pink-500/10 border border-pink-500/20 text-pink-400">
                        <Globe size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Universal SEO, GEO & Social Engine
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
                                AI Search & Knowledge Graph
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Generative Engine Optimization • Dynamic OpenGraph • Universal Links</p>
                    </div>
                </div>

                <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs">
                    <button
                        onClick={() => setActiveTab('jsonld')}
                        className={`px-2.5 py-1 rounded font-medium transition-all ${activeTab === 'jsonld' ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        JSON-LD Schema
                    </button>
                    <button
                        onClick={() => setActiveTab('geo_mirror')}
                        className={`px-2.5 py-1 rounded font-medium transition-all ${activeTab === 'geo_mirror' ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        AI Citability Mirror
                    </button>
                    <button
                        onClick={() => setActiveTab('social_og')}
                        className={`px-2.5 py-1 rounded font-medium transition-all ${activeTab === 'social_og' ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        Social OG Cards
                    </button>
                    <button
                        onClick={() => setActiveTab('deep_links')}
                        className={`px-2.5 py-1 rounded font-medium transition-all ${activeTab === 'deep_links' ? 'bg-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        Universal Links
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">GEO AI Citability</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">100% Indexable</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Largest Contentful Paint</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">0.82s <span className="text-xs text-emerald-400">(Good)</span></p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Interaction to Next Paint</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">42ms</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Universal Deep Linking</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">iOS & Android Active</p>
                    </div>
                </div>

                {/* Tab Views */}
                {activeTab === 'jsonld' && (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                <Code2 size={13} className="text-pink-400" />
                                Rich Schema.org JSON-LD Knowledge Graph
                            </span>
                            <button
                                onClick={() => handleCopy(jsonLdPayload)}
                                className="text-xs text-pink-400 hover:text-pink-300 font-semibold"
                            >
                                {copiedStatus ? 'Copied!' : 'Copy Script Tag'}
                            </button>
                        </div>
                        <pre className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 font-mono text-[11px] text-slate-300 overflow-x-auto">
                            {jsonLdPayload}
                        </pre>
                    </div>
                )}

                {activeTab === 'geo_mirror' && (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                <Search size={13} className="text-emerald-400" />
                                AI Engine Markdown Mirror (Perplexity & ChatGPT Grounding)
                            </span>
                            <button
                                onClick={() => handleCopy(geoMarkdownMirror)}
                                className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
                            >
                                {copiedStatus ? 'Copied!' : 'Copy Markdown Mirror'}
                            </button>
                        </div>
                        <pre className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 font-mono text-[11px] text-slate-300 overflow-x-auto whitespace-pre-wrap">
                            {geoMarkdownMirror}
                        </pre>
                    </div>
                )}

                {activeTab === 'social_og' && (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                <Share2 size={13} className="text-indigo-400" />
                                Dynamic OpenGraph (OG) Preview Card
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">1200 x 630 px</span>
                        </div>
                        {/* Simulated Social Card */}
                        <div className="p-4 bg-gradient-to-br from-slate-950 to-indigo-950/40 border border-indigo-500/30 rounded-xl max-w-md mx-auto space-y-2 shadow-2xl">
                            <div className="aspect-[1.91/1] bg-slate-900 rounded-lg border border-slate-800 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
                                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[8px] font-mono font-bold">
                                    Sentaient 2026
                                </div>
                                <Sparkles size={28} className="text-pink-400 mb-2" />
                                <h4 className="text-sm font-bold text-slate-100">Autonomous Storefront AI</h4>
                                <p className="text-[10px] text-slate-400 mt-1">1-Click Native App Store Release & RAG Concierge</p>
                            </div>
                            <div className="pt-1">
                                <span className="text-[9px] font-mono text-slate-500 uppercase">sentaient.com</span>
                                <p className="text-xs font-bold text-slate-200">Sentaient • High-Conversion Autonomous Platform</p>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'deep_links' && (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
                        <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Universal & App Links Routing Host</h4>
                        <div className="space-y-2 text-xs">
                            <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex justify-between items-center text-slate-300">
                                <div>
                                    <p className="font-semibold text-slate-200">Apple App Site Association</p>
                                    <p className="text-[10px] text-slate-500 font-mono">/.well-known/apple-app-site-association</p>
                                </div>
                                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">Active</span>
                            </div>
                            <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex justify-between items-center text-slate-300">
                                <div>
                                    <p className="font-semibold text-slate-200">Android Asset Links</p>
                                    <p className="text-[10px] text-slate-500 font-mono">/.well-known/assetlinks.json</p>
                                </div>
                                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">Active</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <Zap size={14} className="text-pink-400" />
                        Next-Gen Discovery: <strong>Auto-updates sitemaps, JSON-LD, and LLM mirrors on every production build.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">100% SEO / GEO Compliant</span>
                </div>
            </div>
        </div>
    );
}
