/**
 * Stadium-Proof Local-First Offline DB & Sync Service (IndexedDB + localStorage)
 *
 * Persists 90-minute kickoff inactives, player projections, and user rosters locally
 * via IndexedDB (with localStorage fallback) so the app works with zero cell reception.
 */

export interface CachedDataRecord<T> {
  key: string;
  data: T;
  timestamp: number;
  ttlMs: number;
}

const IDB_NAME = 'fantasyquant_offline_db';
const IDB_STORE = 'kv_store';

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export class OfflineStorageService {
  private static instance: OfflineStorageService;

  private constructor() {}

  public static getInstance(): OfflineStorageService {
    if (!OfflineStorageService.instance) {
      OfflineStorageService.instance = new OfflineStorageService();
    }
    return OfflineStorageService.instance;
  }

  public set<T>(key: string, data: T, ttlMs: number = 3600000): void {
    if (typeof window === 'undefined') return;
    const record: CachedDataRecord<T> = {
      key,
      data,
      timestamp: Date.now(),
      ttlMs,
    };
    try {
      localStorage.setItem(`fq_cache_${key}`, JSON.stringify(record));
    } catch {
      // Storage full or private browsing quota
    }
    openOfflineDb().then((db) => {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
      } catch {
        // Ignore IDB write error
      }
    });
  }

  public get<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(`fq_cache_${key}`);
      if (!raw) return null;
      const record: CachedDataRecord<T> = JSON.parse(raw);
      if (Date.now() - record.timestamp > record.ttlMs) {
        localStorage.removeItem(`fq_cache_${key}`);
        return null;
      }
      return record.data;
    } catch {
      return null;
    }
  }

  public async getAsync<T>(key: string): Promise<T | null> {
    const syncHit = this.get<T>(key);
    if (syncHit !== null) return syncHit;

    const db = await openOfflineDb();
    if (!db) return null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => {
          const rec = req.result as CachedDataRecord<T> | undefined;
          if (!rec || Date.now() - rec.timestamp > rec.ttlMs) {
            resolve(null);
          } else {
            resolve(rec.data);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  public clearExpired(): void {
    if (typeof window === 'undefined') return;
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('fq_cache_')) {
          const raw = localStorage.getItem(k);
          if (raw) {
            const record = JSON.parse(raw);
            if (Date.now() - record.timestamp > record.ttlMs) {
              localStorage.removeItem(k);
            }
          }
        }
      });
    } catch {
      // Ignore
    }
  }
}

export const offlineStorage = OfflineStorageService.getInstance();
