import { Capacitor } from '@capacitor/core';

export type BillingProvider = 'stripe' | 'apple_iap' | 'google_play';

export interface SubscriptionPlan {
  id: 'pro_monthly' | 'pro_annual' | 'enterprise_seat';
  label: string;
  priceDisplay: string;
  revenueCatProductId: string;
  stripePriceEnvKey: string;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'pro_monthly',
    label: 'Maya Pro Monthly',
    priceDisplay: '$19/mo',
    revenueCatProductId: 'maya_pro_monthly',
    stripePriceEnvKey: 'NEXT_PUBLIC_STRIPE_PRO_MONTHLY_PRICE_ID',
  },
  {
    id: 'pro_annual',
    label: 'Maya Pro Annual',
    priceDisplay: '$180/yr',
    revenueCatProductId: 'maya_pro_annual',
    stripePriceEnvKey: 'NEXT_PUBLIC_STRIPE_PRO_ANNUAL_PRICE_ID',
  },
  {
    id: 'enterprise_seat',
    label: 'Maya Enterprise Seat',
    priceDisplay: '$49/mo',
    revenueCatProductId: 'maya_enterprise_monthly',
    stripePriceEnvKey: 'NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID',
  },
];

/**
 * Resolves the store-compliant billing provider:
 * - iOS native (Capacitor): Apple In-App Purchase via RevenueCat
 * - Android native (Capacitor): Google Play Billing via RevenueCat
 * - Web / PWA: Stripe Checkout
 */
export function resolveBillingProvider(platformOverride?: string): BillingProvider {
  const platform = platformOverride ?? Capacitor.getPlatform();
  if (platform === 'ios') return 'apple_iap';
  if (platform === 'android') return 'google_play';
  return 'stripe';
}

export function isNativeStoreBuild(platformOverride?: string): boolean {
  const provider = resolveBillingProvider(platformOverride);
  return provider === 'apple_iap' || provider === 'google_play';
}

/**
 * Initiates a platform-compliant upgrade checkout.
 */
export async function startCompliantCheckout(params: {
  planId: SubscriptionPlan['id'];
  userId?: string;
  userEmail?: string;
  apiBaseUrl?: string;
}): Promise<{ ok: boolean; provider: BillingProvider; checkoutUrl?: string; error?: string }> {
  const provider = resolveBillingProvider();
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === params.planId);
  if (!plan) {
    return { ok: false, provider, error: 'Unknown subscription plan' };
  }

  if (provider === 'apple_iap' || provider === 'google_play') {
    try {
      const { Purchases } = await import('@revenuecat/purchases-capacitor');
      const offerings = await Purchases.getOfferings();
      const pkg = offerings.current?.availablePackages?.find(
        (p: any) => p.product?.identifier === plan.revenueCatProductId
      ) || offerings.current?.availablePackages?.[0];

      if (!pkg) {
        return {
          ok: false,
          provider,
          error: 'No store package configured in RevenueCat Offerings yet.',
        };
      }
      await Purchases.purchasePackage({ aPackage: pkg });
      return { ok: true, provider };
    } catch (err: any) {
      return {
        ok: false,
        provider,
        error: err?.message || 'In-app purchase cancelled or failed',
      };
    }
  }

  try {
    const base = params.apiBaseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? '';
    const res = await fetch(`${base}/api/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planId: plan.id,
        userId: params.userId,
        userEmail: params.userEmail,
      }),
    });
    if (!res.ok) {
      return { ok: false, provider, error: `Checkout failed (${res.status})` };
    }
    const data = await res.json();
    return { ok: true, provider, checkoutUrl: data.url };
  } catch (err: any) {
    return { ok: false, provider, error: err?.message || 'Stripe checkout error' };
  }
}
