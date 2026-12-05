/**
 * Multi-Locale i18n & RTL Layout Support
 */

const RTL_LANG_CODES = new Set(['ar', 'he', 'fa', 'ur']);

export function isRtlLocale(localeCode?: string): boolean {
  if (!localeCode) return false;
  const base = localeCode.toLowerCase().split('-')[0];
  return RTL_LANG_CODES.has(base);
}

export function getTextDirection(localeCode?: string): 'rtl' | 'ltr' {
  return isRtlLocale(localeCode) ? 'rtl' : 'ltr';
}

export const UI_LOCALE_STRINGS: Record<
  string,
  { send: string; reportAi: string; exportData: string; deleteAccount: string }
> = {
  en: {
    send: 'Send',
    reportAi: 'Report AI Content',
    exportData: 'Export My Data',
    deleteAccount: 'Delete Account',
  },
  es: {
    send: 'Enviar',
    reportAi: 'Reportar contenido IA',
    exportData: 'Exportar mis datos',
    deleteAccount: 'Eliminar cuenta',
  },
  fr: {
    send: 'Envoyer',
    reportAi: 'Signaler le contenu IA',
    exportData: 'Exporter mes données',
    deleteAccount: 'Supprimer le compte',
  },
  ja: {
    send: '送信',
    reportAi: 'AIコンテンツを報告',
    exportData: 'データを書き出す',
    deleteAccount: 'アカウント削除',
  },
  ko: {
    send: '보내기',
    reportAi: 'AI 콘텐츠 신고',
    exportData: '내 데이터 내보내기',
    deleteAccount: '계정 삭제',
  },
  zh: {
    send: '发送',
    reportAi: '举报 AI 内容',
    exportData: '导出我的数据',
    deleteAccount: '删除账户',
  },
  vi: {
    send: 'Gửi',
    reportAi: 'Báo cáo nội dung AI',
    exportData: 'Xuất dữ liệu của tôi',
    deleteAccount: 'Xóa tài khoản',
  },
  ar: {
    send: 'إرسال',
    reportAi: 'الإبلاغ عن محتوى الذكاء الاصطناعي',
    exportData: 'تصدير بياناتي',
    deleteAccount: 'حذف الحساب',
  },
  hi: {
    send: 'भेजें',
    reportAi: 'AI सामग्री की रिपोर्ट करें',
    exportData: 'मेरा डेटा निर्यात करें',
    deleteAccount: 'खाता हटाएँ',
  },
  de: {
    send: 'Senden',
    reportAi: 'KI-Inhalt melden',
    exportData: 'Meine Daten exportieren',
    deleteAccount: 'Konto löschen',
  },
  it: {
    send: 'Invia',
    reportAi: 'Segnala contenuto IA',
    exportData: 'Esporta i miei dati',
    deleteAccount: 'Elimina account',
  },
  pt: {
    send: 'Enviar',
    reportAi: 'Denunciar conteúdo de IA',
    exportData: 'Exportar meus dados',
    deleteAccount: 'Excluir conta',
  },
  ru: {
    send: 'Отправить',
    reportAi: 'Пожаловаться на ИИ-контент',
    exportData: 'Экспортировать данные',
    deleteAccount: 'Удалить аккаунт',
  },
};

export function tLocale(
  localeCode: string | undefined,
  key: keyof (typeof UI_LOCALE_STRINGS)['en']
): string {
  const base = (localeCode || 'en').toLowerCase().split('-')[0];
  return UI_LOCALE_STRINGS[base]?.[key] || UI_LOCALE_STRINGS.en[key];
}
