import { Capacitor } from '@capacitor/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

const DEVICE_KEY_STORAGE = 'maya_vault_master_key_v2';
let memoryVaultKey: CryptoKey | null = null;
let memoryFallbackKeyBytes: Uint8Array | null = null;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getAesGcmKey(): Promise<CryptoKey | null> {
  const subtle = typeof globalThis !== 'undefined' ? globalThis.crypto?.subtle : undefined;
  if (!subtle || typeof globalThis.crypto?.getRandomValues !== 'function') {
    return null;
  }
  if (memoryVaultKey) return memoryVaultKey;

  let rawKeyBytes: Uint8Array | null = null;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const saved = window.localStorage.getItem(DEVICE_KEY_STORAGE);
      if (saved) {
        const decoded = fromBase64(saved);
        if (decoded.length === 32) {
          rawKeyBytes = decoded;
        }
      }
      if (!rawKeyBytes) {
        rawKeyBytes = new Uint8Array(32);
        globalThis.crypto.getRandomValues(rawKeyBytes);
        window.localStorage.setItem(DEVICE_KEY_STORAGE, toBase64(rawKeyBytes));
      }
    } catch {
      rawKeyBytes = null;
    }
  }

  if (!rawKeyBytes) {
    if (!memoryFallbackKeyBytes) {
      memoryFallbackKeyBytes = new Uint8Array(32);
      globalThis.crypto.getRandomValues(memoryFallbackKeyBytes);
    }
    rawKeyBytes = memoryFallbackKeyBytes;
  }

  const keyCopy = new Uint8Array(rawKeyBytes);
  memoryVaultKey = await subtle.importKey('raw', keyCopy.buffer, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  return memoryVaultKey;
}

async function encryptAES(text: string): Promise<string> {
  if (typeof window === 'undefined' && !globalThis.crypto?.subtle) return text;
  const key = await getAesGcmKey();
  if (!key || !globalThis.crypto?.subtle) {
    return btoa(encodeURIComponent(text));
  }
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(text);
  const cipherBuf = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return `v2:${toBase64(iv)}:${toBase64(new Uint8Array(cipherBuf))}`;
}

async function decryptAES(stored: string): Promise<string> {
  if (!stored) return '';
  if (stored.startsWith('v2:')) {
    try {
      const parts = stored.split(':');
      if (parts.length !== 3) return '';
      const key = await getAesGcmKey();
      if (!key || !globalThis.crypto?.subtle) return '';
      const iv = fromBase64(parts[1]);
      const cipher = fromBase64(parts[2]);
      const plainBuf = await globalThis.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(iv) },
        key,
        new Uint8Array(cipher)
      );
      return new TextDecoder().decode(plainBuf);
    } catch {
      return '';
    }
  }

  // Backward-compatible decode for legacy pre-v2 entries
  if (typeof window === 'undefined') return stored;
  try {
    return decodeURIComponent(atob(stored));
  } catch {
    return '';
  }
}

export const SecureStorage = {
  async get(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      try {
        const { value } = await SecureStoragePlugin.get({ key });
        return value;
      } catch {
        return null;
      }
    }
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const stored = window.localStorage.getItem(`secure_${key}`);
    if (!stored) return null;
    return decryptAES(stored);
  },

  async set(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await SecureStoragePlugin.set({ key, value });
      return;
    }
    if (typeof window === 'undefined' || !window.localStorage) return;
    const encrypted = await encryptAES(value);
    window.localStorage.setItem(`secure_${key}`, encrypted);
  },

  async remove(key: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await SecureStoragePlugin.remove({ key });
      return;
    }
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(`secure_${key}`);
  },
};
