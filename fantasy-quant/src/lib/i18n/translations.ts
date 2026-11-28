export type LocaleCode = 'en' | 'es' | 'ar';

export interface LocaleDictionary {
  code: LocaleCode;
  dir: 'ltr' | 'rtl';
  label: string;
  navSearchPlaceholder: string;
  warRoomTitle: string;
  upgradeCta: string;
  accountDeletion: string;
}

export const LOCALES: Record<LocaleCode, LocaleDictionary> = {
  en: {
    code: 'en',
    dir: 'ltr',
    label: 'English',
    navSearchPlaceholder: 'Search Engine',
    warRoomTitle: 'Sunday Inactive War Room',
    upgradeCta: 'Upgrade to Pro',
    accountDeletion: 'Delete Account',
  },
  es: {
    code: 'es',
    dir: 'ltr',
    label: 'Español',
    navSearchPlaceholder: 'Buscar Motor',
    warRoomTitle: 'Sala de Inactivos Dominical',
    upgradeCta: 'Actualizar a Pro',
    accountDeletion: 'Eliminar Cuenta',
  },
  ar: {
    code: 'ar',
    dir: 'rtl',
    label: 'العربية',
    navSearchPlaceholder: 'بحث في المحرك',
    warRoomTitle: 'غرفة الطوارئ للإصابات',
    upgradeCta: 'الترقية إلى Pro',
    accountDeletion: 'حذف الحساب',
  },
};
