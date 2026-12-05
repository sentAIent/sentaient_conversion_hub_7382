/**
 * Analytics & Conversion Attribution Instrumentation (GA4 / PostHog / Local Attribution)
 */

export interface ConversionEventRecord {
  event: string;
  properties?: Record<string, unknown>;
  timestamp: string;
}

const ATTRIBUTION_KEY = 'maya_conversion_attribution_v1';

export function trackConversionEvent(
  event: string,
  properties?: Record<string, unknown>
): ConversionEventRecord {
  const record: ConversionEventRecord = {
    event,
    properties,
    timestamp: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    const w = window as unknown as {
      gtag?: (cmd: string, name: string, params?: Record<string, unknown>) => void;
      posthog?: { capture?: (name: string, params?: Record<string, unknown>) => void };
    };
    try {
      w.gtag?.('event', event, properties);
    } catch {}
    try {
      w.posthog?.capture?.(event, properties);
    } catch {}
    try {
      const raw = window.localStorage?.getItem(ATTRIBUTION_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const next = [record, ...(Array.isArray(list) ? list : [])].slice(0, 100);
      window.localStorage?.setItem(ATTRIBUTION_KEY, JSON.stringify(next));
    } catch {}
  }

  return record;
}
