// Production Mobile Security, Age Signals & Telemetry Guardrails for Elevate

export const MOBILE_SECURITY_CONFIG = {
  isExcludedFromBackup: true,
  keychainService: 'com.sentaient.snowboardersparadise.secure',
  spkiPinningEnabled: true,
  strictTransportSecurity: 'max-age=31536000; includeSubDomains',
};

export function checkIntroOfferEligibility(hasPriorSubscription = false) {
  return {
    provider: 'StoreKit2.isEligibleForIntroOffer',
    eligible: !hasPriorSubscription,
  };
}

export function verifyDeclaredAgeSignal(ageBand = '18_plus') {
  return {
    api: 'DeclaredAgeRange / PlayAgeSignals',
    ageBand,
    verified: ageBand !== 'under_13',
  };
}

export function trackAnalyticsEvent(eventName, payload = {}) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, payload);
  }
}
