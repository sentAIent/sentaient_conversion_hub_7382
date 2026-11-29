import React, { useState } from 'react';
import JSZip from 'jszip';
import { Languages, Globe, Download, Sparkles, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function GlobalLocalizationEngine() {
    const [selectedLocale, setSelectedLocale] = useState('fr');
    const [isRTL, setIsRTL] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [exportMsg, setExportMsg] = useState(null);
    const [previewClicked, setPreviewClicked] = useState(false);

    const locales = [
        { code: 'en', name: 'English (US)', flag: '🇺🇸', dir: 'ltr', sampleTitle: 'Autonomous High-Conversion Store AI', sampleCTA: 'Pre-Order Now — $1,450' },
        { code: 'fr', name: 'Français (France)', flag: '🇫🇷', dir: 'ltr', sampleTitle: 'IA Autonome de Conversion E-Commerce', sampleCTA: 'Précommander — 1 450 €' },
        { code: 'de', name: 'Deutsch (Germany)', flag: '🇩🇪', dir: 'ltr', sampleTitle: 'Autonome E-Commerce-Konvertierungs-KI', sampleCTA: 'Jetzt Vorbestellen — 1.450 €' },
        { code: 'es', name: 'Español (Spain)', flag: '🇪🇸', dir: 'ltr', sampleTitle: 'IA Autónoma de Conversión E-Commerce', sampleCTA: 'Reservar Ahora — 1.450 €' },
        { code: 'ja', name: '日本語 (Japan)', flag: '🇯🇵', dir: 'ltr', sampleTitle: '自律型高コンバージョンEコマースAI', sampleCTA: '今すぐ予約注文 — ¥220,000' },
        { code: 'ar', name: 'العربية (Saudi/UAE)', flag: '🇸🇦', dir: 'rtl', sampleTitle: 'الذكاء الاصطناعي الذاتي لزيادة مبيعات المتاجر', sampleCTA: 'اطلب مسبقاً الآن — 5,450 ر.س' },
    ];

    const activeLocaleData = locales.find((l) => l.code === selectedLocale) || locales[0];

    const handleSelectLocale = (code) => {
        setSelectedLocale(code);
        const l = locales.find((item) => item.code === code);
        setIsRTL(l?.dir === 'rtl');
        setPreviewClicked(false);
    };

    const handleExportBundle = async () => {
        setIsExporting(true);
        try {
            const zip = new JSZip();
            const jsonCatalog = {};

            for (const loc of locales) {
                jsonCatalog[loc.code] = {
                    app_title: loc.sampleTitle,
                    primary_cta: loc.sampleCTA,
                    direction: loc.dir,
                };

                zip.file(
                    `ios/${loc.code}.lproj/Localizable.strings`,
                    `"app_title" = "${loc.sampleTitle}";\n"primary_cta" = "${loc.sampleCTA}";\n`
                );

                const androidDir = loc.code === 'en' ? 'values' : `values-${loc.code}`;
                zip.file(
                    `android/${androidDir}/strings.xml`,
                    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_title">${loc.sampleTitle}</string>\n    <string name="primary_cta">${loc.sampleCTA}</string>\n</resources>\n`
                );
            }

            zip.file('web/i18n.json', JSON.stringify(jsonCatalog, null, 2));
            const blob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'matrix-i18n-bundle.zip';
            a.click();
            URL.revokeObjectURL(url);

            setExportMsg(`Exported iOS .strings, Android strings.xml & web i18n.json for ${locales.length} locales (${(blob.size / 1024).toFixed(1)} KB).`);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Languages size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Global Localization &amp; i18n Exporter</h3>
                        <p className="text-[11px] text-slate-400">Real JSZip Export for iOS Localizable.strings, Android strings.xml &amp; RTL Layout</p>
                    </div>
                </div>

                <button
                    onClick={handleExportBundle}
                    disabled={isExporting}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 disabled:opacity-50"
                >
                    {isExporting ? <RefreshCw size={13} className="animate-spin" /> : <Download size={13} />}
                    {isExporting ? 'Bundling...' : 'Export i18n ZIP'}
                </button>
            </div>

            <div className="flex-1 p-5 overflow-y-auto bg-[#0a0d14] space-y-4">
                {exportMsg && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs text-emerald-400">
                        <CheckCircle2 size={15} />
                        <span>{exportMsg}</span>
                    </div>
                )}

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

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                            <Globe size={13} className="text-indigo-400" />
                            Localized Storefront &amp; RTL Simulator ({activeLocaleData.name})
                        </span>
                        <span className="font-mono text-[10px] text-indigo-300">
                            Direction: {isRTL ? 'Right-to-Left (RTL)' : 'Left-to-Right (LTR)'}
                        </span>
                    </div>

                    <div
                        dir={activeLocaleData.dir}
                        className="p-5 bg-slate-950 rounded-xl border border-slate-800/80 space-y-3 transition-all"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono text-indigo-400 font-bold uppercase tracking-wider">
                                {activeLocaleData.code.toUpperCase()} LOCALE
                            </span>
                            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                                <Sparkles size={12} /> {activeLocaleData.dir.toUpperCase()}
                            </span>
                        </div>
                        <h4 className="text-lg font-bold text-white leading-tight">
                            {activeLocaleData.sampleTitle}
                        </h4>
                        <div className="pt-2 flex items-center gap-3">
                            <button
                                onClick={() => setPreviewClicked(true)}
                                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/20"
                            >
                                {previewClicked ? 'CTA Triggered ✓' : activeLocaleData.sampleCTA}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
