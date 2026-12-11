import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || 'https://default.upstash.io',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || 'default_token',
});

// Strict global rate limit: 30 requests per minute
const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, '60 s'),
  analytics: true,
});

// In-memory sliding-window fallback when Redis env is not configured
const localBuckets = new Map<string, { count: number; windowStart: number }>();

function checkLocalFallbackRateLimit(ip: string, limit = 40, windowMs = 60_000) {
  const now = Date.now();
  if (localBuckets.size > 3000) {
    for (const [k, v] of localBuckets.entries()) {
      if (now - v.windowStart >= windowMs) localBuckets.delete(k);
      if (localBuckets.size < 2000) break;
    }
  }
  const entry = localBuckets.get(ip);
  if (!entry || now - entry.windowStart >= windowMs) {
    localBuckets.set(ip, { count: 1, windowStart: now });
    return { allowed: true, remaining: limit - 1 };
  }
  entry.count += 1;
  return { allowed: entry.count <= limit, remaining: Math.max(0, limit - entry.count) };
}

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // --- 1. Rate Limiting for API routes (Upstash Redis with in-memory fallback) ---
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const ip = (request as any).ip ?? request.headers.get('x-forwarded-for') ?? 'unknown-ip';
    if (process.env.UPSTASH_REDIS_REST_URL) {
      try {
        const { success, limit, reset, remaining } = await ratelimit.limit(ip);
        if (!success) {
          return new NextResponse(JSON.stringify({ error: 'Too Many Requests' }), {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'X-RateLimit-Limit': limit.toString(),
              'X-RateLimit-Remaining': remaining.toString(),
              'X-RateLimit-Reset': reset.toString(),
            },
          });
        }
      } catch {
        const local = checkLocalFallbackRateLimit(ip);
        if (!local.allowed) {
          return new NextResponse(JSON.stringify({ error: 'Too Many Requests' }), {
            status: 429,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }
    } else {
      const local = checkLocalFallbackRateLimit(ip);
      if (!local.allowed) {
        return new NextResponse(JSON.stringify({ error: 'Too Many Requests' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
  }

  // --- 2. Content Security Policy (CSP) & OWASP Headers ---
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://apis.google.com https://www.gstatic.com https://www.google-analytics.com https://www.googletagmanager.com https://app.posthog.com https://eu.posthog.com https://*.posthog.com https://cdn.jsdelivr.net;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' blob: data: https://firebasestorage.googleapis.com https://www.google-analytics.com https://*.unsplash.com https://placehold.co https://picsum.photos;
    font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net;
    connect-src 'self' blob: data: https: wss: http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:*;
    frame-src 'self' http://localhost:* https://*.firebaseapp.com;
    frame-ancestors 'none';
    worker-src 'self' blob:;
    media-src 'self' blob: data: https:;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
  `.replace(/\s{2,}/g, ' ').trim();

  response.headers.set('Content-Security-Policy', cspHeader);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(self), camera=(self), payment=(), usb=()');
  response.headers.set('X-DNS-Prefetch-Control', 'off');

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
