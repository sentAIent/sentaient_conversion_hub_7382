export const LOCALES = {
  en: {
    code: 'en',
    label: 'EN',
    dir: 'ltr',
    compliance: '🛡️ Compliance',
    launchpad: '🧩 Launchpad',
    voice: '🎙️ Voice',
    ticket: '🎫 Ticket',
    quickJump: '⌘K Quick Jump',
    skipToMain: 'Skip to main trading workspace',
  },
  es: {
    code: 'es',
    label: 'ES',
    dir: 'ltr',
    compliance: '🛡️ Cumplimiento',
    launchpad: '🧩 Panel',
    voice: '🎙️ Voz',
    ticket: '🎫 Orden',
    quickJump: '⌘K Ir a...',
    skipToMain: 'Ir al espacio de trading principal',
  },
  ar: {
    code: 'ar',
    label: 'AR (RTL)',
    dir: 'rtl',
    compliance: '🛡️ الامتثال',
    launchpad: '🧩 المنصة',
    voice: '🎙️ صوت',
    ticket: '🎫 تذكرة',
    quickJump: '⌘K انتقال سريع',
    skipToMain: 'تخطي إلى مساحة التداول الرئيسية',
  },
};

export function applyLocaleDirection(localeCode) {
  const loc = LOCALES[localeCode] || LOCALES.en;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = loc.code;
    document.documentElement.dir = loc.dir;
  }
  return loc;
}
