import { auth } from '../config/firebase.js';

const PASSPORT_STORAGE_KEY = 'sentaient_passport_v1';

/**
 * Resolves the active user's verified Bearer JWT (Firebase ID token first,
 * or a real JWT stored on the Passport session).
 * Returns null if only a local unverified `sp_*` placeholder exists.
 */
export async function getActiveBearerToken() {
  try {
    if (auth?.currentUser && typeof auth.currentUser.getIdToken === 'function') {
      const token = await auth.currentUser.getIdToken();
      if (token && token.startsWith('eyJ')) return token;
    }
  } catch {
    // Non-blocking fallback
  }

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.token === 'string' && parsed.token.startsWith('eyJ')) {
          return parsed.token;
        }
      }
    }
  } catch {
    // ignore JSON errors
  }

  return null;
}

/**
 * Builds request headers including `Authorization: Bearer <token>` when available.
 */
export async function getAuthHeaders(extraHeaders = {}) {
  const token = await getActiveBearerToken();
  return {
    ...extraHeaders,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
