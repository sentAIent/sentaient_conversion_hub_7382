/**
 * Local-First Offline DB & Sync Queue (IndexedDB + localStorage fallback)
 */
const DB_NAME = 'pyramid_local_store_v1';
const STORE_NAME = 'pending_mutations';

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const LocalSyncStore = {
  savePreference: (key, value) => {
    try {
      localStorage.setItem(`pyramid:${key}`, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  },

  loadPreference: (key, fallback = null) => {
    try {
      const raw = localStorage.getItem(`pyramid:${key}`);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  enqueueMutation: async (endpoint, payload) => {
    const item = { id: `mut_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, endpoint, payload, createdAt: Date.now() };
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(item);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const existing = LocalSyncStore.loadPreference('pending_queue', []);
      LocalSyncStore.savePreference('pending_queue', [...existing, item]);
    }
    return item;
  },

  flushPending: async () => {
    const flushed = [];
    try {
      const db = await openDB();
      const items = await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      for (const item of items) {
        const res = await fetch(item.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.payload)
        });
        if (res.ok) {
          flushed.push(item.id);
          const delTx = db.transaction(STORE_NAME, 'readwrite');
          delTx.objectStore(STORE_NAME).delete(item.id);
        }
      }
    } catch {
      // Offline; keep items queued
    }
    return flushed;
  }
};

export default LocalSyncStore;
