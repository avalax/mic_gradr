// The sample subject of the starter: named notes. Pure logic without Vue and without the browser,
// so that it is tested without a DOM.
export interface Note {
  name: string;
  text: string;
}

export const MAX_NAME_LENGTH = 40;

export type NameProblem = 'empty' | 'tooLong';

// What keeps a name from being saved, or null. Spaces around the name do not count.
export function nameProblem(name: string): NameProblem | null {
  const trimmed = name.trim();
  if (trimmed === '') {
    return 'empty';
  }
  return trimmed.length > MAX_NAME_LENGTH ? 'tooLong' : null;
}

export const SORT_ORDERS = ['name', 'longest', 'shortest'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

const byName = (a: Note, b: Note): number => a.name.localeCompare(b.name);

// The notes in the chosen order; notes of the same length follow their names.
export function sortNotes(notes: readonly Note[], order: SortOrder): Note[] {
  if (order === 'name') {
    return notes.toSorted(byName);
  }
  const direction = order === 'longest' ? -1 : 1;
  return notes.toSorted((a, b) => direction * (a.text.length - b.text.length) || byName(a, b));
}

export interface NotesSummary {
  count: number;
  characters: number;
  // Name of the note with the longest text; null without notes.
  longest: string | null;
}

export function summarize(notes: readonly Note[]): NotesSummary {
  return {
    count: notes.length,
    characters: notes.reduce((sum, note) => sum + note.text.length, 0),
    longest: sortNotes(notes, 'longest')[0]?.name ?? null,
  };
}
