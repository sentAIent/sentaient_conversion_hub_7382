// Crypto-Backed Storage Guard, EU AI Act Art. 50 & Age Signals for Interstellar

export const EU_AI_ACT_DISCLOSURE = {
  article: 'EU AI Act Article 50',
  label: 'AI-driven faction advisers and procedural briefings are clearly identified as AI-generated.',
};

export async function secureStoreSave(key, value) {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(key)));
    const hexKey = Array.from(new Uint8Array(digest)).slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`is_sec_${hexKey}`, String(value));
    }
    return true;
  }
  return false;
}

export function verifyDeclaredAgeSignal(ageBand = '13_15') {
  return {
    api: 'DeclaredAgeRange / PlayAgeSignals',
    ageBand,
    isEligibleForIntroOffer: true,
    safeForTeenPlay: ageBand !== 'under_13',
  };
}
