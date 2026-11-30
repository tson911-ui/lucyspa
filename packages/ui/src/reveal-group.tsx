'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { justTraversed, useMotion } from './motion';

// A group of blocks that comes into view together, once (Owner, 2026-10-26, motion system; MOTION_SPEC.md 2: a rise of 8 to 12 px and a fade, 350 to 450 ms, a stagger of 40 to 60 ms with a total delay of at most
// 200 ms, only what is on its way into view, never a long catalogue one by one). The heading and the cards of a row are marked `data-reveal-item`; the children are real, readable content in the server HTML.
// After GSAP has loaded (never before the first paint), an item that is still below the fold is put one step back (invisible, a short way down); each item settles when it first enters the window, items entering in
// the same moment one stagger step after the other (at most four steps), and never again. An item that is on screen, or above it, when the group mounts is never touched, so nothing flashes and nothing above the fold
// waits; with motion off (reduced motion, the effects switch, data saver, no GSAP) nothing is ever hidden. Transform and opacity only, and the inline styles are cleared at the end so a card's own hover is
// untouched.

/** The rows of a group that take part. */
const ITEM = '[data-reveal-item]';
/** Items entering together are staggered by at most this many steps (4 x 40 ms = 160 ms, under the 200 ms of MOTION_SPEC.md 2). */
const MAX_STEPS = 4;

/** The opacity a waiting item is held at (`--ls-reveal-hold-opacity`, tokens.css); 0.002 when the token is missing or not a number in [0, 0.01]. */
export function holdOpacity(node: Element): number {
  const value = Number.parseFloat(
    getComputedStyle(node).getPropertyValue('--ls-reveal-hold-opacity'),
  );
  return Number.isFinite(value) && value >= 0 && value <= 0.01 ? value : 0.002;
}

export function RevealGroup({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const motion = useMotion();
  useEffect(() => {
    const node = ref.current;
    if (!node || !motion.enabled) return undefined;
    let observer: IntersectionObserver | null = null;
    let rescue: MutationObserver | null = null;
    const stop = motion.run(node, (kit) => {
      // A page reached with Back or Forward (or a reload) gets its scroll position back about now: nothing is put back, everything stays as it was.
      if (justTraversed()) return;
      const viewport = window.innerHeight;
      // Only what is wholly below the fold is put back: a block that is on screen at load (even its top edge), or that the page will have above the fold, is simply there.
      const waiting = [...node.querySelectorAll<HTMLElement>(ITEM)].filter(
        (element) => element.getBoundingClientRect().top >= viewport,
      );
      if (waiting.length === 0) return;
      const distance = kit.shift();
      // Not 0: a fully transparent item is not painted, so its first raster landed in the frames of the first scroll (2026-11-30, measured). The token is a value no eye can see.
      const hold = holdOpacity(node);
      kit.gsap.set(waiting, { opacity: hold, y: distance });
      const pending = new Set(waiting);
      const settle = (items: HTMLElement[]) => {
        items.forEach((element, step) => {
          pending.delete(element);
          observer?.unobserve(element);
          kit.gsap.to(element, {
            opacity: 1,
            y: 0,
            duration: kit.duration('enter'),
            delay: kit.stagger(Math.min(step, MAX_STEPS)),
            ease: 'power3.out',
            clearProps: 'opacity,transform',
          });
        });
      };
      observer = new IntersectionObserver(
        (entries) => {
          const entering = entries
            .filter((entry) => entry.isIntersecting)
            .sort(
              (a, b) =>
                a.boundingClientRect.top - b.boundingClientRect.top ||
                a.boundingClientRect.left - b.boundingClientRect.left,
            )
            .map((entry) => entry.target as HTMLElement);
          if (entering.length > 0) settle(entering);
        },
        { rootMargin: '0px 0px -8% 0px' },
      );
      for (const element of waiting) observer.observe(element);
      // A list that is sorted or filtered moves the same nodes around: one that was waiting below the fold and is now on screen must not stay invisible until the observer next looks (a blank hole in a list the visitor
      // is looking at). It is put in its final state at once, in the same task as the change and before the next paint, with no tween; one that left the page is forgotten.
      rescue = new MutationObserver(() => {
        const shown: HTMLElement[] = [];
        for (const element of pending) {
          if (!element.isConnected) pending.delete(element);
          else if (element.getBoundingClientRect().top < window.innerHeight) shown.push(element);
        }
        for (const element of shown) {
          pending.delete(element);
          observer?.unobserve(element);
        }
        if (shown.length > 0)
          kit.gsap.set(shown, { opacity: 1, y: 0, clearProps: 'opacity,transform' });
      });
      rescue.observe(node, { childList: true, subtree: true });
    });
    return () => {
      observer?.disconnect();
      rescue?.disconnect();
      observer = null;
      rescue = null;
      stop();
    };
  }, [motion.enabled, motion.run]);
  return (
    <div ref={ref} className="ls-reveal-group">
      {children}
    </div>
  );
}
