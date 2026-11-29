/**
 * Local-First Offline Sync Store
 * Caches mutations offline and replays them upon network reconnection.
 */

export class LocalSyncStore {
  constructor() {
    this.memoryStore = new Map();
    this.pendingQueue = [];
  }

  async put(key, value) {
    this.memoryStore.set(key, { value, timestamp: Date.now() });
    return true;
  }

  async get(key) {
    const item = this.memoryStore.get(key);
    return item ? item.value : null;
  }

  async enqueueMutation(type, payload) {
    const mutation = {
      id: `mut_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type,
      payload,
      createdAt: Date.now(),
      attempts: 0,
    };
    this.pendingQueue.push(mutation);
    return mutation.id;
  }

  async syncPendingMutations(syncHandler) {
    let synced = 0;
    const remaining = [];
    for (const mut of this.pendingQueue) {
      try {
        const ok = await syncHandler(mut);
        if (ok) synced++;
        else remaining.push(mut);
      } catch {
        remaining.push(mut);
      }
    }
    this.pendingQueue = remaining;
    return { synced, pending: this.pendingQueue.length };
  }
}

export const localSyncStore = new LocalSyncStore();
