/**
 * First-Party Analytics & Conversion Attribution (GA4 / PostHog Compatible)
 */

export function trackEvent(eventName: string, properties: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', eventName, properties);
    }
    if (typeof (window as any).posthog?.capture === 'function') {
      (window as any).posthog.capture(eventName, properties);
    }
    navigator.sendBeacon?.(
      '/api/analytics/event',
      JSON.stringify({ eventName, properties, path: window.location.pathname, ts: Date.now() })
    );
  } catch {
    // Non-blocking telemetry
  }
}
