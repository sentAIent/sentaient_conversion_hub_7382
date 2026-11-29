/**
 * AutoPilot Mobile Localization & RTL Engine (en, es, ja, de, ar)
 */

export const translations = {
  en: { appTitle: 'AutoPilot Mobile', start: 'Launch Campaign', deleteAccount: 'Delete Account' },
  es: { appTitle: 'AutoPilot Móvil', start: 'Iniciar Campaña', deleteAccount: 'Eliminar Cuenta' },
  ja: { appTitle: 'AutoPilot モバイル', start: 'キャンペーンを開始', deleteAccount: 'アカウントを削除' },
  de: { appTitle: 'AutoPilot Mobil', start: 'Kampagne Starten', deleteAccount: 'Konto Löschen' },
  ar: { appTitle: 'أوتوبايلوت للمحمول', start: 'بدء الحملة', deleteAccount: 'حذف الحساب' },
};

export function getTranslation(locale = 'en') {
  return translations[locale] || translations.en;
}

export function isRTL(locale = 'en') {
  return locale === 'ar';
}
