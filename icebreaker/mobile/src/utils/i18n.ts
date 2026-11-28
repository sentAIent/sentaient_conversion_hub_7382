import { I18nManager } from 'react-native';

export type SupportedLocale = 'en' | 'es' | 'fr' | 'ar';

const TRANSLATIONS: Record<SupportedLocale, Record<string, string>> = {
  en: {
    broadcastLocation: 'Broadcast Location',
    messages: 'Messages',
    upgradePro: 'Upgrade to Pro (StoreKit / Play Billing)',
    exportData: 'Download My Data (GDPR)',
  },
  es: {
    broadcastLocation: 'Compartir Ubicación',
    messages: 'Mensajes',
    upgradePro: 'Mejorar a Pro',
    exportData: 'Descargar Mis Datos (GDPR)',
  },
  fr: {
    broadcastLocation: 'Partager Ma Position',
    messages: 'Messages',
    upgradePro: 'Passer à Pro',
    exportData: 'Télécharger Mes Données (RGPD)',
  },
  ar: {
    broadcastLocation: 'بث الموقع',
    messages: 'الرسائل',
    upgradePro: 'الترقية إلى Pro',
    exportData: 'تنزيل بياناتي (GDPR)',
  },
};

export function isRTLLocale(locale: SupportedLocale): boolean {
  return locale === 'ar' || I18nManager.isRTL;
}

export function t(key: string, locale: SupportedLocale = 'en'): string {
  return TRANSLATIONS[locale]?.[key] || TRANSLATIONS.en[key] || key;
}
