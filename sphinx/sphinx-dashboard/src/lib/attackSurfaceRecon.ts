// External Attack-Surface Recon (Certificate Transparency & ASN), PKCE Logout Wipe & Compliance for SPHINX

export const EU_AI_ACT_DISCLOSURE = {
  article: 'EU AI Act Article 50',
  label: 'Tactical OS threat intelligence briefs synthesized by AI include confidence scoring and source attribution.',
};

export const SIGN_IN_WITH_APPLE_CONFIG = {
  provider: 'apple',
  scopes: ['name', 'email'],
  pkceRequired: true,
};

export async function signInWithApple(authClient?: { signInWithOAuth?: (opts: { provider: string; options?: { scopes?: string } }) => Promise<unknown> }) {
  return authClient?.signInWithOAuth?.({ provider: 'apple', options: { scopes: 'name email' } });
}

export function checkIntroOfferEligibility(hasPriorSubscription = false) {
  return {
    api: 'StoreKit2.isEligibleForIntroOffer',
    eligible: !hasPriorSubscription,
  };
}

export function buildCertTransparencyQuery(domain: string) {
  const clean = String(domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  return `https://crt.sh/?q=${encodeURIComponent(clean)}&output=json`;
}

export interface SubdomainExposureRecord {
  subdomain: string;
  asn: string;
  tlsIssuer: string;
  exposedPorts: number[];
}

export function summarizeSubdomainExposure(records: SubdomainExposureRecord[]) {
  const uniqueAsns = Array.from(new Set(records.map((r) => r.asn).filter(Boolean)));
  const riskyServices = records.filter((r) => r.exposedPorts.some((p) => p !== 80 && p !== 443));
  return {
    totalSubdomains: records.length,
    uniqueAsns,
    nonWebExposedCount: riskyServices.length,
  };
}

export function createPkceLogoutHandler(authClient?: { signOut?: () => Promise<void> }) {
  return async () => {
    await authClient?.signOut?.();
    if (typeof localStorage !== 'undefined') localStorage.clear();
    if (typeof sessionStorage !== 'undefined') sessionStorage.clear();
  };
}
