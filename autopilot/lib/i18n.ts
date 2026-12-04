export type SupportedLocale = 'en' | 'es' | 'fr' | 'ar';

const RTL_LOCALES = new Set<SupportedLocale>(['ar']);

export const DICTIONARY: Record<SupportedLocale, { title: string; launchCampaign: string }> = {
  en: { title: 'SentAIent Autopilot Studio', launchCampaign: 'Launch Campaign' },
  es: { title: 'Estudio Autopilot de SentAIent', launchCampaign: 'Lanzar Campaña' },
  fr: { title: 'Studio Autopilot SentAIent', launchCampaign: 'Lancer la Campagne' },
  ar: { title: 'استوديو بايلوت سنتاينت', launchCampaign: 'إطلاق الحملة' },
};

export function getTextDirection(locale: SupportedLocale): 'ltr' | 'rtl' {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr';
}
