export interface IntroOfferEligibility {
  eligible: boolean;
  reason: string;
}

export const SPKI_CERTIFICATE_PINS = [
  'sha256/YLh1dUR9y6Kja30RrAn7JKnbQG/uEtLMkBgFF2Fuihg=',
  'sha256/Vjs8r4z+80wjNcr1YKepWQboSIRi63WsWXhIMN+eWys=',
];

export const EU_AI_ACT_ART50_DISCLOSURE =
  'AI-generated creatives and copy variants created in Autopilot Studio include metadata provenance labeling in compliance with EU AI Act Article 50.';

export function isEligibleForIntroOffer(hasPriorSubscription: boolean): IntroOfferEligibility {
  return {
    eligible: !hasPriorSubscription,
    reason: hasPriorSubscription ? 'Prior subscription detected' : 'Eligible for StoreKit 2 intro offer',
  };
}

export function verifyDeclaredAgeRange(minimumAge = 13, declaredAge?: number): boolean {
  if (typeof declaredAge !== 'number') return false;
  return declaredAge >= minimumAge;
}

export function buildPlayAgeSignalsPayload(ageBand: 'under_13' | '13_15' | '16_17' | '18_plus') {
  return {
    provider: 'DeclaredAgeRange / PlayAgeSignals',
    ageBand,
    restrictedAds: ageBand === 'under_13' || ageBand === '13_15',
  };
}
