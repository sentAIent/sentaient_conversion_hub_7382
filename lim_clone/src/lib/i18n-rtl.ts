/**
 * Multi-Locale i18n & RTL Layout Support (EN, ES, FR, AR, HE, JA, ZH)
 */
const RTL_LANG_CODES = new Set(['ar', 'he', 'fa', 'ur']);

export function isRtlLocale(localeCode?: string): boolean {
  if (!localeCode) return false;
  return RTL_LANG_CODES.has(localeCode.toLowerCase().split('-')[0]);
}

export function getTextDirection(localeCode?: string): 'rtl' | 'ltr' {
  return isRtlLocale(localeCode) ? 'rtl' : 'ltr';
}

export const TRANSLATIONS: Record<string, Record<string, string>> = {
  en: { terminal: 'Trading Terminal', reportAi: 'Report AI Content', exportData: 'Export My Data', deleteAccount: 'Delete Account' },
  es: { terminal: 'Terminal Cuantitativo', reportAi: 'Reportar IA', exportData: 'Exportar Datos', deleteAccount: 'Eliminar Cuenta' },
  fr: { terminal: 'Terminal Quantitatif', reportAi: 'Signaler IA', exportData: 'Exporter Données', deleteAccount: 'Supprimer Compte' },
  ar: { terminal: 'منصة التداول الكمي', reportAi: 'الإبلاغ عن الذكاء الاصطناعي', exportData: 'تصدير بياناتي', deleteAccount: 'حذف الحساب' },
  he: { terminal: 'מסוף מסחר כמותי', reportAi: 'דווח על תוכן AI', exportData: 'ייצוא נתונים', deleteAccount: 'מחק חשבון' },
  ja: { terminal: 'クオンツ取引ターミナル', reportAi: 'AIコンテンツを報告', exportData: 'データ出力', deleteAccount: 'アカウント削除' },
  zh: { terminal: '量化交易终端', reportAi: '举报AI内容', exportData: '导出数据', deleteAccount: '删除账户' },
};
