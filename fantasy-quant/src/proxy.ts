import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Create a new ratelimiter, that allows 10 requests per 10 seconds when Upstash is configured
const ratelimit = process.env.UPSTASH_REDIS_REST_URL
  ? new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(10, '10 s'),
      analytics: true,
    })
  : null;

const FALLBACK_WINDOW_MS = 10_000;
const FALLBACK_MAX_REQUESTS = 60;
const FALLBACK_MAX_TRACKED_IPS = 5_000;
const memoryRateStore = new Map<string, number[]>();

function checkInMemoryRateLimit(ip: string): {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
} {
  const now = Date.now();
  const windowStart = now - FALLBACK_WINDOW_MS;

  if (!memoryRateStore.has(ip) && memoryRateStore.size >= FALLBACK_MAX_TRACKED_IPS) {
    const oldestKey = memoryRateStore.keys().next().value;
    if (oldestKey !== undefined) {
      memoryRateStore.delete(oldestKey);
    }
  }

  const existing = memoryRateStore.get(ip) ?? [];
  const activeTimestamps = existing.filter((ts) => ts > windowStart);

  if (activeTimestamps.length >= FALLBACK_MAX_REQUESTS) {
    memoryRateStore.set(ip, activeTimestamps);
    const oldestInWindow = activeTimestamps[0] ?? now;
    return {
      success: false,
      limit: FALLBACK_MAX_REQUESTS,
      remaining: 0,
      reset: oldestInWindow + FALLBACK_WINDOW_MS,
    };
  }

  activeTimestamps.push(now);
  memoryRateStore.set(ip, activeTimestamps);
  const oldestInWindow = activeTimestamps[0] ?? now;

  return {
    success: true,
    limit: FALLBACK_MAX_REQUESTS,
    remaining: Math.max(0, FALLBACK_MAX_REQUESTS - activeTimestamps.length),
    reset: oldestInWindow + FALLBACK_WINDOW_MS,
  };
}

export async function proxy(request: NextRequest) {
  // If the request is for an API route, apply rate limiting (Upstash or in-memory fallback)
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const result = ratelimit
      ? await ratelimit.limit(ip)
      : checkInMemoryRateLimit(ip);

    if (!result.success) {
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: {
          'X-RateLimit-Limit': result.limit.toString(),
          'X-RateLimit-Remaining': result.remaining.toString(),
          'X-RateLimit-Reset': result.reset.toString(),
        },
      });
    }
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
