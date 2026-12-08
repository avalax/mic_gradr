import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createIndexedDbStorage } from './indexed-db';
import type { NamedStorage } from './indexed-db';

// An entry as the storage keeps it: a name and what belongs to it.
interface Entry {
  name: string;
  text: string;
}

const first: Entry = { name: 'Eintrag A', text: 'Erster Text' };
const second: Entry = { name: 'Eintrag B', text: 'Zweiter Text' };

describe('createIndexedDbStorage', () => {
  let storage: NamedStorage<Entry>;
  let factory: IDBFactory;

  beforeEach(() => {
    factory = new IDBFactory();
    storage = createIndexedDbStorage<Entry>(factory, 'test-db', 'notes');
  });

  it('is empty at the start', async () => {
    expect(await storage.list()).toEqual([]);
  });

  it('saves and reads entries', async () => {
    await storage.save(first);
    await storage.save(second);
    const all = await storage.list();
    const names = all.map((entry) => entry.name);
    expect(names.toSorted((a, b) => a.localeCompare(b))).toEqual(['Eintrag A', 'Eintrag B']);
    expect(all.find((entry) => entry.name === 'Eintrag A')).toEqual(first);
  });

  it('overwrites an entry of the same name', async () => {
    await storage.save(first);
    await storage.save({ ...first, text: 'Neu' });
    const all = await storage.list();
    expect(all).toHaveLength(1);
    expect(all[0]?.text).toBe('Neu');
  });

  it('deletes entries', async () => {
    await storage.save(first);
    await storage.save(second);
    await storage.remove('Eintrag A');
    const remaining = await storage.list();
    expect(remaining.map((entry) => entry.name)).toEqual(['Eintrag B']);
  });

  it('keeps data across several accesses with the same database', async () => {
    await storage.save(first);
    const again = createIndexedDbStorage<Entry>(factory, 'test-db', 'notes');
    expect(await again.list()).toEqual([first]);
  });

  it('keeps different database names apart', async () => {
    await storage.save(first);
    const other = createIndexedDbStorage<Entry>(factory, 'andere-db', 'notes');
    expect(await other.list()).toEqual([]);
  });

  it('reports errors on opening', async () => {
    const broken = {
      open: () => {
        throw new Error('gesperrt');
      },
    } as unknown as IDBFactory;
    await expect(createIndexedDbStorage<Entry>(broken, 'x', 'notes').list()).rejects.toThrow(
      'gesperrt',
    );
  });

  it('reports request errors', async () => {
    const failingRequest = new EventTarget() as unknown as IDBOpenDBRequest;
    Object.assign(failingRequest, { error: null });
    const failing = {
      open: () => {
        queueMicrotask(() => failingRequest.dispatchEvent(new Event('error')));
        return failingRequest;
      },
    } as unknown as IDBFactory;
    await expect(createIndexedDbStorage<Entry>(failing, 'x', 'notes').list()).rejects.toThrow(
      'IndexedDB error',
    );
  });

  it('leaves the entries of an existing store untouched when it opens the database again', async () => {
    const old = factory.open('test-db', 1);
    old.addEventListener('upgradeneeded', () => {
      old.result.createObjectStore('notes', { keyPath: 'name' }).put(first);
    });
    await new Promise((resolve) => {
      old.addEventListener('success', resolve);
    });
    old.result.close();

    expect(await storage.list()).toEqual([first]);
  });

  it('reports transaction errors', async () => {
    const transaction = new EventTarget() as unknown as IDBTransaction;
    Object.assign(transaction, {
      error: null,
      objectStore: () => ({ put: vi.fn() }),
    });
    const request = new EventTarget() as unknown as IDBOpenDBRequest;
    Object.assign(request, {
      result: {
        transaction: () => {
          queueMicrotask(() => transaction.dispatchEvent(new Event('error')));
          return transaction;
        },
        close: vi.fn(),
      },
    });
    const failing = {
      open: () => {
        queueMicrotask(() => request.dispatchEvent(new Event('success')));
        return request;
      },
    } as unknown as IDBFactory;
    await expect(createIndexedDbStorage<Entry>(failing, 'x', 'notes').save(first)).rejects.toThrow(
      'IndexedDB error',
    );
  });
});
