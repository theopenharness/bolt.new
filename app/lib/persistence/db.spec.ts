import { IDBFactory } from 'fake-indexeddb';
import * as fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getNextIdFromKeys, openDatabase } from './db';

describe('chat history database', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens existing databases at their current version instead of downgrading', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 2, max: 50 }), async (version) => {
        const factory = new IDBFactory();
        vi.stubGlobal('indexedDB', factory);

        try {
          await seedChatDatabase(factory, version);

          const db = await openDatabase();

          expect(db?.version).toBe(version);
          expect(db?.objectStoreNames.contains('chats')).toBe(true);
          db?.close();
        } finally {
          vi.unstubAllGlobals();
        }
      }),
    );
  });

  it('creates the chat store and indexes for a fresh database', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());

    const db = await openDatabase();

    expect(db?.version).toBe(1);
    expect(db?.objectStoreNames.contains('chats')).toBe(true);
    expect(db?.transaction('chats').objectStore('chats').indexNames.contains('urlId')).toBe(true);
    db?.close();
  });

  it('allocates the next numeric id without NaN for arbitrary legacy keys', () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(fc.integer({ min: -1_000_000, max: 1_000_000 }), fc.string())), (keys) => {
        const numericIds = keys.map(Number).filter((id) => Number.isSafeInteger(id) && id > 0);
        const expected = Math.max(0, ...numericIds) + 1;
        const nextId = getNextIdFromKeys(keys);

        expect(nextId).toBe(String(expected));
        expect(Number.isSafeInteger(Number(nextId))).toBe(true);
        expect(Number(nextId)).not.toBeNaN();
      }),
    );
  });
});

function seedChatDatabase(factory: IDBFactory, version: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = factory.open('boltHistory', version);

    request.onupgradeneeded = () => {
      const db = request.result;
      const store = db.createObjectStore('chats', { keyPath: 'id' });
      store.createIndex('id', 'id', { unique: true });
      store.createIndex('urlId', 'urlId', { unique: true });
    };

    request.onsuccess = () => {
      request.result.close();
      resolve();
    };
    request.onerror = () => reject(request.error);
  });
}
