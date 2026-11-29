import { findScroller } from './scroller';

// Page scroll lock shared by every modal surface (counted, so a question over a form never frees what the form still holds).

let scrollLocks = 0;
let savedBodyOverflow = '';
let lockedScroller: { element: HTMLElement; overflowY: string } | null = null;

export function lockScroll(): () => void {
  scrollLocks += 1;
  if (scrollLocks === 1) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // The customer pages scroll inside the shell's scroller below 1024 px (scroller.ts): lock that too (a no-op elsewhere).
    const scroller = findScroller();
    if (scroller) {
      lockedScroller = { element: scroller, overflowY: scroller.style.overflowY };
      scroller.style.overflowY = 'hidden';
    }
  }
  return () => {
    scrollLocks -= 1;
    if (scrollLocks === 0) {
      document.body.style.overflow = savedBodyOverflow;
      if (lockedScroller) lockedScroller.element.style.overflowY = lockedScroller.overflowY;
      lockedScroller = null;
    }
  };
}
