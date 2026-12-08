import { IDBFactory } from 'fake-indexeddb';

import type { Note } from '../notes/note';
import { setNotesStorage } from '../notes/notes-store';
import { createIndexedDbStorage } from '../storage/indexed-db';
import type { NamedStorage } from '../storage/indexed-db';

// Gives the notes store an empty browser storage of its own, as a fresh browser has it.
export function emptyNotesStorage(): NamedStorage<Note> {
  const storage = createIndexedDbStorage<Note>(new IDBFactory(), 'test', 'notes');
  setNotesStorage(storage);
  return storage;
}
