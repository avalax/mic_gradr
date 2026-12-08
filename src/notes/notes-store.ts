import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { t } from '../lang';
import { createIndexedDbStorage } from '../storage/indexed-db';
import type { NamedStorage } from '../storage/indexed-db';
import { APP_ID } from '../ui/app-info';

import { MAX_NAME_LENGTH, nameProblem, sortNotes } from './note';
import type { NameProblem, Note, SortOrder } from './note';

const holder: { storage: NamedStorage<Note> | null } = { storage: null };

// Swap point for tests; in operation the browser's IndexedDB is used.
export function setNotesStorage(next: NamedStorage<Note> | null): void {
  holder.storage = next;
}

function storage(): NamedStorage<Note> {
  holder.storage ??= createIndexedDbStorage(indexedDB, APP_ID, 'notes');
  return holder.storage;
}

export const useNotesStore = defineStore('notes', () => {
  const notes = ref<Note[]>([]);
  const order = ref<SortOrder>('name');
  const sorted = computed(() => sortNotes(notes.value, order.value));

  // Messages are kept as keys and translated when read, so that a language switch reaches them.
  const problemKey = ref<NameProblem | null>(null);
  const problem = computed(() =>
    problemKey.value === null
      ? null
      : t(`notes.problems.${problemKey.value}`, { max: MAX_NAME_LENGTH }),
  );
  // A problem of the local storage.
  const warningKey = ref<'loadFailed' | 'saveFailed' | 'removeFailed' | null>(null);
  const warning = computed(() =>
    warningKey.value === null ? null : t(`notes.warnings.${warningKey.value}`),
  );

  async function load(): Promise<void> {
    try {
      notes.value = await storage().list();
    } catch {
      // Blocked storage (private window, site data blocked): the app works without saved notes.
      warningKey.value = 'loadFailed';
    }
  }

  // Saves a note under its name and says whether it worked; each action shows only its own outcome.
  async function save(name: string, text: string): Promise<boolean> {
    warningKey.value = null;
    problemKey.value = nameProblem(name);
    if (problemKey.value !== null) {
      return false;
    }
    const note: Note = { name: name.trim(), text };
    try {
      await storage().save(note);
    } catch {
      warningKey.value = 'saveFailed';
      return false;
    }
    notes.value = [...notes.value.filter((entry) => entry.name !== note.name), note];
    return true;
  }

  async function remove(name: string): Promise<void> {
    warningKey.value = null;
    try {
      await storage().remove(name);
    } catch {
      warningKey.value = 'removeFailed';
      return;
    }
    notes.value = notes.value.filter((entry) => entry.name !== name);
  }

  function setOrder(next: SortOrder): void {
    order.value = next;
  }

  return { notes, order, sorted, problem, warning, load, save, remove, setOrder };
});
