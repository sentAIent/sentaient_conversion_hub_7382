import Stripe from 'stripe';

/**
 * Lazily instantiates a Stripe client only when a real secret key is configured.
 * Returns null instead of falling back to a hardcoded placeholder key.
 */
export function getStripeClient(): Stripe | null {
  const apiKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!apiKey || apiKey === 'sk_test_123' || apiKey.includes('replace_me')) {
    return null;
  }

  return new Stripe(apiKey, {
    apiVersion: '2023-10-16' as Stripe.LatestApiVersion,
  });
}
