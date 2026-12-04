export type LocaleCode = 'en' | 'es' | 'ar';

export interface LocaleDictionary {
  code: LocaleCode;
  dir: 'ltr' | 'rtl';
  label: string;
  navSearchPlaceholder: string;
  navScouting: string;
  navDfs: string;
  navOdds: string;
  navLeagues: string;
  navQuantLab: string;
  navDictionary: string;
  navShare: string;
  navAccount: string;
  navSignIn: string;
  warRoomTitle: string;
  upgradeCta: string;
  accountDeletion: string;
  privacyPolicy: string;
  termsOfService: string;
  heroBadge: string;
  heroHeadlinePrefix: string;
  heroHeadlineHighlight: string;
  heroSubtitle: string;
  heroLaunchCta: string;
  heroExploreCta: string;
  footerDisclaimer: string;
}

export const LOCALES: Record<LocaleCode, LocaleDictionary> = {
  en: {
    code: 'en',
    dir: 'ltr',
    label: 'English',
    navSearchPlaceholder: 'Search Engine',
    navScouting: 'Scouting & Matchups',
    navDfs: 'DFS & Tournaments',
    navOdds: 'Odds & Betting',
    navLeagues: 'In-Season & Leagues',
    navQuantLab: 'Quant Lab & MLOps',
    navDictionary: 'Dictionary',
    navShare: 'Share',
    navAccount: 'Account',
    navSignIn: 'Sign In',
    warRoomTitle: 'Sunday Inactive War Room',
    upgradeCta: 'Upgrade to Pro',
    accountDeletion: 'Delete Account',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms & EULA',
    heroBadge: 'The Next Evolution of Sports Quant',
    heroHeadlinePrefix: 'Dominate your league with',
    heroHeadlineHighlight: 'algorithmic precision.',
    heroSubtitle:
      'Stop guessing. FantasyQuant combines deep-learning projections, real-time DFS optimization, and Student-t copula modeling into one institutional terminal.',
    heroLaunchCta: 'Launch Terminal',
    heroExploreCta: 'Explore Features',
    footerDisclaimer:
      'Analytical research & simulated paper-trading terminal only. Not a real-money sportsbook or gambling operator.',
  },
  es: {
    code: 'es',
    dir: 'ltr',
    label: 'Español',
    navSearchPlaceholder: 'Buscar Motor',
    navScouting: 'Scouting y Duelos',
    navDfs: 'DFS y Torneos',
    navOdds: 'Cuotas y Mercados',
    navLeagues: 'Temporada y Ligas',
    navQuantLab: 'Laboratorio Quant',
    navDictionary: 'Diccionario',
    navShare: 'Compartir',
    navAccount: 'Cuenta',
    navSignIn: 'Iniciar Sesión',
    warRoomTitle: 'Sala de Inactivos Dominical',
    upgradeCta: 'Actualizar a Pro',
    accountDeletion: 'Eliminar Cuenta',
    privacyPolicy: 'Privacidad',
    termsOfService: 'Términos y EULA',
    heroBadge: 'La Nueva Evolución Cuantitativa Deportiva',
    heroHeadlinePrefix: 'Domina tu liga con',
    heroHeadlineHighlight: 'precisión algorítmica.',
    heroSubtitle:
      'Deja de adivinar. FantasyQuant combina proyecciones de aprendizaje profundo, optimización DFS en tiempo real y cópulas Student-t en una terminal institucional.',
    heroLaunchCta: 'Abrir Terminal',
    heroExploreCta: 'Explorar Funciones',
    footerDisclaimer:
      'Solo investigación analítica y simulación sin dinero real. No opera apuestas con dinero real.',
  },
  ar: {
    code: 'ar',
    dir: 'rtl',
    label: 'العربية',
    navSearchPlaceholder: 'بحث في المحرك',
    navScouting: 'التحليل والمواجهات',
    navDfs: 'بطولات وتشكيلات DFS',
    navOdds: 'الاحتمالات والأسواق',
    navLeagues: 'إدارة الدوريات',
    navQuantLab: 'المختبر الكمي',
    navDictionary: 'القاموس',
    navShare: 'مشاركة',
    navAccount: 'الحساب',
    navSignIn: 'تسجيل الدخول',
    warRoomTitle: 'غرفة الطوارئ للإصابات',
    upgradeCta: 'الترقية إلى Pro',
    accountDeletion: 'حذف الحساب',
    privacyPolicy: 'سياسة الخصوصية',
    termsOfService: 'الشروط والأحكام',
    heroBadge: 'التطور الجديد في التحليلات الرياضية الكمية',
    heroHeadlinePrefix: 'سيطر على دوريك باستخدام',
    heroHeadlineHighlight: 'الدقة الخوارزمية.',
    heroSubtitle:
      'توقف عن التخمين. يجمع FantasyQuant بين توقعات التعلم العميق وتحسين التشكيلات ونماذج Student-t Copula في منصة احترافية واحدة.',
    heroLaunchCta: 'تشغيل المنصة',
    heroExploreCta: 'استكشاف الميزات',
    footerDisclaimer:
      'أداة بحث كمي ومحاكاة تعليمية فقط — لا تدعم المراهنات المالية الحقيقية.',
  },
};
