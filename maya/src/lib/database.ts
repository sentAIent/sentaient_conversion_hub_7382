import { createRxDatabase, RxDatabase, addRxPlugin } from 'rxdb';
import { getRxStorageDexie } from 'rxdb/plugins/storage-dexie';

// Add plugins for dev mode and leader election if needed
// addRxPlugin(RxDBDevModePlugin);

export type CompanionDatabase = RxDatabase;

const messageSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: {
      type: 'string',
      maxLength: 100
    },
    role: {
      type: 'string'
    },
    content: {
      type: 'string'
    },
    timestamp: {
      type: 'number'
    },
    trace_id: {
      type: 'string'
    }
  },
  required: ['id', 'role', 'content', 'timestamp']
};

const insightSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: {
      type: 'string',
      maxLength: 100
    },
    content: {
      type: 'string'
    },
    category: {
      type: 'string'
    },
    importance: {
      type: 'string'
    },
    timestamp: {
      type: 'number'
    }
  },
  required: ['id', 'content', 'category', 'timestamp']
};

let dbPromise: Promise<CompanionDatabase> | null = null;

export const getDatabase = (): Promise<CompanionDatabase> => {
  if (!dbPromise) {
    dbPromise = createRxDatabase({
      name: 'companiondb',
      storage: getRxStorageDexie(),
      multiInstance: true,
      eventReduce: true
    }).then(async (db) => {
      await db.addCollections({
        messages: {
          schema: messageSchema
        },
        insights: {
          schema: insightSchema
        }
      });
      return db;
    });
  }
  return dbPromise;
};
