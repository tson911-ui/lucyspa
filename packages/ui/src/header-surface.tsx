'use client';

import { useLayoutEffect, useRef } from 'react';
import { justTraversed, motionState, runMotion, type MotionKit } from './motion';
import { EDGE_MOVE_EVENT } from './popover';
import { currentScroller, onPageScroll, scrollPosition } from './scroller';
import {
  SHRINK_PARTS,
  SHRINK_SURFACE,
  SHRINK_WORD,
  SURFACE_QUIET_MS,
  shrinkStart,
  surfaceNext,
  type ShrinkRole,
} from './header-surface-core';

declare global {
  interface Window {
    /** Set by the inline first-paint script of the customer header: stops its own scroll listener once this controller has taken over. */
    __lsHeaderStop?: () => void;
  }
}

/**
 * The customer header's surface controller (Owner, 2026-10-29; DESIGN.md 18.4 "Header surface"). It keeps `data-scrolled` on the sticky header (set while the page has scrolled under it, see
 * `surfaceNext`) and fades the flat layer into the glass layer, and back, through the one GSAP wrapper (`runMotion`: opacity only, `--ls-dur-header-surface`, 300 ms). The resting look is the stylesheet's,
 * driven by the attribute alone, so with reduced motion, the effects switch, before GSAP has loaded or without it, the state is right and only the fade is missing. The attribute is also set before the
 * first paint by the inline script (`site-chrome.tsx`) and again here in the layout effect of a route change, after the scroll was put back and before the new page paints: a page that opens scrolled (a reload,
 * Back, a link from a scrolled page) never draws one frame in the wrong state. A change that follows a route change, Back, Forward or a reload (the scroll is restored in steps) is applied at once, with no fade; in that quiet
 * window, where the browser has CSS scroll-state, the stylesheet's own "stuck" rule draws the look (see `arm`).
 * The bar's own height, position and sticky behaviour are not touched; no filter, transform or `will-change` is set on the bar (its panels are positioned against it).
 * The shrink (Owner, 2026-11-30, choice 1): the attribute changes the bar's height, margin and wordmark size in one layout (the stylesheet's two rest states, no CSS transition), and in the same timeline as the fade
 * the surface, the wordmark and the row's leaf controls travel from where they were drawn to their new place by transform (FLIP), so the 300 ms lay nothing out; their inline transforms are removed at the end, on a
 * change with no tween and on unmount. A change in the middle of a shrink starts from what is drawn at that moment.
 */
