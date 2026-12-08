# Working on this app

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and the rules, and [PLAN.md](PLAN.md) for
how the app works inside and why. Both are kept current with every change: a change of behavior
updates PLAN.md and, where the user sees it, README.md in the same pull request.

## Commands

- `npm run verify` is the gate before every push: lint, format, typecheck, knip and the unit tests
  with a coverage of 100 %.
- `npm run e2e` runs the acceptance tests against the production build; `npm run verify:all` runs
  both.

## Rules that are easy to miss

- **Texts:** every user-visible text lives in `src/lang/<language>/<area>.json`, English and German
  together. The wording is formal and precise: it names the thing and its state ("Belichtung im
  Normalbereich"), not a feeling about it ("Licht passt").
- **Tests:** logic and its edge cases in unit tests, wiring in component tests, and in `e2e/` only
  what needs a real browser, one journey per user story. A new behavior of the interface extends an
  existing journey.
- **Lint before tests:** when a class of mistakes can be caught statically, add a lint rule instead
  of tests that look for it case by case.
- **Coverage:** code that no test can reach is removed, never excluded from the coverage.
- **Look:** use the shared controls (`src/ui/control-styles.ts`, `IconButton`, `ChoiceChips`,
  `StatusGauge`) and the gray scale; a new color or a new kind of control is a design decision that
  is discussed first.
- **Focus:** an action that removes its own control hands the focus to a control that stays.
- **Measure before building:** before adding a safeguard or an optimization, measure whether the
  problem occurs at all.
- **Check on real data:** a change to calculating logic is looked at on real examples, not only on
  test values.
- **Template before invention:** what a design leaves open is taken from the existing screens of the
  app, not added as a new idea; an addition of your own is named as one and kept small.
- **Platform limits first:** before a design relies on a value from outside the browser, find out
  whether the browser can provide it.
- **Check a mockup before showing it:** render the page without a window and look at the picture
  before opening it in the browser.

## Git and GitHub

- Never push to `main`; branch, open a pull request, merge with squash. The pull request title is a
  Conventional Commit title.
- Merging and releasing are two separate decisions: merging a feature does not include merging the
  release pull request.
- The pre-push hook also blocks deleting a remote branch while `main` is checked out; delete it with
  `gh api -X DELETE repos/avalax/mic_gradr/git/refs/heads/<branch>`.
- Mockups and previews are shown as local HTML files opened in the browser.
