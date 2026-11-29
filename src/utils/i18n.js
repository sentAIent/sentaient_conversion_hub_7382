// Multi-locale i18n & RTL layout support
export const RTL_LOCALES = ['ar', 'he', 'fa', 'ur'];

export const SUPPORTED_LOCALES = {
  en: { label: 'English', dir: 'ltr' },
  es: { label: 'Español', dir: 'ltr' },
  fr: { label: 'Français', dir: 'ltr' },
  zh: { label: '中文', dir: 'ltr' },
  ar: { label: 'العربية', dir: 'rtl' },
  he: { label: 'עברית', dir: 'rtl' },
};

const DICTIONARY = {
  en: {
    exploreHub: 'Explore 3D Hub',
    askMaya: 'Ask Maya',
    apps: 'Apps',
    accountDeletion: 'Account Deletion',
  },
  es: {
    exploreHub: 'Explorar Hub 3D',
    askMaya: 'Preguntar a Maya',
    apps: 'Aplicaciones',
    accountDeletion: 'Eliminar Cuenta',
  },
  fr: {
    exploreHub: 'Explorer le Hub 3D',
    askMaya: 'Demander à Maya',
    apps: 'Applications',
    accountDeletion: 'Suppression de Compte',
  },
  ar: {
    exploreHub: 'استكشاف المركز ثلاثي الأبعاد',
    askMaya: 'اسأل مايا',
    apps: 'التطبيقات',
    accountDeletion: 'حذف الحساب',
  },
  he: {
    exploreHub: 'חקור מרכז תלת־ממד',
    askMaya: 'שאל את מאיה',
    apps: 'אפליקציות',
    accountDeletion: 'מחיקת חשבון',
  },
  zh: {
    exploreHub: '探索 3D 中心',
    askMaya: '询问 Maya',
    apps: '应用',
    accountDeletion: '删除账户',
  },
};

export function detectLocale() {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem('sentaient_locale');
    if (stored && SUPPORTED_LOCALES[stored]) return stored;
    const nav = (window.navigator.language || 'en').slice(0, 2).toLowerCase();
    return SUPPORTED_LOCALES[nav] ? nav : 'en';
  } catch (_) {
    return 'en';
  }
}

export function applyLocaleAndDirection(localeInput) {
  const locale = SUPPORTED_LOCALES[localeInput] ? localeInput : detectLocale();
  const isRtl = RTL_LOCALES.includes(locale);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  }
  return { locale, dir: isRtl ? 'rtl' : 'ltr' };
}

export function t(key, localeInput) {
  const locale = SUPPORTED_LOCALES[localeInput] ? localeInput : detectLocale();
  return DICTIONARY[locale]?.[key] || DICTIONARY.en[key] || key;
}
