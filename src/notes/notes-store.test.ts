// @vitest-environment happy-dom
import { IDBFactory } from 'fake-indexeddb';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setLocale } from '../lang';
import { emptyNotesStorage } from '../test-support/empty-storage';
import { failingStorage } from '../test-support/failing-storage';

import { setNotesStorage, useNotesStore } from './notes-store';

describe('useNotesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    emptyNotesStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('saves a note under its trimmed name and keeps it in the browser', async () => {
    const storage = emptyNotesStorage();
    const store = useNotesStore();
    expect(await store.save('  Einkauf ', 'Brot')).toBe(true);
    expect(store.notes).toEqual([{ name: 'Einkauf', text: 'Brot' }]);
    expect(await storage.list()).toEqual([{ name: 'Einkauf', text: 'Brot' }]);
    expect(store.problem).toBeNull();
    expect(store.warning).toBeNull();
  });

  it('replaces a note of the same name', async () => {
    const store = useNotesStore();
    await store.save('Einkauf', 'Brot');
    await store.save('Einkauf', 'Milch');
    expect(store.notes).toEqual([{ name: 'Einkauf', text: 'Milch' }]);
  });

  it('reads the saved notes at start', async () => {
    const storage = emptyNotesStorage();
    await storage.save({ name: 'Alt', text: 'von gestern' });
    const store = useNotesStore();
    await store.load();
    expect(store.notes).toEqual([{ name: 'Alt', text: 'von gestern' }]);
  });

  it('refuses a name with a problem and says why, in the language of the moment', async () => {
    const store = useNotesStore();
    expect(await store.save(' ', 'Text')).toBe(false);
    expect(store.notes).toEqual([]);
    expect(store.problem).toBe('Der Name fehlt.');
    setLocale('en');
    expect(store.problem).toBe('The name is missing.');
    expect(await store.save('x'.repeat(41), 'Text')).toBe(false);
    expect(store.problem).toBe('The name is longer than the 40 characters allowed.');
    // The next action shows only its own outcome.
    expect(await store.save('Kurz', 'Text')).toBe(true);
    expect(store.problem).toBeNull();
  });

  it('deletes a note', async () => {
    const storage = emptyNotesStorage();
    const store = useNotesStore();
    await store.save('A', '1');
    await store.save('B', '2');
    await store.remove('A');
    expect(store.notes).toEqual([{ name: 'B', text: '2' }]);
    expect(await storage.list()).toEqual([{ name: 'B', text: '2' }]);
  });

  it('shows the notes in the chosen order', async () => {
    const store = useNotesStore();
    await store.save('B', 'lang lang');
    await store.save('A', 'kurz');
    expect(store.sorted.map((note) => note.name)).toEqual(['A', 'B']);
    store.setOrder('longest');
    expect(store.order).toBe('longest');
    expect(store.sorted.map((note) => note.name)).toEqual(['B', 'A']);
  });

  it('names what the browser storage refused and keeps what it has', async () => {
    const store = useNotesStore();
    await store.save('A', '1');
    setNotesStorage(failingStorage());
    await store.load();
    expect(store.warning).toBe('Die Notizen konnten nicht aus dem Browserspeicher gelesen werden.');
    expect(await store.save('B', '2')).toBe(false);
    expect(store.warning).toBe('Die Notiz konnte nicht im Browserspeicher gespeichert werden.');
    await store.remove('A');
    expect(store.warning).toBe('Die Notiz konnte nicht aus dem Browserspeicher gelöscht werden.');
    expect(store.notes).toEqual([{ name: 'A', text: '1' }]);
  });

  it('uses the IndexedDB of the browser unless a test swaps it', async () => {
    setNotesStorage(null);
    vi.stubGlobal('indexedDB', new IDBFactory());
    const store = useNotesStore();
    await store.save('A', '1');
    setActivePinia(createPinia());
    const again = useNotesStore();
    await again.load();
    expect(again.notes).toEqual([{ name: 'A', text: '1' }]);
  });
});
