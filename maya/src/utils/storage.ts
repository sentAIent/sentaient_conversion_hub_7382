import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

export const secureStorage = {
  get: async (key: string): Promise<string | null> => {
    try {
      const result = await SecureStoragePlugin.get({ key });
      return result.value;
    } catch (e) {
      // Fallback for web testing
      if (typeof window !== 'undefined') {
        const val = localStorage.getItem(`secure_${key}`);
        return val ? atob(val) : null;
      }
      return null;
    }
  },
  set: async (key: string, value: string): Promise<void> => {
    try {
      await SecureStoragePlugin.set({ key, value });
    } catch (e) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(`secure_${key}`, btoa(value));
      }
    }
  },
  remove: async (key: string): Promise<void> => {
    try {
      await SecureStoragePlugin.remove({ key });
    } catch (e) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(`secure_${key}`);
      }
    }
  }
};
