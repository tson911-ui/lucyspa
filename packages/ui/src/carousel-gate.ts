import { useEffect, useState, type RefObject } from 'react';

// The two reasons a carousel's timer stops that have nothing to do with the visitor's hands (MOTION_SPEC.md 2): the tab is hidden, or the carousel is scrolled
// out of the viewport. Both are used by the Owner's offers slider (`Slider`).

/** True while the tab is hidden. The timer re-arms for a whole interval when it shows again: no jump, no catch-up. */
export function usePageHidden(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  return hidden;
}

/** False while less than `threshold` of the element is on screen. Without an IntersectionObserver it is always true. */
export function useInViewport(ref: RefObject<Element | null>, threshold = 0.2): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last) setInView(last.isIntersecting);
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold]);
  return inView;
}
