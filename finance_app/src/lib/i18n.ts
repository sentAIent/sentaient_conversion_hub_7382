/**
 * Liquid Internationalization (i18n) & RTL Layout System
 * Supports English (en), Spanish (es), French (fr), and Arabic (ar - RTL) with localized financial terms.
 */

export type SupportedLocale = 'en' | 'es' | 'fr' | 'ar';

export interface LocaleDefinition {
  code: SupportedLocale;
  name: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
  currencySymbol: string;
  numberFormat: string;
}

export const SUPPORTED_LOCALES: Record<SupportedLocale, LocaleDefinition> = {
  en: { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr', currencySymbol: '$', numberFormat: 'en-US' },
  es: { code: 'es', name: 'Spanish', nativeName: 'Español', direction: 'ltr', currencySymbol: '$', numberFormat: 'es-ES' },
  fr: { code: 'fr', name: 'French', nativeName: 'Français', direction: 'ltr', currencySymbol: '€', numberFormat: 'fr-FR' },
  ar: { code: 'ar', name: 'Arabic', nativeName: 'العربية', direction: 'rtl', currencySymbol: 'د.إ', numberFormat: 'ar-AE' }
};

export const DICTIONARY: Record<SupportedLocale, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard',
    accounting: 'Accounting & P&L',
    tax_prep: 'Tax Preparation',
    treasury: 'Treasury & Sweeps',
    crypto: 'Crypto & Assets',
    compliance: 'Compliance & MFA',
    total_balance: 'Total Balance',
    monthly_burn: 'Monthly Burn Rate',
    runway_months: 'Runway Months',
    export_csv: 'Export CSV',
    ask_cfo: 'Ask Autonomous CFO...'
  },
  es: {
    dashboard: 'Tablero Principal',
    accounting: 'Contabilidad y Pérdidas/Ganancias',
    tax_prep: 'Preparación de Impuestos',
    treasury: 'Tesorería y Liquidez',
    crypto: 'Cripto y Activos',
    compliance: 'Cumplimiento y MFA',
    total_balance: 'Balance Total',
    monthly_burn: 'Tasa de Gasto Mensual',
    runway_months: 'Meses de Supervivencia',
    export_csv: 'Exportar CSV',
    ask_cfo: 'Pregunte al Director Financiero AI...'
  },
  fr: {
    dashboard: 'Tableau de Bord',
    accounting: 'Comptabilité & Résultats',
    tax_prep: 'Préparation Fiscale',
    treasury: 'Trésorerie & Placements',
    crypto: 'Crypto & Actifs',
    compliance: 'Conformité & MFA',
    total_balance: 'Solde Total',
    monthly_burn: 'Taux de Consommation',
    runway_months: 'Mois d\'Autonomie',
    export_csv: 'Exporter CSV',
    ask_cfo: 'Consulter le DAF Autonome...'
  },
  ar: {
    dashboard: 'لوحة التحكم المالية',
    accounting: 'المحاسبة والأرباح والخسائر',
    tax_prep: 'إعداد الإقرارات الضريبية',
    treasury: 'الخزينة وإدارة السيولة',
    crypto: 'العملات الرقمية والأصول',
    compliance: 'الامتثال والأمان',
    total_balance: 'إجمالي الرصيد',
    monthly_burn: 'معدل الحرق الشهري',
    runway_months: 'أشهر الأمان المالي',
    export_csv: 'تصدير بتنسيق CSV',
    ask_cfo: 'استشر المدير المالي الذكي...'
  }
};

export class I18nManager {
  private static instance: I18nManager;
  private currentLocale: SupportedLocale = 'en';

  private constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('liquid_preferred_locale') as SupportedLocale;
      if (saved && SUPPORTED_LOCALES[saved]) {
        this.currentLocale = saved;
        this.applyHtmlDirection(saved);
      }
    }
  }

  public static getInstance(): I18nManager {
    if (!I18nManager.instance) {
      I18nManager.instance = new I18nManager();
    }
    return I18nManager.instance;
  }

  public getLocale(): SupportedLocale {
    return this.currentLocale;
  }

  public setLocale(locale: SupportedLocale): void {
    if (SUPPORTED_LOCALES[locale]) {
      this.currentLocale = locale;
      if (typeof window !== 'undefined') {
        localStorage.setItem('liquid_preferred_locale', locale);
        this.applyHtmlDirection(locale);
      }
    }
  }

  public t(key: string): string {
    const dict = DICTIONARY[this.currentLocale] || DICTIONARY.en;
    return dict[key] || DICTIONARY.en[key] || key;
  }

  private applyHtmlDirection(locale: SupportedLocale): void {
    if (typeof document !== 'undefined') {
      const def = SUPPORTED_LOCALES[locale];
      document.documentElement.setAttribute('dir', def.direction);
      document.documentElement.setAttribute('lang', def.code);
    }
  }
}

export function getTranslations(locale: SupportedLocale = 'en') {
  const def = SUPPORTED_LOCALES[locale] || SUPPORTED_LOCALES.en;
  return {
    brandName: 'sentAIent Liquid',
    direction: def.direction,
    currencySymbol: def.currencySymbol,
    terms: DICTIONARY[locale] || DICTIONARY.en
  };
}
