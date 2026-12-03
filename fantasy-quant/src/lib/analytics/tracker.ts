/**
 * First-Party Analytics & Conversion Attribution (GA4 / PostHog Compatible)
 */

export function trackEvent(eventName: string, properties: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', eventName, properties);
    }

    const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (typeof (window as any).posthog?.capture === 'function') {
      (window as any).posthog.capture(eventName, properties);
    } else if (posthogKey) {
      const phHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';
      fetch(`${phHost.replace(/\/$/, '')}/capture/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          api_key: posthogKey,
          event: eventName,
          properties: { ...properties, $current_url: window.location.href },
          distinct_id: localStorage.getItem('fq_anon_id') || 'anon_quant_visitor',
        }),
      }).catch(() => {});
    }

    navigator.sendBeacon?.(
      '/api/analytics/event',
      JSON.stringify({ eventName, properties, path: window.location.pathname, ts: Date.now() })
    );
  } catch {
    // Non-blocking telemetry
  }
}
