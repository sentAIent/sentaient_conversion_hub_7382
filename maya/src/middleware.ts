import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Note: Ensure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set in your environment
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

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // --- 1. Rate Limiting for API routes ---
  if (request.nextUrl.pathname.startsWith('/api/') && process.env.UPSTASH_REDIS_REST_URL) {
    const ip = (request as any).ip ?? request.headers.get('x-forwarded-for') ?? 'unknown-ip';
    // Use Upstash Redis for global strict rate limiting
    try {
      const { success, pending, limit, reset, remaining } = await ratelimit.limit(ip);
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
    } catch (error) {
      console.error('Rate limiting error:', error);
      // Fallback: allow request if Redis fails, or block it depending on strictness
    }
  }

  // --- 2. Content Security Policy (CSP) ---
  // Allow essential domains: Firebase, Google APIs, local WebSockets, Google Analytics, HuggingFace, and PostHog
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://apis.google.com https://www.gstatic.com https://www.google-analytics.com https://www.googletagmanager.com https://app.posthog.com https://eu.posthog.com https://*.posthog.com https://cdn.jsdelivr.net;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' blob: data: https://firebasestorage.googleapis.com https://www.google-analytics.com https://*.unsplash.com https://placehold.co https://picsum.photos;
    font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net;
    connect-src 'self' blob: data: http://localhost:* ws://localhost:* ws://127.0.0.1:* wss://* https://*.googleapis.com https://*.firebaseio.com https://www.google-analytics.com https://app.posthog.com https://eu.posthog.com https://*.posthog.com https://huggingface.co https://*.huggingface.co https://*.hf.co https://cdn.jsdelivr.net;
    frame-src 'self' http://localhost:* https://*.firebaseapp.com;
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
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
