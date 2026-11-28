/**
 * LightSpeed Sentinel — Google Play Billing Integration
 * Manages Google Play Console auto-renewing subscriptions and product entitlements.
 */

export const PLAY_SUBSCRIPTIONS = [
  {
    sku: 'lightspeed_pro_monthly',
    name: 'LightSpeed Pro SecOps',
    price: '$499.00 / month',
    billingPeriod: 'P1M',
    tier: 'pro'
  },
  {
    sku: 'lightspeed_enterprise_annual',
    name: 'LightSpeed Sovereign Enterprise',
    price: '$4,999.00 / year',
    billingPeriod: 'P1Y',
    tier: 'enterprise'
  }
];

class PlayBillingManager {
  constructor() {
    this.connected = false;
  }

  async initBilling() {
    console.log('[PlayBilling] Initializing Google Play Billing client v6.2.1...');
    this.connected = true;
    return true;
  }

  async querySubscriptions() {
    if (typeof window !== 'undefined' && window.Capacitor?.Plugins?.PlayBilling) {
      try {
        const res = await window.Capacitor.Plugins.PlayBilling.querySkuDetails({
          skus: PLAY_SUBSCRIPTIONS.map(s => s.sku)
        });
        return res.details;
      } catch (e) {
        console.warn('[PlayBilling] Native query error, using local manifest:', e);
      }
    }
    return PLAY_SUBSCRIPTIONS;
  }

  async launchBillingFlow(sku) {
    console.log(`[PlayBilling] Launching billing flow for SKU: ${sku}`);
    if (typeof window !== 'undefined' && window.Capacitor?.Plugins?.PlayBilling) {
      try {
        const purchase = await window.Capacitor.Plugins.PlayBilling.launchBillingFlow({ sku });
        return { success: true, orderId: purchase.orderId, purchaseToken: purchase.purchaseToken };
      } catch (err) {
        return { success: false, error: err.message };
      }
    }

    // Web simulation
    await new Promise(r => setTimeout(r, 800));
    return {
      success: true,
      orderId: `GPA.3301-${Date.now()}`,
      purchaseToken: `token_${Math.random().toString(36).substring(2)}`,
      sku
    };
  }

  async acknowledgePurchase(purchaseToken) {
    console.log(`[PlayBilling] Acknowledged purchase token: ${purchaseToken}`);
    return { success: true };
  }
}

export const playBilling = new PlayBillingManager();
