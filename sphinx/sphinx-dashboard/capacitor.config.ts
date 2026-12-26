// capacitor.config.ts
// Capacitor 6 Multi-Platform Mobile Deployment Configuration
// Targets Apple iOS (Xcode / App Store) and Google Android (Android Studio / Play Store)

interface SphinxCapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: Record<string, unknown>;
  ios?: Record<string, unknown>;
  android?: Record<string, unknown>;
  plugins?: Record<string, Record<string, unknown>>;
}

const config: SphinxCapacitorConfig = {
  appId: 'ai.sentaient.sphinx',
  appName: 'SPHINX Tactical OS',
  webDir: 'out',
  server: {
    androidScheme: 'https',
    cleartext: false
  },
  ios: {
    contentInset: 'always',
    preferredContentMode: 'mobile',
    scheme: 'SPHINX Tactical OS'
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#050811',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#050811'
    }
  }
};

export default config;
