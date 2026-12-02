// LightSpeed Sentinel Store Security, Age Signals & Telemetry Guardrails

export const LIGHTSPEED_SECURITY_POLICY = {
  spkiPinning: true,
  cleartextTrafficPermitted: false,
  strictTransportSecurity: 'max-age=31536000; includeSubDomains',
  signInWithAppleParity: true,
};

export function checkStoreComplianceSignals(ageBand = '18_plus') {
  return {
    ageSignal: 'DeclaredAgeRange / PlayAgeSignals',
    ageBand,
    isEligibleForIntroOffer: true,
  };
}

export function recordSecurityAnalytics(eventName, details = {}) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, details);
  }
}
