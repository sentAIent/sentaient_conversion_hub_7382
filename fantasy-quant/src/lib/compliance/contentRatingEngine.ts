export type ContentRatingTier = 'ALL_AGES' | 'TEEN_13' | 'ADULT_18_LOCKER_ROOM';
export type ParentalCapTier = 'ALL_AGES' | 'TEEN_13';

export interface ParentalControlsState {
  ratingTier: ContentRatingTier;
  lockerRoomModeEnabled: boolean;
  ageVerifiedAdult: boolean;
  ageVerifiedAtIso: string | null;
  parentalLockEnabled: boolean;
  maxAllowedTier: ContentRatingTier;
  parentalPinHash: string | null;
  parentalPinSalt: string | null;
  updatedAtIso: string;
}

export interface ParentalActionResult {
  ok: boolean;
  state: ParentalControlsState;
  error?: string;
  code?:
    | 'PARENTAL_LOCK_ACTIVE'
    | 'AGE_VERIFICATION_REQUIRED'
    | 'UNDERAGE_BLOCKED'
    | 'INVALID_DOB'
    | 'ATTESTATION_REQUIRED'
    | 'INVALID_PIN'
    | 'TIER_BLOCKED_BY_LOCK';
}

export const PARENTAL_CONTROLS_STORAGE_KEY = 'fq_parental_controls_v1';
export const PARENTAL_CONTROLS_EVENT = 'fq:parental-controls-changed';

export const TIER_RANK: Record<ContentRatingTier, number> = {
  ALL_AGES: 0,
  TEEN_13: 1,
  ADULT_18_LOCKER_ROOM: 2,
};

export const CONTENT_RATING_META: Record<
  ContentRatingTier,
  {
    id: ContentRatingTier;
    label: string;
    shortLabel: string;
    ageBadge: string;
    description: string;
    accentClass: string;
  }
> = {
  ALL_AGES: {
    id: 'ALL_AGES',
    label: 'All Ages (Family Safe)',
    shortLabel: 'Family Safe',
    ageBadge: 'G / E',
    description:
      'Clean sports analysis only. Zero profanity, zero locker-room slang, and automatic skipping of 18+ video segments.',
    accentClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
  },
  TEEN_13: {
    id: 'TEEN_13',
    label: 'Teen 13+ (Broadcast Standard)',
    shortLabel: 'Teen 13+',
    ageBadge: 'PG-13',
    description:
      'Standard TV sports-desk banter and edgy trash talk, with 18+ locker-room profanity filtered and auto-skipped.',
    accentClass: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200',
  },
  ADULT_18_LOCKER_ROOM: {
    id: 'ADULT_18_LOCKER_ROOM',
    label: '18+ Locker Room Mode',
    shortLabel: '18+ Locker Room',
    ageBadge: 'TV-MA',
    description:
      'Adults 18+ only. Unlocks unfiltered locker-room humor and slang (e.g., "slanging pissmissiles") across broadcasts and video.',
    accentClass: 'border-orange-500/50 bg-orange-500/20 text-orange-200',
  },
};

export const DEFAULT_PARENTAL_CONTROLS_STATE: ParentalControlsState = {
  ratingTier: 'ALL_AGES',
  lockerRoomModeEnabled: false,
  ageVerifiedAdult: false,
  ageVerifiedAtIso: null,
  parentalLockEnabled: false,
  maxAllowedTier: 'ADULT_18_LOCKER_ROOM',
  parentalPinHash: null,
  parentalPinSalt: null,
  updatedAtIso: '2026-12-31T00:00:00.000Z',
};

export function validatePinFormat(pin: string): boolean {
  return /^\d{4,8}$/.test(String(pin || '').trim());
}

