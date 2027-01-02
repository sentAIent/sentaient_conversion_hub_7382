'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_PARENTAL_CONTROLS_STATE,
  enableParentalLock,
  generatePinSalt,
  hashParentalPin,
  isLockerRoomAllowed,
  PARENTAL_CONTROLS_EVENT,
  PARENTAL_CONTROLS_STORAGE_KEY,
  parseStoredParentalControls,
  setContentRatingTier,
  setLockerRoomMode,
  unlockParentalLock,
  validatePinFormat,
  verifyAdultBirthDate,
  type ContentRatingTier,
  type ParentalActionResult,
  type ParentalCapTier,
  type ParentalControlsState,
} from '@/lib/compliance/contentRatingEngine';

function persistState(next: ParentalControlsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PARENTAL_CONTROLS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PARENTAL_CONTROLS_EVENT, { detail: next }));
  } catch {
    // Non-blocking in restricted storage contexts
  }
}

export function useParentalControls() {
  const [state, setState] = useState<ParentalControlsState>(DEFAULT_PARENTAL_CONTROLS_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const raw = window.localStorage.getItem(PARENTAL_CONTROLS_STORAGE_KEY);
        setState(parseStoredParentalControls(raw));
      } catch {
        setState(DEFAULT_PARENTAL_CONTROLS_STATE);
      } finally {
        setHydrated(true);
      }
    };

    syncFromStorage();

    const onCustom = (ev: Event) => {
      const detail = (ev as CustomEvent<ParentalControlsState>).detail;
      if (detail) {
        setState(detail);
      } else {
        syncFromStorage();
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === PARENTAL_CONTROLS_STORAGE_KEY) {
        syncFromStorage();
      }
    };

    window.addEventListener(PARENTAL_CONTROLS_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PARENTAL_CONTROLS_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const commit = useCallback((next: ParentalControlsState) => {
    setState(next);
    persistState(next);
  }, []);

  const verifyAdultDob = useCallback(
    (dobIso: string, attestedAdult: boolean): ParentalActionResult => {
      const result = verifyAdultBirthDate(state, dobIso, attestedAdult);
      commit(result.state);
      return result;
    },
    [commit, state]
  );

  const toggleLockerRoomMode = useCallback(
    (enabled: boolean): ParentalActionResult => {
      const result = setLockerRoomMode(state, enabled);
      if (result.ok) commit(result.state);
      return result;
    },
    [commit, state]
  );

  const setRatingTier = useCallback(
    (tier: ContentRatingTier): ParentalActionResult => {
      const result = setContentRatingTier(state, tier);
      if (result.ok) commit(result.state);
      return result;
    },
    [commit, state]
  );

  const lockWithPin = useCallback(
    async (
      pin: string,
      maxAllowedTier: ParentalCapTier
    ): Promise<ParentalActionResult> => {
      if (!validatePinFormat(pin)) {
        return {
          ok: false,
          state,
          code: 'INVALID_PIN',
          error: 'PIN must be 4 to 8 numeric digits.',
        };
      }
      const salt = generatePinSalt();
      const pinHash = await hashParentalPin(pin, salt);
      const next = enableParentalLock(state, pinHash, salt, maxAllowedTier);
      commit(next);
      return { ok: true, state: next };
    },
    [commit, state]
  );

  const unlockWithPin = useCallback(
    async (pin: string): Promise<ParentalActionResult> => {
      if (!state.parentalLockEnabled || !state.parentalPinSalt) {
        return { ok: true, state };
      }
      if (!validatePinFormat(pin)) {
        return {
          ok: false,
          state,
          code: 'INVALID_PIN',
          error: 'Enter the 4–8 digit guardian PIN.',
        };
      }
      const candidateHash = await hashParentalPin(pin, state.parentalPinSalt);
      const result = unlockParentalLock(state, candidateHash);
      if (result.ok) commit(result.state);
      return result;
    },
    [commit, state]
  );

  const resetToFamilySafe = useCallback(() => {
    if (state.parentalLockEnabled) return;
    commit({
      ...DEFAULT_PARENTAL_CONTROLS_STATE,
      updatedAtIso: new Date().toISOString(),
    });
  }, [commit, state.parentalLockEnabled]);

  return {
    state,
    hydrated,
    lockerRoomActive: isLockerRoomAllowed(state),
    verifyAdultDob,
    toggleLockerRoomMode,
    setRatingTier,
    lockWithPin,
    unlockWithPin,
    resetToFamilySafe,
  };
}
