// Native Browser IndexedDB Local Database
// Zero external dependencies - 100% offline capable

const DB_NAME = 'sentaientdb';
const DB_VERSION = 1;
const inMemoryStore = new Map();

const openDB = () => {
    return new Promise((resolve, reject) => {
        if (typeof window === 'undefined' || !window.indexedDB) {
            resolve(null);
            return;
        }

        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('chats')) {
                db.createObjectStore('chats', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('documents')) {
                db.createObjectStore('documents', { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => {
            resolve(event.target.result);
        };

        request.onerror = (event) => {
            console.error('[LocalDB] IndexedDB open error:', event.target.error);
            resolve(null);
        };
    });
};

let dbPromise = null;

export const getDB = () => {
    if (!dbPromise) {
        dbPromise = openDB();
    }
    return dbPromise;
};

export const storeDocument = async (id, metadata, embedding) => {
    const doc = { id, metadata, embedding, timestamp: Date.now() };
    const db = await getDB();
    if (!db) {
        inMemoryStore.set(id, doc);
        return;
    }
    return new Promise((resolve) => {
        try {
            const tx = db.transaction('documents', 'readwrite');
            const store = tx.objectStore('documents');
            store.put(doc);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => {
                inMemoryStore.set(id, doc);
                resolve(false);
            };
        } catch (_) {
            inMemoryStore.set(id, doc);
            resolve(false);
        }
    });
};

export const getAllDocuments = async () => {
    const db = await getDB();
    if (!db) {
        return Array.from(inMemoryStore.values());
    }
    return new Promise((resolve) => {
        try {
            const tx = db.transaction('documents', 'readonly');
            const store = tx.objectStore('documents');
            const request = store.getAll();
            request.onsuccess = () => {
                const results = request.result || [];
                // Merge any in-memory items
                const combined = [...results, ...inMemoryStore.values()];
                resolve(combined);
            };
            request.onerror = () => {
                resolve(Array.from(inMemoryStore.values()));
            };
        } catch (_) {
            resolve(Array.from(inMemoryStore.values()));
        }
    });
};

export default {
    getDB,
    storeDocument,
    getAllDocuments
};

