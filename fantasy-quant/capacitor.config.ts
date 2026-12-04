import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.sentaient.fantasyquant',
  appName: 'FantasyQuant',
  webDir: 'out',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
    // In mobile production, loads remote app with local fallback & push notifications
    url: process.env.CAPACITOR_SERVER_URL || undefined,
    cleartext: false,
  },
  ios: {
    contentInset: 'always',
    allowsLinkPreview: false,
    scheme: 'fantasyquant',
    backgroundColor: '#020617', // slate-950
  },
  android: {
    backgroundColor: '#020617',
    allowMixedContent: false,
    captureInput: true,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    Purchases: {
      apiKey: process.env.NEXT_PUBLIC_REVENUECAT_API_KEY || '',
    },
  },
};

export default config;
