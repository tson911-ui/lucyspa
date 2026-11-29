// The page behind a modal is locked the moment the modal is open (Owner, 2026-10-26 follow-up: the background answered clicks and Tab for the few frames the modal was fading in).
// Everything that is not the modal or one of its ancestors becomes `inert` in the same commit that opens it, before the first paint, and is given back in the commit that closes it. Pure DOM:
// no state, nothing animated, nothing but the `inert` property is touched. Overlapping modals (a question over a form) count their holds, so closing the inner one never frees what the outer one still holds.

const IGNORED = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE', 'NOSCRIPT']);
const holds = new WeakMap<Element, number>();
const before = new WeakMap<Element, boolean>();

function hold(element: HTMLElement): void {
  const count = holds.get(element) ?? 0;
  if (count === 0) {
    before.set(element, element.inert);
    element.inert = true;
  }
  holds.set(element, count + 1);
}

function release(element: HTMLElement): void {
  const count = (holds.get(element) ?? 1) - 1;
  if (count > 0) {
    holds.set(element, count);
    return;
  }
  holds.delete(element);
  element.inert = before.get(element) ?? false;
  before.delete(element);
}

/**
 * Makes the rest of the page inert around `modal` (its siblings and its ancestors' siblings, up to `root`). `keep` names elements that stay live with their own surroundings untouched on the way
 * to them (a sheet's trigger: its focus returns there while the sheet closes). Returns the function that gives it back.
 */
export function inertBackground(
  modal: HTMLElement,
  root: HTMLElement = document.body,
  keep: readonly (Element | null | undefined)[] = [],
): () => void {
  const held: HTMLElement[] = [];
  const kept = keep.filter((element): element is Element => Boolean(element));
  // A sibling is made inert whole unless it is, or holds, something kept: then only its other children are (recursively).
  const lock = (element: HTMLElement) => {
    if (IGNORED.has(element.tagName)) return;
    if (kept.some((live) => live === element)) return;
    if (!kept.some((live) => element.contains(live))) {
      hold(element);
      held.push(element);
      return;
    }
    for (const child of Array.from(element.children)) {
      if (child instanceof HTMLElement) lock(child);
    }
  };
  let node: HTMLElement | null = modal;
  while (node && node !== root) {
    const parent: HTMLElement | null = node.parentElement;
    if (!parent) break;
    for (const sibling of Array.from(parent.children)) {
      if (sibling === node || !(sibling instanceof HTMLElement)) continue;
      lock(sibling);
    }
    node = parent;
  }
  return () => {
    for (const element of held) release(element);
    held.length = 0;
  };
}
