import { STRIPE_PRODUCTS } from '../config/stripe';
import { getAuthHeaders } from '../utils/authToken';
import { buildCheckoutAttributionMetadata, trackConversionEvent } from '../utils/utmAttribution';

export async function fetchLiveCatalog() {
  try {
    const res = await fetch('/api/matrix/stripe/catalog');
    if (!res.ok) return STRIPE_PRODUCTS;
    const data = await res.json();
    return data.catalog ? { ...STRIPE_PRODUCTS, ...data.catalog } : STRIPE_PRODUCTS;
  } catch {
    return STRIPE_PRODUCTS;
  }
}

export async function createStripeCheckoutLink(options = {}) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com';
  const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
  const mergedMetadata = buildCheckoutAttributionMetadata(options.metadata);
  trackConversionEvent('pricing_cta_click', {
    productKey: options.productKey || null,
    brand: mergedMetadata.brand || options.productKey || 'sentaient',
  });
  const res = await fetch('/api/matrix/stripe/checkout', {
    method: 'POST',
    headers,
    body: JSON.stringify({ ...options, metadata: mergedMetadata, origin }),
  });
  const data = await res.json();
  if (!res.ok || !data.url) {
    throw new Error(data.error || `Checkout session creation failed (HTTP ${res.status})`);
  }
  return data;
}

export async function startStripeCheckout(options = {}) {
  const data = await createStripeCheckoutLink(options);
  if (typeof window !== 'undefined' && data.url) {
    window.location.assign(data.url);
  }
  return data;
}

export async function verifyStripeSession(sessionId) {
  if (!sessionId) return null;
  try {
    const res = await fetch(`/api/matrix/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
