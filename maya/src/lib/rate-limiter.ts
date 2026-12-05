/**
 * Rate Limiter & Account Quota Manager
 * Enforces per-user daily request quotas to manage LLM API costs.
 */

export type QuotaStatus = {
  allowed: boolean;
  currentUsage: number;
  dailyLimit: number;
  remaining: number;
  resetTimeMs: number;
};

export type SubscriptionTier = 'free' | 'pro';

const TIER_LIMITS: Record<SubscriptionTier, number> = {
  free: 50, // 50 requests per day for standard accounts
  pro: 500, // 500 requests for Pro
};

const ADMIN_UIDS = new Set(['admin', 'super_user', 'user_admin']);

// In-memory cache for server-side rate limiting where localStorage isn't available.
const serverRateLimitMap = new Map<string, number>();

function getTodayKey(userId: string): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  return `rate_limit_${userId}_${dateStr}`;
}

/**
 * Checks if a user is within their daily request quota based on their tier.
 */
export function checkRateLimit(userId: string, tier: SubscriptionTier = 'free', customLimit?: number): QuotaStatus {
  const limit = customLimit || TIER_LIMITS[tier] || TIER_LIMITS.free;
  
  // Admins have unlimited quota
  if (ADMIN_UIDS.has(userId)) {
    return {
      allowed: true,
      currentUsage: 0,
      dailyLimit: 999999,
      remaining: 999999,
      resetTimeMs: 0,
    };
  }

  let usage = 0;
  const key = getTodayKey(userId);
  if (typeof window !== 'undefined') {
    try {
      const val = localStorage.getItem(key);
      usage = val ? parseInt(val, 10) : 0;
    } catch (e) {}
  } else {
    // Server-side
    usage = serverRateLimitMap.get(key) || 0;
  }

  const remaining = Math.max(0, limit - usage);
  const nextDay = new Date();
  nextDay.setHours(24, 0, 0, 0);

  return {
    allowed: usage < limit,
    currentUsage: usage,
    dailyLimit: limit,
    remaining: remaining,
    resetTimeMs: nextDay.getTime(),
  };
}

/**
 * Increments the daily request count for a user
 */
export function incrementRateLimitUsage(userId: string): number {
  const key = getTodayKey(userId);
  if (typeof window !== 'undefined') {
    try {
      const usage = (parseInt(localStorage.getItem(key) || '0', 10)) + 1;
      localStorage.setItem(key, usage.toString());
      return usage;
    } catch (e) {}
  } else {
    // Server-side
    const usage = (serverRateLimitMap.get(key) || 0) + 1;
    serverRateLimitMap.set(key, usage);
    return usage;
  }
  return 1;
}
