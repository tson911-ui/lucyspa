'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cx } from './cx';

// The once-only reveal of a small marketing block (MOTION_SPEC.md 2, DESIGN.md 18.3): opacity 0 to 1 and a rise of 10 px over the boutique reveal
// duration, when the block first enters the viewport, and never again. A block already on screen at load is simply there (nothing to
// settle), and with motion off (reduced motion, data saver, the effects switch) nothing is ever hidden. The block is real, readable
// content in the server HTML: it is hidden only by the browser after the script has run and only while it is still below the fold, and a
// timer shows it regardless, so a failed observer never leaves an invisible block. Not for tables, forms or long text.

/** The longest a block below the fold can stay hidden if the observer never reports it. */
const REVEAL_FAILSAFE_MS = 3_000;

export function RevealOnce({
  className,
  index = 0,
  children,
}: {
  className?: string | undefined;
  /** Position within a small group: each step adds the stagger (the CSS caps the total at 200 ms). */
  index?: number | undefined;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const off =
      document.documentElement.dataset['lsMotion'] === 'reduced' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (off || typeof IntersectionObserver === 'undefined') return;
    if (node.getBoundingClientRect().top < window.innerHeight) return;
    node.dataset['reveal'] = 'hidden';
    const show = () => {
      node.dataset['reveal'] = 'shown';
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) show();
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    const failsafe = window.setTimeout(show, REVEAL_FAILSAFE_MS);
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
  }, []);
  return (
    <div
      ref={ref}
      className={cx('ls-reveal-once', className)}
      style={{ '--ls-reveal-index': Math.min(index, 4) } as CSSProperties}
    >
      {children}
    </div>
  );
}
