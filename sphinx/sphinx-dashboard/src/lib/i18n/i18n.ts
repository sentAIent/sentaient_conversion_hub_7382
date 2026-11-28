/**
 * i18n.ts
 * Internationalization & RTL Localization Framework for SPHINX Tactical OS.
 * Supports English (en), Spanish (es), French (fr), and Arabic (ar - RTL).
 */

export type SupportedLocale = 'en' | 'es' | 'fr' | 'ar';

export interface TranslationDictionary {
  localeName: string;
  dir: 'ltr' | 'rtl';
  sitrep: string;
  elevation: string;
  satellite: string;
  daylight: string;
  night: string;
  tools: string;
  settings: string;
  threatMatrix: string;
  airspace: string;
  fireHotspots: string;
  civilDefense: string;
  exportData: string;
  deleteAccount: string;
  searchPlaceholder: string;
  offlineMode: string;
}

export const DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  en: {
    localeName: 'English (US)',
    dir: 'ltr',
    sitrep: 'SITREP',
    elevation: 'ELEVATION 3D',
    satellite: 'SATELLITE',
    daylight: 'DAYLIGHT',
    night: 'NIGHT',
    tools: 'TOOLS',
    settings: 'SETTINGS',
    threatMatrix: 'THREAT MATRIX',
    airspace: 'AIRSPACE HAZARDS',
    fireHotspots: 'FIRE HOTSPOTS',
    civilDefense: 'CIVIL DEFENSE',
    exportData: 'EXPORT MY DATA',
    deleteAccount: 'DELETE ACCOUNT',
    searchPlaceholder: 'Search coordinate, callsign, or target...',
    offlineMode: 'OFFLINE CACHE ACTIVE'
  },
  es: {
    localeName: 'Español',
    dir: 'ltr',
    sitrep: 'INFORME SITUACIÓN',
    elevation: 'ELEVACIÓN 3D',
    satellite: 'SATÉLITE',
    daylight: 'LUZ DIURNA',
    night: 'NOCHE',
    tools: 'HERRAMIENTAS',
    settings: 'CONFIGURACIÓN',
    threatMatrix: 'MATRIZ DE AMENAZAS',
    airspace: 'PELIGROS AÉREOS',
    fireHotspots: 'FOCOS DE INCENDIO',
    civilDefense: 'DEFENSA CIVIL',
    exportData: 'EXPORTAR MIS DATOS',
    deleteAccount: 'ELIMINAR CUENTA',
    searchPlaceholder: 'Buscar coordenadas o indicativo...',
    offlineMode: 'MODO SIN CONEXIÓN ACTIVO'
  },
  fr: {
    localeName: 'Français',
    dir: 'ltr',
    sitrep: 'RAPPORT DE SITUATION',
    elevation: 'ÉLÉVATION 3D',
    satellite: 'SATELLITE',
    daylight: 'JOUR',
    night: 'NUIT',
    tools: 'OUTILS',
    settings: 'PARAMÈTRES',
    threatMatrix: 'MATRICE DES MENACES',
    airspace: 'RISQUES AÉRIENS',
    fireHotspots: 'POINTS CHAUDS',
    civilDefense: 'DÉFENSE CIVILE',
    exportData: 'EXPORTER MES DONNÉES',
    deleteAccount: 'SUPPRIMER LE COMPTE',
    searchPlaceholder: 'Rechercher coordonnées ou indicatif...',
    offlineMode: 'CACHE HORS-LIGNE ACTIF'
  },
  ar: {
    localeName: 'العربية (RTL)',
    dir: 'rtl',
    sitrep: 'تقرير الموقف',
    elevation: 'التضاريس ثلاثية الأبعاد',
    satellite: 'قمر صناعي',
    daylight: 'ضوء النهار',
    night: 'الوضع الليلي',
    tools: 'الأدوات',
    settings: 'الإعدادات',
    threatMatrix: 'مصفوفة التهديدات',
    airspace: 'مخاطر المجال الجوي',
    fireHotspots: 'بؤر الحرائق النشطة',
    civilDefense: 'الدفاع المدني',
    exportData: 'تصدير بياناتي',
    deleteAccount: 'حذف الحساب',
    searchPlaceholder: 'ابحث عن إحداثيات أو رمز النداء...',
    offlineMode: 'وضع عدم الاتصال نشط'
  }
};

class I18nManager {
  private currentLocale: SupportedLocale = 'en';

  getLocale(): SupportedLocale {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('sphinx_locale') as SupportedLocale;
      if (stored && DICTIONARIES[stored]) {
        this.currentLocale = stored;
      }
    }
    return this.currentLocale;
  }

  setLocale(locale: SupportedLocale): void {
    if (DICTIONARIES[locale]) {
      this.currentLocale = locale;
      if (typeof window !== 'undefined') {
        localStorage.setItem('sphinx_locale', locale);
        document.documentElement.lang = locale;
        document.documentElement.dir = DICTIONARIES[locale].dir;
      }
    }
  }

  t(): TranslationDictionary {
    return DICTIONARIES[this.getLocale()];
  }
}

export const i18n = new I18nManager();
