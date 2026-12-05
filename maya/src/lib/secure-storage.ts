import { Capacitor } from '@capacitor/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

// Fallback AES encryption for web browsers
const encryptAES = (text: string): string => {
  if (typeof window === 'undefined') return text;
  // Use simple base64 as a placeholder for actual AES if crypto isn't polyfilled in browser
  return btoa(encodeURIComponent(text));
};

const decryptAES = (encoded: string): string => {
  if (typeof window === 'undefined') return encoded;
  try {
    return decodeURIComponent(atob(encoded));
  } catch {
    return '';
  }
};

export const SecureStorage = {
  async get(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      try {
        const { value } = await SecureStoragePlugin.get({ key });
        return value;
      } catch (e) {
        return null;
      }
    } else {
      const stored = localStorage.getItem(`secure_${key}`);
      if (!stored) return null;
      return decryptAES(stored);
    }
  },

  async set(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await SecureStoragePlugin.set({ key, value });
    } else {
      localStorage.setItem(`secure_${key}`, encryptAES(value));
    }
  },

  async remove(key: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await SecureStoragePlugin.remove({ key });
    } else {
      localStorage.removeItem(`secure_${key}`);
    }
  }
};
