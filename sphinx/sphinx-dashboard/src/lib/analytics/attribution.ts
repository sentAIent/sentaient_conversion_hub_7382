/**
 * attribution.ts
 * Privacy-preserving UTM, GA4, PostHog, and campaign attribution tracking.
 * Captures referral parameters and high-level conversion telemetry without PII.
 */

export interface AttributionRecord {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
  timestamp: string;
}

export function captureAttribution(): AttributionRecord | null {
  if (typeof window === 'undefined') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const source = params.get('utm_source');
    const medium = params.get('utm_medium');
    const campaign = params.get('utm_campaign');

    if (source || medium || campaign) {
      const record: AttributionRecord = {
        utmSource: source || undefined,
        utmMedium: medium || undefined,
        utmCampaign: campaign || undefined,
        referrer: document.referrer || undefined,
        timestamp: new Date().toISOString()
      };
      sessionStorage.setItem('sphinx_attribution', JSON.stringify(record));
      return record;
    }
  } catch (e) {
    // Graceful fallback
  }

  return null;
}

/**
 * GA4 & PostHog Telemetry Bridge (Privacy-First)
 */
export function trackAnalyticsEvent(eventName: string, properties: Record<string, any> = {}): void {
  if (typeof window === 'undefined') return;

  // Window GA4 Gtag dispatch
  if (typeof (window as any).gtag === 'function') {
    (window as any).gtag('event', eventName, properties);
  }

  // Window PostHog dispatch
  if (typeof (window as any).posthog?.capture === 'function') {
    (window as any).posthog.capture(eventName, properties);
  }
}
