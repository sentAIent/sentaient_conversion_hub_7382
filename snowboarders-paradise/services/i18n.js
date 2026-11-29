// Multi-Locale Internationalization (i18n) & RTL Layout Support
// Covers world-renowned mountain ranges: Chamonix (FR), Zermatt (DE), Hakuba (JA), Andes (ES), Atlas (AR)

export const SUPPORTED_LOCALES = ['en', 'fr', 'de', 'ja', 'es', 'ar'];

const TRANSLATIONS = {
  en: {
    mountain_title: "Snowboarder's Paradise",
    drop_in: "DROP IN [SPACE]",
    speed: "SPEED",
    altitude: "ALTITUDE",
    edge_tune: "EDGE TUNE",
    avalanche_warning: "AVALANCHE WARNING",
    weather: "METEOROLOGY",
    tyrolean_zipline: "TYROLEAN ZIPLINE",
    hot_springs: "HOT SPRINGS",
    ice_cave: "ICE CAVE",
    radiosonde: "RADIOSONDE",
    chase_drone: "CHASE DRONE"
  },
  fr: {
    mountain_title: "Le Paradis du Snowboard",
    drop_in: "DÉPART [ESPACE]",
    speed: "VITESSE",
    altitude: "ALTITUDE",
    edge_tune: "AFFÛTAGE CARRES",
    avalanche_warning: "DANGER D'AVALANCHE",
    weather: "MÉTÉOROLOGIE",
    tyrolean_zipline: "TYROLIENNE",
    hot_springs: "SOURCES CHAUDES",
    ice_cave: "GROTTE DE GLACE",
    radiosonde: "BALLON SONDE",
    chase_drone: "DRONE SUIVEUR"
  },
  de: {
    mountain_title: "Snowboarder-Paradies",
    drop_in: "STARTEN [LEERTASTE]",
    speed: "GESCHWINDIGKEIT",
    altitude: "HÖHE",
    edge_tune: "KANTENSCHLIFF",
    avalanche_warning: "LAWINENWARNUNG",
    weather: "WETTERBERICHT",
    tyrolean_zipline: "TIROLER SEILBAHN",
    hot_springs: "THERMALBAD",
    ice_cave: "EISHÖHLE",
    radiosonde: "WETTERBALLON",
    chase_drone: "FOLGEDRONE"
  },
  ja: {
    mountain_title: "スノーボーダーズ・パラダイス",
    drop_in: "ドロップイン [SPACE]",
    speed: "速度",
    altitude: "標高",
    edge_tune: "エッジチューン",
    avalanche_warning: "雪崩警報",
    weather: "気象情報",
    tyrolean_zipline: "チロリアンジップライン",
    hot_springs: "温泉",
    ice_cave: "氷穴洞窟",
    radiosonde: "ラジオゾンデ",
    chase_drone: "追尾ドローン"
  },
  es: {
    mountain_title: "El Paraíso del Snowboarder",
    drop_in: "DESCENDER [ESPACIO]",
    speed: "VELOCIDAD",
    altitude: "ALTITUD",
    edge_tune: "AFILADO DE BORDES",
    avalanche_warning: "ALERTA DE AVALANCHA",
    weather: "METEOROLOGÍA",
    tyrolean_zipline: "TIROLESA",
    hot_springs: "AGUAS TERMALES",
    ice_cave: "CUEVA DE HIELO",
    radiosonde: "RADIOSONDA",
    chase_drone: "DRON DE SEGUIMIENTO"
  },
  ar: {
    mountain_title: "جنة متزلجي الثلج",
    drop_in: "انطلق [المسافة]",
    speed: "السرعة",
    altitude: "الارتفاع",
    edge_tune: "شحذ الحواف",
    avalanche_warning: "تحذير الانهيار الثلجي",
    weather: "الأرصاد الجوية",
    tyrolean_zipline: "حبل الانزلاق التيرولي",
    hot_springs: "الينابيع الحارة",
    ice_cave: "كهف الجليد",
    radiosonde: "مسبار الطقس",
    chase_drone: "طائرة التصوير بدون طيار"
  }
};

class I18nService {
  constructor() {
    this.currentLocale = 'en';
  }

  setLocale(locale) {
    if (SUPPORTED_LOCALES.includes(locale)) {
      this.currentLocale = locale;
      if (typeof document !== 'undefined') {
        document.documentElement.dir = this.isRTL() ? 'rtl' : 'ltr';
        document.documentElement.lang = locale;
      }
    }
  }

  isRTL() {
    return this.currentLocale === 'ar';
  }

  t(key) {
    const localeDict = TRANSLATIONS[this.currentLocale] || TRANSLATIONS.en;
    return localeDict[key] || TRANSLATIONS.en[key] || key;
  }
}

export const i18n = new I18nService();
export const t = (k) => i18n.t(k);
export const isRTL = () => i18n.isRTL();