export function HeaderSurface({ routeKey }: { routeKey?: string | undefined }) {
  const marker = useRef<HTMLSpanElement>(null);
  const evaluateRef = useRef<(animate: boolean) => void>(() => undefined);
  const armRef = useRef<() => void>(() => undefined);
  const quietUntil = useRef(0);

  useLayoutEffect(() => {
    const bar = marker.current?.closest('header');
    const flat = bar?.querySelector<HTMLElement>(`[data-layer='flat']`);
    const glass = bar?.querySelector<HTMLElement>(`[data-layer='glass']`);
    if (!bar || !flat || !glass) return undefined;
    const layers = [flat, glass];
    let kit: MotionKit | null = null;
    let timeline: { kill: () => void } | null = null;
    let shown = bar.hasAttribute('data-scrolled');
    // Where the bar sticks: its `top` (a standalone window's safe inset, 0 in a tab), read again after a resize.
    let inset = Number.parseFloat(getComputedStyle(bar).top) || 0;
    // The parts that travel while the bar changes size, with their role (read each time: the account control changes with the session, the hamburger and the menu with the width).
    const travellers = (): { node: HTMLElement; role: ShrinkRole }[] => {
      const out: { node: HTMLElement; role: ShrinkRole }[] = [];
      const surface = bar.querySelector<HTMLElement>(SHRINK_SURFACE);
      if (surface) out.push({ node: surface, role: 'surface' });
      const word = bar.querySelector<HTMLElement>(SHRINK_WORD);
      if (word) out.push({ node: word, role: 'word' });
      for (const node of bar.querySelectorAll<HTMLElement>(SHRINK_PARTS)) {
        if (node.getClientRects().length > 0) out.push({ node, role: 'part' });
      }
      return out;
    };
    let moved: HTMLElement[] = [];
    const clearInline = () => {
      for (const layer of layers) layer.style.removeProperty('opacity');
      for (const node of moved) {
        node.style.removeProperty('transform');
        node.style.removeProperty('transform-origin');
        node.style.removeProperty('translate');
        node.style.removeProperty('scale');
      }
      moved = [];
    };
    const evaluate = (animate: boolean) => {
      const scroller = currentScroller();
      const base = scroller ? scroller.getBoundingClientRect().top : 0;
      const gap = bar.getBoundingClientRect().top - base - inset;
      const next = surfaceNext(shown, scrollPosition(scroller), gap);
      if (next === shown) return;
      // What each layer shows right now (a fade in flight is reversed from where it stands), read before the attribute changes the resting look.
      const from = layers.map((layer) => Number.parseFloat(getComputedStyle(layer).opacity));
      const tween = animate && kit !== null && motionState() === 'full';
      // Where each traveller is drawn right now (a shrink in flight included), read before the attribute changes the layout.
      const parts = tween ? travellers() : [];
      const firstBoxes = parts.map(({ node }) => node.getBoundingClientRect());
      shown = next;
      timeline?.kill();
      timeline = null;
      clearInline();
      // The height, the margin and the wordmark's size change here in ONE layout (the stylesheet's rest states, unchanged); nothing below the bar moves (the margin keeps the sum).
      if (next) bar.setAttribute('data-scrolled', 'true');
      else bar.removeAttribute('data-scrolled');
      if (!tween || !kit) return;
      const seconds = kit.duration('header-surface');
      const ease = 'sine.inOut';
      // Every tick tells an open panel under the bar (the account menu) that the drawn edge moved, so it follows in the same tick (`EDGE_MOVE_EVENT`, popover.tsx).
      const edgeMoved = () => bar.dispatchEvent(new Event(EDGE_MOVE_EVENT));
      const tl = kit.gsap.timeline({
        onUpdate: edgeMoved,
        onComplete: () => {
          clearInline();
          edgeMoved();
        },
      });
      // Then the visible parts travel from where they were drawn to their new place by transform alone (Owner, 2026-11-30: no layout in the frames of the 300 ms; a line thinner or thicker in flight is accepted).
      // At the end the inline transforms are removed, so the rest is the stylesheet's own size and position, never a scaled copy. The transforms are 2D (`force3D: false`): a 3D one put the word on a layer of its own,
      // which is placed on whole pixels while the resting word is painted at its fractional place, so the word stepped 0.65 px sideways on the frame it landed (painted frames, 1440 px, 2026-11-30).
      parts.forEach(({ node, role }, index) => {
        const firstBox = firstBoxes[index];
        if (!firstBox) return;
        const start = shrinkStart(role, firstBox, node.getBoundingClientRect());
        if (!start) return;
        moved.push(node);
        if (role === 'surface') {
          tl.fromTo(
            node,
            { scaleY: start.scale, transformOrigin: '50% 0%', force3D: false },
            { scaleY: 1, duration: seconds, ease },
            0,
          );
        } else if (role === 'word') {
          tl.fromTo(
            node,
            {
              x: start.x,
              y: start.y,
              scale: start.scale,
              transformOrigin: '50% 50%',
              force3D: false,
            },
            { x: start.x, y: 0, scale: 1, duration: seconds, ease },
            0,
          );
        } else {
          tl.fromTo(
            node,
            { x: start.x, y: start.y, force3D: false },
            { x: start.x, y: 0, duration: seconds, ease },
            0,
          );
        }
      });
      tl.fromTo(
        flat,
        { opacity: from[0] ?? 1 },
        { opacity: next ? 0 : 1, duration: seconds, ease },
        0,
      );
      tl.fromTo(
        glass,
        { opacity: from[1] ?? 0 },
        { opacity: next ? 1 : 0, duration: seconds, ease },
        0,
      );
      timeline = tl;
    };
    evaluateRef.current = evaluate;
    // Who draws the resting look. For the quiet window after a load, a route change, Back or Forward the stylesheet does, where the browser has CSS scroll-state: the bar's own "stuck" state is exact in the very
    // frame a restored scroll is applied (a script hears it a frame later: a deep reload painted one flat frame when the controller was already in charge, 4 of 10 reloads), and nothing is faded in that window anyway.
    // After it the controller does (the mark data-surface="js" switches the stylesheet's rule off), because only it can fade the change a visitor's scrolling makes. Without scroll-state the attribute draws the look all along.
    let settleTimer = 0;
    const arm = () => {
      window.clearTimeout(settleTimer);
      bar.removeAttribute('data-surface');
      settleTimer = window.setTimeout(() => {
        evaluate(false);
        bar.setAttribute('data-surface', 'js');
      }, SURFACE_QUIET_MS);
    };
    armRef.current = arm;
    // The inline script's listener (it kept the state right while the page was still being hydrated) hands over to this one.
    window.__lsHeaderStop?.();
    evaluate(false);
    arm();
    const quiet = () => justTraversed(SURFACE_QUIET_MS) || performance.now() < quietUntil.current;
    const stopScroll = onPageScroll(() => evaluate(!quiet()));
    const onPop = () => {
      quietUntil.current = performance.now() + SURFACE_QUIET_MS;
      arm();
    };
    const onResize = () => {
      inset = Number.parseFloat(getComputedStyle(bar).top) || 0;
      evaluate(false);
    };
    // A page restored from the back-forward cache comes back at its scroll position with no scroll event.
    const onShow = () => {
      quietUntil.current = performance.now() + SURFACE_QUIET_MS;
      arm();
      evaluate(false);
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pageshow', onShow);
    window.addEventListener('popstate', onPop);
    const stopMotion = runMotion(bar, (given) => {
      kit = given;
    });
    return () => {
      stopMotion();
      stopScroll();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pageshow', onShow);
      window.removeEventListener('popstate', onPop);
      window.clearTimeout(settleTimer);
      timeline?.kill();
      clearInline();
      bar.removeAttribute('data-surface');
      evaluateRef.current = () => undefined;
      armRef.current = () => undefined;
    };
  }, []);

  // A new page: the scroll position is put in place by layout effects of the page (the phone shell's `SiteScrollManager`, which runs before this one) and of the router (the document's scroll to the top, which runs
  // after it: the header is earlier in the tree than the page), so the position is read here and again in a microtask, which runs when the whole commit's effects are done and before the browser paints. No fade
  // follows a route change.
  useLayoutEffect(() => {
    quietUntil.current = performance.now() + SURFACE_QUIET_MS;
    armRef.current();
    evaluateRef.current(false);
    queueMicrotask(() => evaluateRef.current(false));
  }, [routeKey]);

  return <span ref={marker} hidden />;
}
