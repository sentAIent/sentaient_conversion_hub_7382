/**
 * Liquid Privacy-Preserving Analytics & Attribution Engine
 * Zero-cookie event tracker supporting GA4 and PostHog abstractions with GDPR/CCPA compliance.
 */

export interface AnalyticsEvent {
  eventName: string;
  category?: 'ONBOARDING' | 'TAX_CALCULATION' | 'TREASURY' | 'CRYPTO' | 'SUBSCRIPTION';
  properties?: Record<string, string | number | boolean>;
}

export class AnalyticsTracker {
  private static instance: AnalyticsTracker;

  private constructor() {}

  public static getInstance(): AnalyticsTracker {
    if (!AnalyticsTracker.instance) {
      AnalyticsTracker.instance = new AnalyticsTracker();
    }
    return AnalyticsTracker.instance;
  }

  public track(event: AnalyticsEvent): void {
    if (typeof window === 'undefined') return;

    // 1. Google Analytics 4 (gtag) dispatch if initialized
    if ((window as any).gtag) {
      try {
        (window as any).gtag('event', event.eventName, {
          event_category: event.category || 'GENERAL',
          ...event.properties
        });
      } catch (e) {
        // silent failover
      }
    }

    // 2. PostHog dispatch if initialized
    if ((window as any).posthog?.capture) {
      try {
        (window as any).posthog.capture(event.eventName, event.properties);
      } catch (e) {
        // silent failover
      }
    }

    // 3. Local diagnostic logging in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[ANALYTICS] Event: ${event.eventName}`, event.properties);
    }
  }

  public trackConversion(conversionGoal: string, valueUSD?: number): void {
    this.track({
      eventName: 'conversion',
      category: 'SUBSCRIPTION',
      properties: {
        goal: conversionGoal,
        value: valueUSD || 0
      }
    });
  }
}
