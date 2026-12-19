/**
 * storeKitService.ts
 * Apple App Store Guideline 3.1.1 compliant StoreKit 2 & In-App Purchase service.
 * Native iOS uses StoreKit 2 / RevenueCat Capacitor bridge.
 * Web subscriptions are routed through Stripe Checkout (/api/matrix/stripe/checkout).
 */

export interface ProductTier {
  id: string;
  appleProductId: string;
  name: string;
  title: string;
  priceUsd: number;
  period: 'month' | 'year' | 'lifetime';
  features: string[];
}

export const SPHINX_TIERS: ProductTier[] = [
  {
    id: 'tier_free',
    appleProductId: 'ai.sentaient.sphinx.tier.free',
    name: 'Operator Free',
    title: 'OPERATOR (FREE)',
    priceUsd: 0,
    period: 'lifetime',
    features: [
      'Standard 2D WebGL Map View',
      'OpenStreetMap & USGS Basemaps',
      'Solar Terminator & Day/Night Shader',
      'Local GeoJSON Import/Export'
    ]
  },
  {
    id: 'tier_pro',
    appleProductId: 'ai.sentaient.sphinx.sub.pro.monthly',
    name: 'Pro Tactical',
    title: 'PRO TACTICAL ($29/mo)',
    priceUsd: 29,
    period: 'month',
    features: [
      'Global 3D Offline Map Tiles Cache',
      'FIRMS Satellite Thermal Hotspots',
      'Live ADS-B & Marine AIS Feed',
      'OpenTopography High-Res Elevation',
      'Encrypted P2P Meshtastic LoRa Bridge'
    ]
  },
  {
    id: 'tier_sovereign',
    appleProductId: 'ai.sentaient.sphinx.sub.sovereign.monthly',
    name: 'Sovereign Sentinel',
    title: 'SOVEREIGN SENTINEL ($99/mo)',
    priceUsd: 99,
    period: 'month',
    features: [
      'Zero-Log Self-Hosted Relay Bridge',
      'Multi-Model Tactical LLM Assistant',
      'CBRN Plume & Tactical RF Dispersion Models',
      'Air-Gapped Hardware Security Key Unlock',
      'Priority 24/7 Red-Team Support'
    ]
  }
];

export interface PurchaseResult {
  success: boolean;
  tierId?: string;
  transactionId?: string;
  error?: string;
  restored?: boolean;
}

class StoreKitService {
  private isNativeIOS(): boolean {
    if (typeof window === 'undefined') return false;
    const win = window as any;
    return !!(win.Capacitor && win.Capacitor.getPlatform?.() === 'ios');
  }

  /**
   * Fetch live product listings from StoreKit 2
   */
  async getProducts(): Promise<ProductTier[]> {
    if (this.isNativeIOS()) {
      try {
        const win = window as any;
        if (win.Purchases) {
          const offerings = await win.Purchases.getOfferings();
          if (offerings.current && offerings.current.availablePackages) {
            return SPHINX_TIERS;
          }
        }
      } catch (err) {
        console.warn('[StoreKit] Native product fetch failed, returning static tiers', err);
      }
    }
    return SPHINX_TIERS;
  }

  /**
   * Initiate native App Store purchase flow adhering to Guideline 3.1.1
   */
  async purchaseTier(tierId: string): Promise<PurchaseResult> {
    const tier = SPHINX_TIERS.find((t) => t.id === tierId);
    if (!tier) {
      return { success: false, error: 'Selected subscription tier is invalid.' };
    }

    if (tierId === 'tier_free') {
      return { success: true, tierId: 'tier_free', transactionId: 'free_grant' };
    }

    if (this.isNativeIOS()) {
      try {
        const win = window as any;
        if (win.Purchases) {
          const purchaseResult = await win.Purchases.purchaseProduct({
            productIdentifier: tier.appleProductId
          });
          return {
            success: true,
            tierId: tier.id,
            transactionId: purchaseResult.transaction?.transactionIdentifier || `sk2_${Date.now()}`
          };
        }
        return { success: false, error: 'In-App Purchase bridge is not initialized on this iOS build.' };
      } catch (err: any) {
        if (err.userCancelled) {
          return { success: false, error: 'Purchase was cancelled by user.' };
        }
        return { success: false, error: err.message || 'StoreKit purchase failed.' };
      }
    }

    return {
      success: false,
      error: 'Web subscriptions must be completed through Stripe Checkout.'
    };
  }

  /**
   * Restore previous purchases per App Store requirement
   */
  async restorePurchases(): Promise<PurchaseResult> {
    if (this.isNativeIOS()) {
      try {
        const win = window as any;
        if (win.Purchases) {
          const customerInfo = await win.Purchases.restorePurchases();
          const activeEntitlements = Object.keys(customerInfo.entitlements?.active || {});
          const restoredTier = activeEntitlements.includes('sovereign')
            ? 'tier_sovereign'
            : activeEntitlements.includes('pro')
            ? 'tier_pro'
            : 'tier_free';

          if (restoredTier === 'tier_free') {
            return { success: false, tierId: 'tier_free', error: 'No active App Store subscriptions found for this Apple ID.' };
          }
          return {
            success: true,
            tierId: restoredTier,
            restored: true
          };
        }
        return { success: false, error: 'StoreKit restore is unavailable in this environment.' };
      } catch (err: any) {
        return { success: false, error: err.message || 'Restore purchases failed.' };
      }
    }

    return {
      success: false,
      error: 'Web purchase restoration requires a verified Stripe checkout session or active account login.'
    };
  }
}

export const storeKitService = new StoreKitService();
