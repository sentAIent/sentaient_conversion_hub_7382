import { describe, expect, it } from 'vitest';
import {
  SUBSCRIPTION_PLANS,
  isNativeStoreBuild,
  resolveBillingProvider,
} from '@/lib/platform-billing';

describe('Platform Billing & Store Compliance', () => {
  it('routes iOS to Apple IAP, Android to Google Play, and Web to Stripe', () => {
    expect(resolveBillingProvider('ios')).toBe('apple_iap');
    expect(resolveBillingProvider('android')).toBe('google_play');
    expect(resolveBillingProvider('web')).toBe('stripe');

    expect(isNativeStoreBuild('ios')).toBe(true);
    expect(isNativeStoreBuild('android')).toBe(true);
    expect(isNativeStoreBuild('web')).toBe(false);
  });

  it('defines RevenueCat and Stripe identifiers for every tier', () => {
    expect(SUBSCRIPTION_PLANS.length).toBeGreaterThanOrEqual(3);
    for (const plan of SUBSCRIPTION_PLANS) {
      expect(plan.revenueCatProductId).toBeTruthy();
      expect(plan.stripePriceEnvKey).toBeTruthy();
    }
  });
});
