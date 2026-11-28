/**
 * Multi-Locale Internationalization (i18n) & RTL Layout Service
 * Supports: en (English), es (Spanish), fr (French), de (German), ar (Arabic with RTL)
 */

export type Locale = 'en' | 'es' | 'fr' | 'de' | 'ar';

export interface Translations {
    appTitle: string;
    editor: string;
    analysis: string;
    draft: string;
    diff: string;
    clauses: string;
    chat: string;
    cases: string;
    pricing: string;
    analyzeNow: string;
    criticalRisks: string;
    highRisks: string;
    overallScore: string;
    exportPdf: string;
    exportWord: string;
    zeroRetention: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
    en: {
        appTitle: 'LegalEagle AI Contract Intelligence',
        editor: 'Editor',
        analysis: 'Analysis',
        draft: 'Draft',
        diff: 'Contract Diff',
        clauses: 'Clause Library',
        chat: 'Legal Copilot',
        cases: 'Cases',
        pricing: 'Pricing',
        analyzeNow: 'Analyze Contract',
        criticalRisks: 'Critical Risks',
        highRisks: 'High Risks',
        overallScore: 'Contract Health Score',
        exportPdf: 'Export PDF',
        exportWord: 'Export Word',
        zeroRetention: 'Incognito Zero-Retention'
    },
    es: {
        appTitle: 'LegalEagle — Inteligencia de Contratos IA',
        editor: 'Editor',
        analysis: 'Análisis',
        draft: 'Redactar',
        diff: 'Comparar Contratos',
        clauses: 'Cláusulas',
        chat: 'Copiloto Legal',
        cases: 'Casos',
        pricing: 'Precios',
        analyzeNow: 'Analizar Contrato',
        criticalRisks: 'Riesgos Críticos',
        highRisks: 'Riesgos Altos',
        overallScore: 'Puntuación del Contrato',
        exportPdf: 'Exportar PDF',
        exportWord: 'Exportar Word',
        zeroRetention: 'Modo Cero Retención'
    },
    fr: {
        appTitle: 'LegalEagle — Intelligence Contractuelle IA',
        editor: 'Éditeur',
        analysis: 'Analyse',
        draft: 'Rédiger',
        diff: 'Comparateur',
        clauses: 'Bibliothèque de Clauses',
        chat: 'Copilote Juridique',
        cases: 'Dossiers',
        pricing: 'Tarifs',
        analyzeNow: 'Analyser le Contrat',
        criticalRisks: 'Risques Critiques',
        highRisks: 'Risques Élevés',
        overallScore: 'Score de Santé',
        exportPdf: 'Exporter en PDF',
        exportWord: 'Exporter en Word',
        zeroRetention: 'Zéro Rétention'
    },
    de: {
        appTitle: 'LegalEagle — KI-Vertragsanalyse',
        editor: 'Editor',
        analysis: 'Analyse',
        draft: 'Entwurf',
        diff: 'Vertragsvergleich',
        clauses: 'Klausel-Bibliothek',
        chat: 'Rechtsassistent',
        cases: 'Fälle',
        pricing: 'Preise',
        analyzeNow: 'Vertrag analysieren',
        criticalRisks: 'Kritische Risiken',
        highRisks: 'Hohe Risiken',
        overallScore: 'Vertrags-Score',
        exportPdf: 'PDF exportieren',
        exportWord: 'Word exportieren',
        zeroRetention: 'Null-Speicherung'
    },
    ar: {
        appTitle: 'ليغال إيغل — ذكاء العقود الاصطناعي',
        editor: 'المحرر',
        analysis: 'التحليل',
        draft: 'صياغة',
        diff: 'مقارنة العقود',
        clauses: 'مكتبة الشروط',
        chat: 'المساعد القانوني',
        cases: 'القضايا',
        pricing: 'الأسعار',
        analyzeNow: 'تحليل العقد',
        criticalRisks: 'مخاطر حرجة',
        highRisks: 'مخاطر عالية',
        overallScore: 'درجة العقد',
        exportPdf: 'تصدير PDF',
        exportWord: 'تصدير Word',
        zeroRetention: 'وضع عدم الاحتفاظ'
    }
};

class I18nManager {
    private currentLocale: Locale = 'en';

    constructor() {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('le_locale') as Locale;
            if (saved && TRANSLATIONS[saved]) {
                this.setLocale(saved);
            }
        }
    }

    public getLocale(): Locale {
        return this.currentLocale;
    }

    public isRTL(): boolean {
        return this.currentLocale === 'ar';
    }

    public setLocale(locale: Locale): void {
        this.currentLocale = locale;
        if (typeof window !== 'undefined') {
            localStorage.setItem('le_locale', locale);
            document.documentElement.lang = locale;
            document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
        }
    }

    public t(): Translations {
        return TRANSLATIONS[this.currentLocale] || TRANSLATIONS.en;
    }
}

export const i18n = new I18nManager();
