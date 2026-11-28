/**
 * In-Memory Fallback Store for Developer API Keys, Usage Metrics, and Coaches
 * Used when Supabase credentials are absent or in local/sandbox testing.
 */

export interface FallbackApiKey {
  id: string;
  key_value: string;
  name: string;
  status: 'active' | 'revoked';
  usage_limit: number;
  usage_count: number;
  tier: string;
  created_at: string;
}

const fallbackKeys: FallbackApiKey[] = [
  {
    id: 'key-demo-1',
    key_value: 'fq_live_demo_9f8e7d6c5b4a3210',
    name: 'Syndicate Production Feed',
    status: 'active',
    usage_limit: 50000,
    usage_count: 14250,
    tier: 'max',
    created_at: new Date().toISOString(),
  },
];

export function getApiKeys(): FallbackApiKey[] {
  return [...fallbackKeys];
}

export function generateApiKey(name: string): FallbackApiKey {
  const chars = 'abcdef0123456789';
  let randomPart = '';
  for (let i = 0; i < 20; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const newKey: FallbackApiKey = {
    id: `key-${Date.now()}`,
    key_value: `fq_live_${randomPart}`,
    name: name || 'Developer API Key',
    status: 'active',
    usage_limit: 5000,
    usage_count: 0,
    tier: 'developer',
    created_at: new Date().toISOString(),
  };
  fallbackKeys.unshift(newKey);
  return newKey;
}

export function revokeApiKey(keyId: string): boolean {
  const found = fallbackKeys.find((k) => k.id === keyId);
  if (!found) return false;
  found.status = 'revoked';
  return true;
}

export function validateApiKey(keyValue: string): FallbackApiKey | null {
  const found = fallbackKeys.find((k) => k.key_value === keyValue && k.status === 'active');
  if (found) {
    found.usage_count += 1;
    return found;
  }
  // Also accept any well-formed fq_live_ key in sandbox
  if (keyValue.startsWith('fq_live_') && keyValue.length >= 16) {
    return {
      id: 'key-sandbox',
      key_value: keyValue,
      name: 'Sandbox Key',
      status: 'active',
      usage_limit: 5000,
      usage_count: 1,
      tier: 'developer',
      created_at: new Date().toISOString(),
    };
  }
  return null;
}

export const mockUsageData = Array.from({ length: 12 }, (_, idx) => ({
  hour: `${String(idx * 2).padStart(2, '0')}:00`,
  requests: 950 + ((idx * 173) % 600),
  latency: 16 + (idx % 9),
  errors: idx % 5 === 0 ? 1 : 0,
}));

export const mockCoaches = [
  {
    coach: 'Mike Macdonald',
    team: 'SEA',
    offensivePaceRank: 9,
    passRateOverExpectedPct: 3.4,
    fourthDownAggressionScore: 84,
    blitzRatePct: 24.5,
  },
  {
    coach: 'Dan Campbell',
    team: 'DET',
    offensivePaceRank: 4,
    passRateOverExpectedPct: 1.8,
    fourthDownAggressionScore: 98,
    blitzRatePct: 31.2,
  },
  {
    coach: 'Andy Reid',
    team: 'KC',
    offensivePaceRank: 6,
    passRateOverExpectedPct: 5.2,
    fourthDownAggressionScore: 76,
    blitzRatePct: 34.0,
  },
  {
    coach: 'Brian Schottenheimer',
    team: 'DAL',
    offensivePaceRank: 8,
    passRateOverExpectedPct: 4.1,
    fourthDownAggressionScore: 71,
    blitzRatePct: 27.8,
  },
];