export function generatePinSalt(): string {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashParentalPin(pin: string, salt: string): Promise<string> {
  const normalized = `${salt}:${String(pin || '').trim()}`;
  const data = new TextEncoder().encode(normalized);
  if (!globalThis.crypto?.subtle?.digest) {
    throw new Error('Web Crypto SHA-256 is unavailable in this environment.');
  }
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function computeAgeYears(
  dobIso: string,
  referenceDate: Date = new Date()
): number | null {
  const match = String(dobIso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();
  if (
    year > refYear ||
    (year === refYear && month > refMonth) ||
    (year === refYear && month === refMonth && day > refDay)
  ) {
    return null;
  }

  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }
  return age;
}

export function isLockerRoomAllowed(state: ParentalControlsState): boolean {
  return Boolean(
    state.lockerRoomModeEnabled &&
      state.ageVerifiedAdult &&
      !state.parentalLockEnabled &&
      state.ratingTier === 'ADULT_18_LOCKER_ROOM'
  );
}

export function enforceParentalInvariants(
  input: ParentalControlsState
): ParentalControlsState {
  const validTier: ContentRatingTier =
    input.ratingTier === 'ALL_AGES' ||
    input.ratingTier === 'TEEN_13' ||
    input.ratingTier === 'ADULT_18_LOCKER_ROOM'
      ? input.ratingTier
      : 'ALL_AGES';

  const validCap: ContentRatingTier =
    input.parentalLockEnabled &&
    (input.maxAllowedTier === 'ALL_AGES' || input.maxAllowedTier === 'TEEN_13')
      ? input.maxAllowedTier
      : input.parentalLockEnabled
      ? 'ALL_AGES'
      : 'ADULT_18_LOCKER_ROOM';

  let ratingTier: ContentRatingTier = validTier;
  if (input.parentalLockEnabled && TIER_RANK[ratingTier] > TIER_RANK[validCap]) {
    ratingTier = validCap;
  }
  if (ratingTier === 'ADULT_18_LOCKER_ROOM' && (!input.ageVerifiedAdult || input.parentalLockEnabled)) {
    ratingTier = 'ALL_AGES';
  }

  const lockerRoomModeEnabled = Boolean(
    ratingTier === 'ADULT_18_LOCKER_ROOM' &&
      input.ageVerifiedAdult &&
      !input.parentalLockEnabled &&
      input.lockerRoomModeEnabled
  );

  if (ratingTier === 'ADULT_18_LOCKER_ROOM' && !lockerRoomModeEnabled) {
    ratingTier = 'TEEN_13';
  }

  return {
    ...input,
    ratingTier,
    maxAllowedTier: validCap,
    lockerRoomModeEnabled,
    ageVerifiedAtIso: input.ageVerifiedAdult ? input.ageVerifiedAtIso : null,
    parentalPinHash: input.parentalLockEnabled ? input.parentalPinHash : null,
    parentalPinSalt: input.parentalLockEnabled ? input.parentalPinSalt : null,
  };
}

export function parseStoredParentalControls(raw: string | null): ParentalControlsState {
  if (!raw) return { ...DEFAULT_PARENTAL_CONTROLS_STATE };
  try {
    const parsed = JSON.parse(raw) as Partial<ParentalControlsState>;
    return enforceParentalInvariants({
      ...DEFAULT_PARENTAL_CONTROLS_STATE,
      ...parsed,
      ageVerifiedAdult: parsed.ageVerifiedAdult === true,
      lockerRoomModeEnabled: parsed.lockerRoomModeEnabled === true,
      parentalLockEnabled:
        parsed.parentalLockEnabled === true &&
        typeof parsed.parentalPinHash === 'string' &&
        typeof parsed.parentalPinSalt === 'string',
      parentalPinHash: typeof parsed.parentalPinHash === 'string' ? parsed.parentalPinHash : null,
      parentalPinSalt: typeof parsed.parentalPinSalt === 'string' ? parsed.parentalPinSalt : null,
      ageVerifiedAtIso:
        typeof parsed.ageVerifiedAtIso === 'string' ? parsed.ageVerifiedAtIso : null,
      updatedAtIso:
        typeof parsed.updatedAtIso === 'string'
          ? parsed.updatedAtIso
          : DEFAULT_PARENTAL_CONTROLS_STATE.updatedAtIso,
    });
  } catch {
    return { ...DEFAULT_PARENTAL_CONTROLS_STATE };
  }
}

export function verifyAdultBirthDate(
  state: ParentalControlsState,
  dobIso: string,
  attestedAdult: boolean,
  referenceDate: Date = new Date()
): ParentalActionResult {
  if (state.parentalLockEnabled) {
    return {
      ok: false,
      state,
      code: 'PARENTAL_LOCK_ACTIVE',
      error: 'Parental PIN Lock is active. Unlock Parental Controls with the guardian PIN first.',
    };
  }
  if (!attestedAdult) {
    return {
      ok: false,
      state,
      code: 'ATTESTATION_REQUIRED',
      error: 'You must confirm that you are 18 years of age or older to unlock Locker Room Mode.',
    };
  }
  const age = computeAgeYears(dobIso, referenceDate);
  if (age === null) {
    return {
      ok: false,
      state,
      code: 'INVALID_DOB',
      error: 'Please enter a valid date of birth (YYYY-MM-DD).',
    };
  }
  if (age < 18) {
    return {
      ok: false,
      state: enforceParentalInvariants({
        ...state,
        ageVerifiedAdult: false,
        lockerRoomModeEnabled: false,
        ratingTier: state.ratingTier === 'ADULT_18_LOCKER_ROOM' ? 'ALL_AGES' : state.ratingTier,
        updatedAtIso: referenceDate.toISOString(),
      }),
      code: 'UNDERAGE_BLOCKED',
      error: 'Locker Room Mode is strictly restricted to adults 18+. Account kept in age-appropriate mode.',
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      ageVerifiedAdult: true,
      ageVerifiedAtIso: referenceDate.toISOString(),
      updatedAtIso: referenceDate.toISOString(),
    },
  };
}

export function setLockerRoomMode(
  state: ParentalControlsState,
  enabled: boolean,
  nowIso: string = new Date().toISOString()
): ParentalActionResult {
  if (!enabled) {
    return {
      ok: true,
      state: enforceParentalInvariants({
        ...state,
        lockerRoomModeEnabled: false,
        ratingTier: state.ratingTier === 'ADULT_18_LOCKER_ROOM' ? 'TEEN_13' : state.ratingTier,
        updatedAtIso: nowIso,
      }),
    };
  }
  if (state.parentalLockEnabled) {
    return {
      ok: false,
      state,
      code: 'PARENTAL_LOCK_ACTIVE',
      error: 'Parental PIN Lock is active. Enter the guardian PIN to change content restrictions.',
    };
  }
  if (!state.ageVerifiedAdult) {
    return {
      ok: false,
      state,
      code: 'AGE_VERIFICATION_REQUIRED',
      error: 'Adult age verification (18+) is required before enabling Locker Room Mode.',
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      ratingTier: 'ADULT_18_LOCKER_ROOM',
      lockerRoomModeEnabled: true,
      updatedAtIso: nowIso,
    },
  };
}

export function setContentRatingTier(
  state: ParentalControlsState,
  tier: ContentRatingTier,
  nowIso: string = new Date().toISOString()
): ParentalActionResult {
  if (state.parentalLockEnabled && TIER_RANK[tier] > TIER_RANK[state.maxAllowedTier]) {
    return {
      ok: false,
      state,
      code: 'TIER_BLOCKED_BY_LOCK',
      error: `Parental PIN Lock caps content at ${CONTENT_RATING_META[state.maxAllowedTier].label}.`,
    };
  }
  if (tier === 'ADULT_18_LOCKER_ROOM') {
    return setLockerRoomMode(state, true, nowIso);
  }
  return {
    ok: true,
    state: enforceParentalInvariants({
      ...state,
      ratingTier: tier,
      lockerRoomModeEnabled: false,
      updatedAtIso: nowIso,
    }),
  };
}

export function enableParentalLock(
  state: ParentalControlsState,
  pinHash: string,
  pinSalt: string,
  maxAllowedTier: ParentalCapTier,
  nowIso: string = new Date().toISOString()
): ParentalControlsState {
  const clampedTier =
    TIER_RANK[state.ratingTier] > TIER_RANK[maxAllowedTier]
      ? maxAllowedTier
      : state.ratingTier;
  return {
    ...state,
    parentalLockEnabled: true,
    maxAllowedTier,
    ratingTier: clampedTier,
    lockerRoomModeEnabled: false,
    parentalPinHash: pinHash,
    parentalPinSalt: pinSalt,
    updatedAtIso: nowIso,
  };
}

export function unlockParentalLock(
  state: ParentalControlsState,
  candidatePinHash: string,
  nowIso: string = new Date().toISOString()
): ParentalActionResult {
  if (!state.parentalLockEnabled || !state.parentalPinHash) {
    return { ok: true, state };
  }
  if (candidatePinHash !== state.parentalPinHash) {
    return {
      ok: false,
      state,
      code: 'INVALID_PIN',
      error: 'Incorrect Parental Control PIN. Restrictions remain locked.',
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      parentalLockEnabled: false,
      maxAllowedTier: 'ADULT_18_LOCKER_ROOM',
      lockerRoomModeEnabled: false,
      parentalPinHash: null,
      parentalPinSalt: null,
      updatedAtIso: nowIso,
    },
  };
}

export function sanitizeBroadcastCopy(text: string, allowLockerRoom: boolean): string {
  const input = String(text ?? '');
  if (allowLockerRoom) return input;
  return input
    .replace(/\bSLANGING\s+PISSMISSILES?\b/g, 'LAUNCHING ABSOLUTE LASER BEAMS')
    .replace(/\bSLANGING\s+PISS\s+MISSILES?\b/g, 'LAUNCHING ABSOLUTE LASER BEAMS')
    .replace(/\bslanging\s+piss\s*missiles?\b/gi, 'launching absolute laser beams')
    .replace(/\bPISSMISSILES\b/g, 'LASER BEAMS')
    .replace(/\bPISS\s+MISSILES\b/g, 'LASER BEAMS')
    .replace(/\bpiss\s*missiles\b/gi, 'laser beams')
    .replace(/\bpiss\s*missile\b/gi, 'laser beam')
    .replace(/\bUNHINGED FOOTBALL SLANG\b/g, 'BOLD FOOTBALL TAKES')
    .replace(/\bunhinged football slang\b/gi, 'bold football takes');
}
