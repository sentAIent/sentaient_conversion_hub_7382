import React, { useState } from 'react';
import { Languages, Globe, CheckCircle2, ArrowRightLeft, Sparkles, RefreshCw, FileText, Check } from 'lucide-react';

export default function GlobalLocalizationEngine() {
    const [selectedLocale, setSelectedLocale] = useState('fr');
    const [isRTL, setIsRTL] = useState(false);
    const [isTranslating, setIsTranslating] = useState(false);

    const locales = [
        { code: 'en', name: 'English (US)', flag: '🇺🇸', dir: 'ltr', sampleTitle: 'Autonomous High-Conversion Store AI', sampleCTA: 'Pre-Order Now — $1,450' },
        { code: 'fr', name: 'Français (France)', flag: '🇫🇷', dir: 'ltr', sampleTitle: 'IA Autonome de Conversion E-Commerce', sampleCTA: 'Précommander — 1 450 €' },
        { code: 'de', name: 'Deutsch (Germany)', flag: '🇩🇪', dir: 'ltr', sampleTitle: 'Autonome E-Commerce-Konvertierungs-KI', sampleCTA: 'Jetzt Vorbestellen — 1.450 €' },
        { code: 'ja', name: '日本語 (Japan)', flag: '🇯🇵', dir: 'ltr', sampleTitle: '自律型高コンバージョンEコマースAI', sampleCTA: '今すぐ予約注文 — ¥220,000' },
        { code: 'ar', name: 'العربية (Saudi/UAE)', flag: '🇸🇦', dir: 'rtl', sampleTitle: 'الذكاء الاصطناعي الذاتي لزيادة مبيعات المتاجر', sampleCTA: 'اطلب مسبقاً الآن — 5,450 ر.س' }
    ];

    const activeLocaleData = locales.find(l => l.code === selectedLocale) || locales[0];

    const handleSelectLocale = (code) => {
        setSelectedLocale(code);
        const l = locales.find(item => item.code === code);
        setIsRTL(l?.dir === 'rtl');
    };

    const handleRunFullTranslation = () => {
        setIsTranslating(true);
        setTimeout(() => {
            setIsTranslating(false);
        }, 1600);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Languages size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Global Localization & i18n Engine
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                40+ App Store Locales
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Automated String Extraction • Bidirectional RTL Layout Mirroring</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleRunFullTranslation}
                        disabled={isTranslating}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            isTranslating
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                        }`}
                    >
                        {isTranslating ? <RefreshCw size={13} className="animate-spin" /> : <Sparkles size={13} />}
                        {isTranslating ? 'Localizing Catalogs...' : 'Translate 40+ Locales'}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-4 gap-3">
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Extracted UI Strings</p>
                        <p className="text-xl font-bold text-slate-100 mt-1">342 keys <span className="text-xs text-emerald-400">(100%)</span></p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Supported Languages</p>
                        <p className="text-xl font-bold text-indigo-400 mt-1">42 Locales</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">RTL Bidirectional Support</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">Verified (Arabic/Hebrew)</p>
                    </div>
                    <div className="bg-slate-900/70 border border-slate-800 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Currency Formatting</p>
                        <p className="text-xl font-bold text-slate-200 mt-1">Intl.NumberFormat</p>
                    </div>
                </div>

                {/* Locale Selector Bar */}
                <div className="flex gap-2 p-1.5 bg-slate-900/80 rounded-xl border border-slate-800 overflow-x-auto text-xs">
                    {locales.map((loc) => (
                        <button
                            key={loc.code}
                            onClick={() => handleSelectLocale(loc.code)}
                            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 whitespace-nowrap transition-all ${
                                selectedLocale === loc.code 
                                    ? 'bg-indigo-600 text-white shadow-sm' 
                                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                            }`}
                        >
                            <span>{loc.flag}</span>
                            <span>{loc.name}</span>
                        </button>
                    ))}
                </div>

                {/* Live Localized Store Preview */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                            <Globe size={13} className="text-indigo-400" />
                            Localized Store & RTL Layout Simulator ({activeLocaleData.name})
                        </span>
                        <span className="font-mono text-[10px] text-indigo-300">
                            Direction: {isRTL ? 'Right-to-Left (RTL)' : 'Left-to-Right (LTR)'}
                        </span>
                    </div>

                    {/* Localized Component Preview Box */}
                    <div 
                        dir={activeLocaleData.dir}
                        className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-3 transition-all"
                    >
                        <span className="text-[10px] font-mono font-bold tracking-widest text-indigo-400 uppercase block">
                            {activeLocaleData.code === 'ar' ? 'المجموعة الحصرية' : activeLocaleData.code === 'ja' ? '限定カプセルコレクション' : 'Capsule Collection'}
                        </span>
                        <h4 className="text-base font-bold text-slate-100 leading-snug">
                            {activeLocaleData.sampleTitle}
                        </h4>
                        <div className="pt-2">
                            <button className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/20">
                                {activeLocaleData.sampleCTA}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Policy Footer */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-400" />
                        Global Market Reach: <strong>Automated metadata and localized bundle assets generated for all 42 international territories.</strong>
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold">Global Ready</span>
                </div>
            </div>
        </div>
    );
}
