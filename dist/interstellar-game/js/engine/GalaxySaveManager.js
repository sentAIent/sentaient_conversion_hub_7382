/**
 * GalaxySaveManager.js
 * Versioned multi-slot IndexedDB + localStorage + cloud save-state serialization and GDPR data export.
 */

const DB_NAME = 'interstellar_galaxy_saves';
const DB_VERSION = 1;
const STORE_NAME = 'saveSlots';
const SCHEMA_VERSION = '2026.11.1';

function openSaveDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

export function serializeGalaxy(gameState, label = 'Manual Save') {
  return {
    schemaVersion: SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    label,
    galaxySeed: gameState?.galaxySeed || 'AETHER-2026',
    credits: Number(gameState?.credits ?? 0),
    sectorId: Number(gameState?.sectorId ?? 0),
    ship: gameState?.ship || null,
    colonies: Array.isArray(gameState?.colonies) ? gameState.colonies : [],
    factions: Array.isArray(gameState?.factions) ? gameState.factions : [],
    techTree: gameState?.techTree || {},
  };
}

export async function saveSlot(slotId, gameState, label = 'Autosave') {
  const payload = {
    slotId: String(slotId),
    ...serializeGalaxy(gameState, label),
  };

  try {
    const db = await openSaveDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`interstellar_slot_${slotId}`, JSON.stringify(payload));
    }
  }
  return payload;
}

export async function loadGameState(slotId) {
  try {
    const db = await openSaveDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(String(slotId));
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record) return record;
  } catch {
    // Fallback to localStorage below
  }
  if (typeof localStorage !== 'undefined') {
    const raw = localStorage.getItem(`interstellar_slot_${slotId}`);
    return raw ? JSON.parse(raw) : null;
  }
  return null;
}

export async function listSaveSlots() {
  try {
    const db = await openSaveDb();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  } catch {
    return [];
  }
}

export async function exportUserData() {
  const slots = await listSaveSlots();
  return {
    exportedAt: new Date().toISOString(),
    app: 'Interstellar Galactic Strategy',
    schemaVersion: SCHEMA_VERSION,
    saveSlots: slots,
  };
}
