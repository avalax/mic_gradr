// Class lists of the plain controls, so that every text button, every link and every field looks
// and reacts the same. Hover only changes the surface or the underline, so that the hover of a light
// and a dark appearance needs no variant of its own.

// A secondary text button (save, load, import): the surface with a dark edge. Disabled it is pale
// and does not react.
export const TEXT_BUTTON =
  'cursor-pointer rounded border border-zinc-800 bg-surface px-3 py-1 text-sm hover:bg-zinc-200 disabled:cursor-default disabled:opacity-50 disabled:hover:bg-surface';

// A button or link inside a sentence (go to a tab, undo, a source).
export const LINK_BUTTON = 'cursor-pointer underline underline-offset-2 hover:decoration-2';

// A select or a text field.
export const FIELD = 'rounded-md border border-zinc-400 bg-surface p-1.5 text-sm';
