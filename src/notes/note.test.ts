import { describe, expect, it } from 'vitest';

import { MAX_NAME_LENGTH, nameProblem, sortNotes, summarize } from './note';
import type { Note } from './note';

const NOTES: readonly Note[] = [
  { name: 'Zettel', text: 'abc' },
  { name: 'Brief', text: 'abcdef' },
  { name: 'Anruf', text: 'abc' },
];

const names = (notes: readonly Note[]) => notes.map((note) => note.name);

describe('nameProblem', () => {
  it('accepts a name up to the allowed length, ignoring spaces around it', () => {
    expect(nameProblem('Einkauf')).toBeNull();
    expect(nameProblem(` ${'x'.repeat(MAX_NAME_LENGTH)} `)).toBeNull();
  });

  it('names a missing and a too long name', () => {
    expect(nameProblem('')).toBe('empty');
    expect(nameProblem(' '.repeat(3))).toBe('empty');
    expect(nameProblem('x'.repeat(MAX_NAME_LENGTH + 1))).toBe('tooLong');
  });
});

describe('sortNotes', () => {
  it('sorts by name without changing the given list', () => {
    expect(names(sortNotes(NOTES, 'name'))).toEqual(['Anruf', 'Brief', 'Zettel']);
    expect(names(NOTES)).toEqual(['Zettel', 'Brief', 'Anruf']);
  });

  it('sorts by the length of the text, equal lengths by name', () => {
    expect(names(sortNotes(NOTES, 'longest'))).toEqual(['Brief', 'Anruf', 'Zettel']);
    expect(names(sortNotes(NOTES, 'shortest'))).toEqual(['Anruf', 'Zettel', 'Brief']);
  });
});

describe('summarize', () => {
  it('counts notes and characters and names the longest note', () => {
    expect(summarize(NOTES)).toEqual({ count: 3, characters: 12, longest: 'Brief' });
  });

  it('has no longest note without notes', () => {
    expect(summarize([])).toEqual({ count: 0, characters: 0, longest: null });
  });
});
