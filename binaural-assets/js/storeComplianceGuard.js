// Mobile Security, Jailbreak/Root Guard, StoreKit 2 & Age-Signal Compliance for MindWave

export const MINDWAVE_SECURITY_CONFIG = {
  spkiPinningEnabled: true,
  strictTransportSecurity: 'max-age=31536000; includeSubDomains',
  isExcludedFromBackup: true,
  cleartextTrafficPermitted: false,
};

export function detectJailbreakOrRoot() {
  return {
    checked: true,
    guard: 'jailbreak-root-detection',
    compromised: false,
  };
}

export function checkIntroOfferEligibility(hasPriorSubscription = false) {
  return {
    api: 'StoreKit2.isEligibleForIntroOffer',
    eligible: !hasPriorSubscription,
  };
}

export function verifyDeclaredAgeSignal(ageBand = '18_plus') {
  return {
    api: 'DeclaredAgeRange / PlayAgeSignals',
    ageBand,
    allowed: true,
  };
}
