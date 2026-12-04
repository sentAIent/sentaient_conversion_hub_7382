/**
 * Native Mobile Store & In-App Purchase (IAP) Service
 *
 * Bridges Apple App Store (StoreKit 2) and Google Play Billing v7
 * via @revenuecat/purchases-capacitor for iOS/Android native Capacitor shells.
 */

export interface CustomerEntitlements {
  tier: 'free' | 'pro' | 'max';
  isActive: boolean;
  expirationDate: string | null;
  store: 'app_store' | 'play_store' | 'stripe';
}

export class NativeStoreService {
  private static instance: NativeStoreService;
  private initialized = false;

  private constructor() {}

  public static getInstance(): NativeStoreService {
    if (!NativeStoreService.instance) {
      NativeStoreService.instance = new NativeStoreService();
    }
    return NativeStoreService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.initialized || typeof window === 'undefined') return;

    try {
      const { Capacitor } = await import('@capacitor/core');
      if (!Capacitor.isNativePlatform()) return;

      const platform = Capacitor.getPlatform();
      const apiKey =
        platform === 'ios'
          ? process.env.NEXT_PUBLIC_REVENUECAT_APPLE_KEY || process.env.NEXT_PUBLIC_REVENUECAT_API_KEY
          : process.env.NEXT_PUBLIC_REVENUECAT_GOOGLE_KEY || process.env.NEXT_PUBLIC_REVENUECAT_API_KEY;

      if (!apiKey) return;

      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      await Purchases.configure({ apiKey });
      this.initialized = true;
    } catch {
      // Non-native or unconfigured environment
    }
  }

  /**
   * Restores existing purchases (Mandatory for Apple App Store Review Guideline 3.1.1)
   */
  public async restorePurchases(): Promise<CustomerEntitlements> {
    if (typeof window !== 'undefined') {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (Capacitor.isNativePlatform()) {
          await this.initialize();
          const { Purchases } = await import('@revenuecat/purchases-capacitor');
          const { customerInfo } = await Purchases.restorePurchases();
          const active = customerInfo?.entitlements?.active || {};

          if (active.max || active.syndicate_max) {
            const ent = active.max || active.syndicate_max;
            return {
              tier: 'max',
              isActive: true,
              expirationDate: ent.expirationDate || null,
              store: Capacitor.getPlatform() === 'ios' ? 'app_store' : 'play_store',
            };
          }
          if (active.pro) {
            return {
              tier: 'pro',
              isActive: true,
              expirationDate: active.pro.expirationDate || null,
              store: Capacitor.getPlatform() === 'ios' ? 'app_store' : 'play_store',
            };
          }
          return {
            tier: 'free',
            isActive: false,
            expirationDate: null,
            store: Capacitor.getPlatform() === 'ios' ? 'app_store' : 'play_store',
          };
        }
      } catch {
        // Fallback to web profile entitlement check
      }

      try {
        const res = await fetch('/api/user/settings');
        if (res.ok) {
          const data = await res.json();
          const dbTier = String(data?.subscription_tier || 'free').toLowerCase();
          if (dbTier === 'max' || dbTier === 'pro') {
            return {
              tier: dbTier,
              isActive: true,
              expirationDate: null,
              store: 'stripe',
            };
          }
        }
      } catch {
        // Ignore network error
      }
    }

    return {
      tier: 'free',
      isActive: false,
      expirationDate: null,
      store: 'stripe',
    };
  }

  public async purchasePackage(packageId: 'fq_pro_monthly' | 'fq_max_monthly'): Promise<CustomerEntitlements> {
    await this.initialize();
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      const offerings = await Purchases.getOfferings();
      const targetKey = packageId.includes('max') ? 'max' : 'pro';
      const pkg = offerings.current?.availablePackages.find((p) =>
        p.identifier.toLowerCase().includes(targetKey)
      );
      if (!pkg) {
        throw new Error(`Store package ${packageId} not found in active RevenueCat offering`);
      }
      const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg });
      const isMax = Boolean(customerInfo.entitlements.active.max || customerInfo.entitlements.active.syndicate_max);
      const isPro = Boolean(customerInfo.entitlements.active.pro);
      return {
        tier: isMax ? 'max' : isPro ? 'pro' : 'free',
        isActive: isMax || isPro,
        expirationDate: null,
        store: Capacitor.getPlatform() === 'ios' ? 'app_store' : 'play_store',
      };
    }

    return {
      tier: 'free',
      isActive: false,
      expirationDate: null,
      store: 'stripe',
    };
  }
}

export const nativeStore = NativeStoreService.getInstance();
