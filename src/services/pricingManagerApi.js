import { getAuthHeaders } from '../utils/authToken';

const API_BASE = '/api/pricing-manager';

async function callPricingApi(endpoint, { method = 'GET', body = null, tenantId = null } = {}) {
  const headers = await getAuthHeaders({
    'Content-Type': 'application/json',
  });
  const qs = method === 'GET' && tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : '';
  const payload = method === 'POST' ? JSON.stringify({ ...(body || {}), ...(tenantId ? { tenantId } : {}) }) : undefined;

  const res = await fetch(`${API_BASE}/${endpoint}${qs}`, {
    method,
    headers,
    body: payload,
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `Pricing API HTTP ${res.status}`);
  }
  return data;
}

export async function fetchPricingState({ tenantId = null } = {}) {
  return callPricingApi('state', { method: 'GET', tenantId });
}

export async function connectTenantStripe(payload, { tenantId = null } = {}) {
  return callPricingApi('connect', { method: 'POST', body: payload, tenantId });
}

export async function syncCatalogToStripe(payload = {}, { tenantId = null } = {}) {
  return callPricingApi('sync-catalog', { method: 'POST', body: payload, tenantId });
}

export async function upsertPricingSku(payload, { tenantId = null } = {}) {
  return callPricingApi('upsert-sku', { method: 'POST', body: payload, tenantId });
}

export async function rollbackPricingSku(payload, { tenantId = null } = {}) {
  return callPricingApi('rollback', { method: 'POST', body: payload, tenantId });
}

export async function managePricingPromo(payload, { tenantId = null } = {}) {
  return callPricingApi('promo', { method: 'POST', body: payload, tenantId });
}

export async function managePricingExperiment(payload, { tenantId = null } = {}) {
  return callPricingApi('experiment', { method: 'POST', body: payload, tenantId });
}

export async function runPricingOptimizer(payload = {}, { tenantId = null } = {}) {
  return callPricingApi('optimize', { method: 'POST', body: payload, tenantId });
}

export async function pullLiveFromStripe({ tenantId = null } = {}) {
  return callPricingApi('sync-live-from-stripe', { method: 'POST', body: {}, tenantId });
}
