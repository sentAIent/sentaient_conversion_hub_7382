/**
 * Privacy-first Analytics & Conversion Attribution (GA4 / PostHog hooks).
 */
export function trackEvent(eventName, props = {}) {
  try {
    if (typeof window === 'undefined') return;
    const payload = { event: eventName, ...props, ts: Date.now() };
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, props);
    }
    if (window.posthog && typeof window.posthog.capture === 'function') {
      window.posthog.capture(eventName, props);
    }
    if (window.__CONTANGO_DEBUG_ANALYTICS__) {
      console.debug('[Analytics]', payload);
    }
  } catch {
    // Non-blocking telemetry
  }
}
