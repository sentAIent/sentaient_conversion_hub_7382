export type PortalLocale = 'en' | 'es' | 'fr' | 'ar';

export const PORTAL_TRANSLATIONS: Record<PortalLocale, Record<string, string>> = {
  en: { dashboard: 'Dashboard', doorTerminal: 'Door Terminal', expressBar: 'Express Bar KDS' },
  es: { dashboard: 'Panel', doorTerminal: 'Terminal de Puerta', expressBar: 'Barra Express' },
  fr: { dashboard: 'Tableau de bord', doorTerminal: 'Terminal d’entrée', expressBar: 'Bar Express' },
  ar: { dashboard: 'لوحة التحكم', doorTerminal: 'بوابة الدخول', expressBar: 'بار إكسبرس' },
};

export function getPortalDirection(locale: PortalLocale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
