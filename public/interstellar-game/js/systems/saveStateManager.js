/**
 * Multi-Slot IndexedDB / Cloud Galaxy Save-State Serialization & GDPR Export (vs. Steam Cloud / Paradox)
 */
(function (global) {
  const DB_NAME = 'interstellar_saves_v1';
  const STORE_NAME = 'slots';
  const SAVE_SCHEMA_VERSION = 2;

  function openSaveDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveSlot(slotId, payload) {
    const record = {
      slotId: String(slotId || 'slot-1'),
      schemaVersion: SAVE_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      payload,
    };
    try {
      const db = await openSaveDB();
      if (db) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(record);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      }
    } catch {
      // Fallback to localStorage below
    }
    try {
      localStorage.setItem(`interstellar_save_${record.slotId}`, JSON.stringify(record));
    } catch {
      // Ignore quota errors
    }
    return record;
  }

  async function loadSlot(slotId) {
    const id = String(slotId || 'slot-1');
    try {
      const db = await openSaveDB();
      if (db) {
        const res = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
        if (res) return res;
      }
    } catch {
      // Fallback
    }
    try {
      const raw = localStorage.getItem(`interstellar_save_${id}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function listSlots() {
    try {
      const db = await openSaveDB();
      if (db) {
        const all = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
        if (all.length > 0) return all;
      }
    } catch {
      // Fallback
    }
    const slots = [];
    for (let i = 1; i <= 3; i++) {
      const s = await loadSlot(`slot-${i}`);
      if (s) slots.push(s);
    }
    return slots;
  }

  async function exportAllUserData() {
    const slots = await listSlots();
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        schemaVersion: SAVE_SCHEMA_VERSION,
        aiConsentGranted: localStorage.getItem('interstellar_ai_consent') === 'granted',
        saveSlots: slots,
      },
      null,
      2
    );
  }

  global.InterstellarSaveState = {
    SAVE_SCHEMA_VERSION,
    saveSlot,
    loadSlot,
    listSlots,
    exportAllUserData,
  };
})(window);
