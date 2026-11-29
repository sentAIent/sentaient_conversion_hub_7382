/**
 * LightSpeed Sovereign Analytics & Conversion Attribution
 * Privacy-preserving, zero-cookie, zero-PII client telemetry.
 * Fully compliant with GDPR Article 5(1)(c) data minimization and Apple App Tracking Transparency (ATT).
 */

class SovereignAnalytics {
  constructor() {
    this.sessionId = this._getOrCreateSessionId();
    this.optedOut = typeof navigator !== 'undefined' && navigator.doNotTrack === '1';
    this.eventsQueue = [];
  }

  _getOrCreateSessionId() {
    try {
      let id = sessionStorage.getItem('LS_ANALYTICS_SESSION');
      if (!id) {
        id = 'sess_' + Math.random().toString(36).substring(2, 12);
        sessionStorage.setItem('LS_ANALYTICS_SESSION', id);
      }
      return id;
    } catch {
      return 'sess_ephemeral';
    }
  }

  /**
   * Track high-level product interaction without collecting personal identity.
   * @param {string} eventName - Descriptive event name (e.g. 'blast_radius_simulated')
   * @param {object} properties - Non-PII metadata
   */
  track(eventName, properties = {}) {
    if (this.optedOut) return;

    const payload = {
      event: eventName,
      timestamp: new Date().toISOString(),
      sessionId: this.sessionId,
      locale: localStorage.getItem('LIGHTSPEED_LOCALE') || 'en',
      platform: typeof navigator !== 'undefined' ? (navigator.userAgentData?.platform || 'web') : 'server',
      properties: {
        ...properties,
        metricWarningAcknowledged: true
      }
    };

    this.eventsQueue.push(payload);
    if (this.eventsQueue.length > 50) this.eventsQueue.shift();

    // Internal sovereign event emission
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('lightspeed:telemetry', { detail: payload }));
    }

    // In production, flush securely to internal sovereign proxy if configured
    if (import.meta?.env?.VITE_SOVEREIGN_TELEMETRY_URL) {
      this._flush(payload);
    }
  }

  async _flush(payload) {
    try {
      await fetch(import.meta.env.VITE_SOVEREIGN_TELEMETRY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      });
    } catch {
      // Non-blocking silent fallback
    }
  }

  trackConversion(funnelStep, meta = {}) {
    this.track('conversion_step', { step: funnelStep, ...meta });
  }
}

export const analytics = new SovereignAnalytics();
export default analytics;