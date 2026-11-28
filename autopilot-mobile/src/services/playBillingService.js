/**
 * Google Play Billing Service (Billing Client 6.2+)
 */

export class PlayBillingService {
  constructor() {
    this.connected = false;
    this.purchasedSkus = new Set();
  }

  async startConnection() {
    this.connected = true;
    return { status: 'CONNECTED', billingResponseCode: 0 };
  }

  async queryPurchases() {
    return Array.from(this.purchasedSkus).map((sku) => ({
      orderId: `order_${Date.now()}`,
      packageName: 'com.sentaient.autopilotmobile',
      productId: sku,
      purchaseTime: Date.now(),
      purchaseState: 1, // PURCHASED
      acknowledged: true,
    }));
  }

  async launchBillingFlow(sku) {
    if (!this.connected) await this.startConnection();
    this.purchasedSkus.add(sku);
    return {
      responseCode: 0, // OK
      purchaseToken: `token_${Math.random().toString(36).substring(2)}`,
      sku,
    };
  }
}

export const playBilling = new PlayBillingService();
