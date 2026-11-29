/**
 * A change of address that is not a change of page (the sign-in / register card swaps its two forms in place and writes the new address with `history.pushState`): whatever the next pathname change would do to
 * "a new page" (the cross-fade of the page, for a browser without View Transitions) must not happen. The card marks the change just before it writes the address; the first reader takes the mark.
 * A plain module: the card and `PageTransition` share it.
 */
let marked = false;

export function markInPlaceNavigation(): void {
  marked = true;
}

/** True once for each mark. */
export function consumeInPlaceNavigation(): boolean {
  const was = marked;
  marked = false;
  return was;
}
