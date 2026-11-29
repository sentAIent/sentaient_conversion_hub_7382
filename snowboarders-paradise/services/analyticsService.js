// Privacy-Preserving Cookieless Analytics & Conversion Attribution
// Compliant with GDPR, CCPA, and Apple App Store Tracking Transparency

class AlpineAnalyticsService {
  constructor() {
    this.sessionEvents = [];
    this.sessionId = 'ses_' + Math.random().toString(36).substring(2, 9);
  }

  track(eventName, properties = {}) {
    const event = {
      event: eventName,
      sessionId: this.sessionId,
      timestamp: new Date().toISOString(),
      properties
    };
    this.sessionEvents.push(event);
    console.log(`📊 Analytics [${eventName}]:`, properties);

    // Keep memory footprint bounded to last 200 events
    if (this.sessionEvents.length > 200) {
      this.sessionEvents.shift();
    }
  }

  trackTrickLanded(trickName, points, multiplier) {
    this.track('TRICK_LANDED', { trickName, points, multiplier });
  }

  trackRunCompleted(zoneId, durationSec, vertFt) {
    this.track('RUN_COMPLETED', { zoneId, durationSec, vertFt });
  }

  trackPurchaseInitiated(sku) {
    this.track('PURCHASE_INITIATED', { sku });
  }
}

export const analytics = new AlpineAnalyticsService();
export const analyticsService = analytics;
