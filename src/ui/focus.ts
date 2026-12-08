// Where the focus goes when an action removes its own control (a link that leaves with its tab, a
// button that goes with its entry): to a control that stays, so that the keyboard keeps its place
// instead of starting over at the top of the page.
export function focusById(id: string): void {
  document.querySelector<HTMLElement>(`#${id}`)?.focus();
}
