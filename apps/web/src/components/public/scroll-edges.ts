'use client';

import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react';

/** Bit 1: the row is scrolled to its start; bit 2: to its end. Both (3) is nothing to scroll, and what the server draws. A number, so React compares it by value. */
const AT_START = 1;
const AT_END = 2;
const NOTHING_TO_SCROLL = AT_START | AT_END;

/**
 * Where a horizontally scrolling element is: at its start, at its end, both (nothing to scroll), or in between. The shared part of the
 * product and category rows (`ScrollRow`) and the filter chip rows (`ChipRail`): the arrows are enabled, or shown, from this.
 * `move(1)` / `move(-1)` scroll by 80 % of the visible width; the smooth movement is the CSS `scroll-behavior`, which the reduced-motion
 * rules switch off.
 *
 * The position lives in the DOM, so it is read as an external store (`useSyncExternalStore`) and not copied into state by an effect. The
 * earlier version measured in a `useEffect` and called `setState` with the result; when that effect ran in the passive-effect flush of an
 * idle-priority hydration commit (about one load in four on /services, where the chip row overflows at a phone's width), React was left
 * with an idle-lane update it never finished and a transition lane behind it: tens of thousands of empty commits a second, and no
 * navigation ever committed (Owner, 2026-10-21; scripts/nav-stall-check.mjs). A store update is always a synchronous one. React reads the
 * position again after every render of the owner (the chips change with the address), listens to the row's scroll and watches its size and
 * its children's, so an arrow appears when the row starts to overflow.
 */
export function useScrollEdges<T extends HTMLElement>() {
  const track = useRef<T | null>(null);

  const read = useCallback(() => {
    const element = track.current;
    if (!element) return NOTHING_TO_SCROLL;
    // A fraction of a pixel of rounding must not leave an arrow enabled at the very end.
    const start = element.scrollLeft <= 1;
    const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
    return (start ? AT_START : 0) | (end ? AT_END : 0);
  }, []);

  const subscribe = useCallback((notify: () => void) => {
    const element = track.current;
    if (!element) return () => undefined;
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(notify);
    observer?.observe(element);
    // The children change size with the font and the window: watch them too.
    for (const child of Array.from(element.children)) observer?.observe(child);
    element.addEventListener('scroll', notify, { passive: true });
    return () => {
      observer?.disconnect();
      element.removeEventListener('scroll', notify);
    };
  }, []);

  const edges = useSyncExternalStore(subscribe, read, () => NOTHING_TO_SCROLL);
  const edge = useMemo(
    () => ({ start: (edges & AT_START) !== 0, end: (edges & AT_END) !== 0 }),
    [edges],
  );

  const move = useCallback((direction: 1 | -1) => {
    const element = track.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.8 });
  }, []);

  return { track, edge, move };
}
