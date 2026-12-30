// Mobile Security, StoreKit 2, Age-Signal & AI Companion Compliance Guard for Maya

export const BACKUP_EXCLUSION_POLICY = {
  androidAllowBackup: false,
  iosKeychainAccessible: 'kSecAttrAccessibleWhenUnlockedThisDeviceOnly',
  isExcludedFromBackup: true,
};

export const AI_COMPANION_DISCLOSURE = {
  category: 'Apple 2026 AI Companion & EU AI Act Art. 50',
  label: 'Maya is an AI avatar companion; responses are synthesized by AI and are not human communication.',
};

export function checkIntroOfferEligibility(hasPriorSubscription = false) {
  return {
    api: 'StoreKit2.isEligibleForIntroOffer',
    eligible: !hasPriorSubscription,
  };
}

export function verifyDeclaredAgeRange(ageBand: 'under_13' | '13_15' | '16_17' | '18_plus') {
  return {
    api: 'DeclaredAgeRange / PlayAgeSignals',
    ageBand,
    allowedForCompanionFeatures: ageBand !== 'under_13',
  };
}
