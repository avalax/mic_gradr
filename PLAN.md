# mic_gradr – design and decisions

How the app works inside and why it was built that way. Using the app is described in
[README.md](README.md), working on it in [CONTRIBUTING.md](CONTRIBUTING.md).

This file is written in the present tense and describes the app as it is. A decision keeps its
reason, and an approach that was tried and dropped keeps one sentence saying why, so that nobody
tries it again unknowingly. Measured values name what they were measured on.

## 1. Goal

A single-page web app, purely client-side without a backend, that … (what, for whom, with what
result).

## 2. User interface

- **Header:** the name of the app, the tabs and the gear menu. The menu is an accordion with at most
  one section open and a short summary on the right of each closed one. It closes with Escape (the
  focus goes back to the gear), a click outside, the gear or the Tab key moving on past it.
- **Tabs:** freely selectable without locks. Below each name is its result, with a mini scale of four
  bars where the result has a quality (`src/ui/tab-status.ts`). Each tab is as wide as its longest
  text, so the tabs do not move when a text changes; the arrow keys move between them (WAI-ARIA
  tabs), as they do in every row of chips.
- **Same frame on every tab:** the work area on the left and the text column on the right. Controls
  share one look: one icon button, one text button, one link, one focus ring (`src/style.css`) and
  one gray scale that keeps its order in the dark appearance, with one surface color (`bg-surface`).
  An action whose control goes away with it hands the focus to a control that stays.
- **Languages:** English (the reference) and German via vue-i18n with typed keys, texts in
  `src/lang/<language>/<area>.json`. The browser language decides, the menu can override it; language
  and appearance are remembered in `localStorage`. The stores keep their messages as keys and
  translate them when shown, so that a language switch reaches them too.

## 3. Notes (the sample subject)

Named notes, kept in the IndexedDB of the browser (`src/storage/indexed-db.ts`, one object store per
kind of entry). The rules are pure functions in `src/notes/note.ts`; the store
(`src/notes/notes-store.ts`) holds the state and talks to the storage, which a test swaps through
`setNotesStorage`.

Replace this section, the folder `src/notes/` and the two tabs with the subject of the app.
