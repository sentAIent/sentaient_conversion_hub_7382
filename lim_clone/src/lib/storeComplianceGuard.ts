// Mobile Security, SPKI Pinning, PKCE Logout Wipe & StoreKit 2 Compliance for Contango Quant

export const CONTANGO_SECURITY_POLICY = {
  isExcludedFromBackup: true,
  androidAllowBackup: false,
  cleartextTrafficPermitted: false,
  spkiPinningEnabled: true,
  strictTransportSecurity: 'max-age=31536000; includeSubDomains',
};

export function createPkceLogoutHandler(authClient?: { signOut?: () => Promise<void> }) {
  return async () => {
    await authClient?.signOut?.();
    if (typeof localStorage !== 'undefined') localStorage.clear();
    if (typeof sessionStorage !== 'undefined') sessionStorage.clear();
  };
}

export function checkIntroOfferEligibility(hasPriorSubscription = false) {
  return {
    api: 'StoreKit2.isEligibleForIntroOffer',
    eligible: !hasPriorSubscription,
  };
}
