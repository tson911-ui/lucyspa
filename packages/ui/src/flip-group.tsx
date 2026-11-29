'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { planFlip, type FlipBox } from './flip-core';
import { justTraversed, useMotion, type MotionKit } from './motion';

// The layout move of a list whose results change in place (Owner, 2026-10-26, tenth-order completion pass; MOTION_SPEC.md; DESIGN.md 18.5.1 "Motion system"):
// a filtered, sorted or searched list of cards keeps the cards that are still in it and they glide to their new places, a card that is new rises in, a card that is
// gone is no longer drawn (nothing is cloned, so no second copy of a card can take a click, a focus or a reader's attention). The cards are marked `data-flip-key`
// (the service or product code). The tracker draws nothing: it is placed beside the list with a `signature` of the list's keys and order, and after every commit that changes
// the signature (a layout effect: before the browser paints) it compares the cards' layout positions with the ones it read at the last commit and starts the glides. It reads positions
// as sums of `offsetLeft` / `offsetTop` (a transform in flight, or the parent's own settle, never enters them) and re-reads them when the window or the page changes size, so a
// resize between two changes is not mistaken for a move. A glide is GSAP core (transform only, the page's enter duration, `power3.out`); a change in the middle of a glide starts
// from where the card is on screen (also when the node was replaced and the earlier node is gone), so nothing jumps and nothing queues. Reduced motion, data saver and the effects
// switch plan nothing (the list changes at once); so does a page reached with Back or Forward, and a card that RevealGroup still holds below the fold is left to it.

declare global {
  interface Window {
    /** Set by the test driver only: [ms spent reading the places, ms of the whole layout effect] per change of a list. */
    __lsFlipCost?: [number, number][];
  }
}

const ITEM = '[data-flip-key]';
/** How many cards rising in together are staggered at most (the same cap as RevealGroup). */
const MAX_STEPS = 4;

interface Placed extends FlipBox {
  element: HTMLElement;
}

interface Glide {
  element: HTMLElement;
  tween: { kill: () => void };
}

function layoutBox(element: HTMLElement): FlipBox {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = element;
  while (node) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, height: element.offsetHeight };
}

function readPlaces(): Map<string, Placed> {
  const places = new Map<string, Placed>();
  document.querySelectorAll<HTMLElement>(ITEM).forEach((element) => {
    const key = element.dataset['flipKey'];
    if (key) places.set(key, { ...layoutBox(element), element });
  });
  return places;
}

/** A card RevealGroup keeps back (inline opacity under 1) is not ours to move. */
function held(element: HTMLElement): boolean {
  const opacity = element.style.opacity;
  return opacity !== '' && Number.parseFloat(opacity) < 1;
}

function boxes(places: ReadonlyMap<string, Placed>): Map<string, FlipBox> {
  return new Map([...places].map(([key, { x, y, height }]) => [key, { x, y, height }]));
}

export function FlipTracker({ signature }: { signature: string }) {
  const motion = useMotion();
  const kit = useRef<MotionKit | null>(null);
  const places = useRef<Map<string, Placed>>(new Map());
  const gliding = useRef<Map<string, Glide>>(new Map());

  // GSAP's kit, once it has loaded and while motion is on; leaving (or motion turning off) puts every card back.
  useEffect(() => {
    if (!motion.enabled) return undefined;
    // Customer frame only: a list outside it (POS, admin) is never moved.
    const scope = document.querySelector('.ls-site');
    if (!scope) return undefined;
    const stop = motion.run(scope, (loaded) => {
      kit.current = loaded;
    });
    const running = gliding.current;
    return () => {
      for (const { element, tween } of running.values()) {
        tween.kill();
        element.style.removeProperty('transform');
        element.style.removeProperty('translate');
      }
      running.clear();
      kit.current = null;
      stop();
    };
  }, [motion.enabled, motion.run]);

  // The cards' places are read again when the window or the page changes size (not when a commit does: that is the change we are about to compare).
  useEffect(() => {
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        places.current = readPlaces();
      });
    };
    window.addEventListener('resize', read);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    observer?.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', read);
      observer?.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    // The test driver's probe (the same flag as the tween log): the time of this effect, the part that reads the places (it forces the layout the commit needs before it can paint anyway) and the whole.
    const probe = window.__lsMotionProbe === true;
    const started = probe ? performance.now() : 0;
    const next = readPlaces();
    const read = probe ? performance.now() - started : 0;
    const previous = places.current;
    places.current = next;
    const loaded = kit.current;
    const running = gliding.current;
    const note = () => {
      if (probe)
        (window.__lsFlipCost ??= []).push([
          Math.round(read * 10) / 10,
          Math.round((performance.now() - started) * 10) / 10,
        ]);
    };
    if (!loaded || justTraversed()) {
      // Nothing to animate: whatever was gliding is left to its own end.
      note();
      return;
    }
    const g = loaded.gsap;
    const seconds = loaded.duration('enter');
    const view = { top: window.scrollY, height: window.innerHeight };
    const plan = planFlip(boxes(previous), boxes(next), view);
    // A card that left while it was gliding: its tween goes with it.
    for (const [key, glide] of running) {
      if (next.has(key)) continue;
      glide.tween.kill();
      running.delete(key);
    }
    const start = (key: string, dx: number, dy: number) => {
      const placed = next.get(key);
      if (!placed || held(placed.element) || !loaded.canAnimate(placed.element)) return;
      const earlier = running.get(key);
      let offsetX = 0;
      let offsetY = 0;
      if (earlier) {
        // Where the card is on screen right now (also when its node was replaced: the old node still carries its numbers).
        offsetX = Number(g.getProperty(earlier.element, 'x')) || 0;
        offsetY = Number(g.getProperty(earlier.element, 'y')) || 0;
        earlier.tween.kill();
        if (earlier.element !== placed.element) {
          earlier.element.style.removeProperty('transform');
        }
      }
      const tween = g.fromTo(
        placed.element,
        { x: dx + offsetX, y: dy + offsetY },
        {
          x: 0,
          y: 0,
          duration: seconds,
          ease: 'power3.out',
          clearProps: 'transform',
          onComplete: () => {
            if (running.get(key)?.tween === tween) running.delete(key);
          },
        },
      );
      running.set(key, { element: placed.element, tween });
    };
    const moved = new Set(plan.moves.map((move) => move.key));
    for (const move of plan.moves) start(move.key, move.dx, move.dy);
    // A node that replaced a gliding one (a group changed) goes on from the earlier node's place even when the plan has no move for it.
    for (const [key, glide] of [...running]) {
      const placed = next.get(key);
      if (placed && placed.element !== glide.element && !moved.has(key)) start(key, 0, 0);
    }
    // New cards rise in, unless their block already settles by itself (a group that changed) or RevealGroup holds them.
    const rise = loaded.shift();
    plan.entering.forEach((key, step) => {
      const placed = next.get(key);
      if (!placed || held(placed.element) || placed.element.closest('[data-enter="true"]')) return;
      g.fromTo(
        placed.element,
        { opacity: 0, y: rise },
        {
          opacity: 1,
          y: 0,
          duration: seconds,
          delay: loaded.stagger(Math.min(step, MAX_STEPS)),
          ease: 'power3.out',
          clearProps: 'opacity,transform',
        },
      );
    });
    note();
  }, [signature]);

  return null;
}
