/**
 * Browser IndexedDB Manager for Custom VRM Avatars
 * Stores large binary .vrm files locally so custom avatars persist across reloads
 * without requiring files in the public directory.
 */

const DB_NAME = 'AvatarStudioDB';
const STORE_NAME = 'custom_vrms';
const META_STORE = 'vrm_metadata';
const ACTIVE_KEY = 'active_vrm_id';

export type VrmMetadata = {
  id: string;
  name: string;
  dateAdded: number;
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Saves a File or Blob into IndexedDB along with metadata.
 */
export async function saveCustomVrmToDB(file: File, name: string, userTier: 'free' | 'pro' | 'ultra' = 'free'): Promise<VrmMetadata> {
  const currentSaved = await getAllSavedVrms();
  const limit = (userTier === 'pro' || userTier === 'ultra') ? 20 : 1;
  
  if (currentSaved.length >= limit) {
    throw new Error(`Storage limit reached. ${userTier === 'free' ? 'Upgrade to Pro to save more avatars!' : 'Maximum custom avatars reached.'}`);
  }

  const db = await openDB();
  const arrayBuffer = await file.arrayBuffer();
  const id = `vrm_${Date.now()}`;

  
  const meta: VrmMetadata = {
    id,
    name,
    dateAdded: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_NAME, META_STORE], 'readwrite');
    const blobStore = tx.objectStore(STORE_NAME);
    const metaStore = tx.objectStore(META_STORE);
    
    blobStore.put(arrayBuffer, id);
    metaStore.put(meta);

    tx.oncomplete = () => resolve(meta);
    tx.onerror = (e) => {
        if (tx.error && tx.error.name === 'QuotaExceededError') {
            reject(new Error("Device storage full. Please delete some saved custom avatars before uploading new ones."));
        } else {
            reject(tx.error);
        }
    };
  });
}

/**
 * Gets all saved VRM metadata.
 */
export async function getAllSavedVrms(): Promise<VrmMetadata[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const store = tx.objectStore(META_STORE);
      const request = store.getAll();
      
      request.onsuccess = () => {
        const results = request.result as VrmMetadata[];
        resolve(results.sort((a, b) => b.dateAdded - a.dateAdded));
      };
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    return [];
  }
}

/**
 * Deletes a VRM from storage.
 */
export async function deleteVrmFromDB(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_NAME, META_STORE], 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.objectStore(META_STORE).delete(id);
    
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Sets the active VRM id.
 */
export function setActiveVrmId(id: string | null) {
  if (typeof window !== 'undefined') {
    if (id) {
      localStorage.setItem(ACTIVE_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_KEY);
    }
  }
}

/**
 * Gets the active VRM id.
 */
export function getActiveVrmId(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(ACTIVE_KEY);
  }
  return null;
}

/**
 * Retrieves a specific custom VRM as a Blob Object URL by ID.
 * If no ID is provided, tries to fetch the active one.
 * If no active one, returns null.
 */
export async function getCustomVrmFromDB(targetId?: string): Promise<string | null> {
  try {
    const idToLoad = targetId || getActiveVrmId();
    if (!idToLoad) return null;

    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getRequest = store.get(idToLoad);

      getRequest.onsuccess = () => {
        if (getRequest.result) {
          const blob = new Blob([getRequest.result], { type: 'model/gltf-binary' });
          const objectUrl = URL.createObjectURL(blob);
          resolve(objectUrl);
        } else {
          resolve(null);
        }
      };
      getRequest.onerror = () => resolve(null);
    });
  } catch (e) {
    console.warn('Could not read custom VRM from IndexedDB:', e);
    return null;
  }
}
