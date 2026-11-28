import React, { createContext, useContext, useState, useEffect } from 'react';

const TRANSLATIONS = {
  en: {
    dashboard: 'Dashboard',
    directory: 'App Directory',
    cybersecurity: 'Cybersecurity',
    compliance: 'Compliance',
    incidents: 'Incidents',
    settings: 'Settings',
    performance: 'Performance',
    threatMap: 'Global Threat Map',
    accessLogs: 'Access Logs',
    warRoom: 'CISO War Room',
    evidenceVault: 'Compliance Evidence Vault',
    ebpfMicroseg: 'eBPF Micro-Segmentation',
    blastRadius: 'Blast Radius Simulator',
    mcpFirewall: 'MCP Agent Firewall',
    systemHealthy: 'System Healthy',
    logout: 'Logout',
    coreMetric: 'Core Value Metric: 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.'
  },
  es: {
    dashboard: 'Panel de Control',
    directory: 'Directorio de Aplicaciones',
    cybersecurity: 'Ciberseguridad',
    compliance: 'Cumplimiento',
    incidents: 'Incidentes',
    settings: 'Configuración',
    performance: 'Rendimiento',
    threatMap: 'Mapa Global de Amenazas',
    accessLogs: 'Registros de Acceso',
    warRoom: 'Sala de Crisis CISO',
    evidenceVault: 'Bóveda de Evidencia',
    ebpfMicroseg: 'Microsegmentación eBPF',
    blastRadius: 'Simulador de Radio de Impacto',
    mcpFirewall: 'Cortafuegos de Agentes MCP',
    systemHealthy: 'Sistema Seguro',
    logout: 'Cerrar Sesión',
    coreMetric: 'Métrica Clave: El 80% de las brechas en la nube provienen de permisos IAM excesivos o cambios manuales de ClickOps.'
  },
  de: {
    dashboard: 'Übersicht',
    directory: 'Anwendungsverzeichnis',
    cybersecurity: 'Cybersicherheit',
    compliance: 'Compliance',
    incidents: 'Vorfälle',
    settings: 'Einstellungen',
    performance: 'Leistung',
    threatMap: 'Globale Bedrohungskarte',
    accessLogs: 'Zugriffsprotokolle',
    warRoom: 'CISO Lagezentrum',
    evidenceVault: 'Compliance-Beweisarchiv',
    ebpfMicroseg: 'eBPF Mikrosegmentierung',
    blastRadius: 'Auswirkungsbereich-Simulator',
    mcpFirewall: 'MCP Agent Firewall',
    systemHealthy: 'System Sicher',
    logout: 'Abmelden',
    coreMetric: 'Kernmetrik: 80% aller Cloud-Sicherheitsverletzungen entstehen durch übermäßige IAM-Rechte oder manuelle ClickOps-Änderungen.'
  },
  ja: {
    dashboard: 'ダッシュボード',
    directory: 'アプリ一覧',
    cybersecurity: 'サイバーセキュリティ',
    compliance: 'コンプライアンス',
    incidents: 'インシデント',
    settings: '設定',
    performance: 'パフォーマンス',
    threatMap: 'グローバル脅威マップ',
    accessLogs: 'アクセスログ',
    warRoom: 'CISO作戦本部',
    evidenceVault: '証拠保管ヴォールト',
    ebpfMicroseg: 'eBPF マイクロセグメンテーション',
    blastRadius: 'ブラスト半径シミュレーター',
    mcpFirewall: 'MCPエージェントファイアウォール',
    systemHealthy: 'システム正常',
    logout: 'ログアウト',
    coreMetric: '重要指標: クラウド侵害の80%は過剰なIAM権限または手動のClickOps変更に起因します。'
  },
  ar: {
    dashboard: 'لوحة التحكم',
    directory: 'دليل التطبيقات',
    cybersecurity: 'الأمن السيبراني',
    compliance: 'الامتثال والرقابة',
    incidents: 'الحوادث الأمنية',
    settings: 'الإعدادات',
    performance: 'الأداء والسرعة',
    threatMap: 'خريطة التهديدات العالمية',
    accessLogs: 'سجلات الوصول',
    warRoom: 'غرفة عمليات CISO',
    evidenceVault: 'مستودع أدلة الامتثال',
    ebpfMicroseg: 'عزل eBPF الدقيق',
    blastRadius: 'محاكي نطاق التأثير',
    mcpFirewall: 'جدار حماية وكلاء MCP',
    systemHealthy: 'النظام محمي ومستقر',
    logout: 'تسجيل الخروج',
    coreMetric: 'المعيار الأساسي: 80% من جميع اختراقات السحابة تنجم عن أذونات IAM المفرطة أو تغييرات ClickOps اليدوية.'
  }
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [locale, setLocale] = useState(() => localStorage.getItem('LIGHTSPEED_LOCALE') || 'en');

  useEffect(() => {
    localStorage.setItem('LIGHTSPEED_LOCALE', locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  const t = (key) => {
    return TRANSLATIONS[locale]?.[key] || TRANSLATIONS.en[key] || key;
  };

  const isRTL = locale === 'ar';

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, isRTL, availableLocales: Object.keys(TRANSLATIONS) }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    return {
      locale: 'en',
      setLocale: () => {},
      t: (key) => key,
      isRTL: false,
      availableLocales: ['en']
    };
  }
  return context;
}
