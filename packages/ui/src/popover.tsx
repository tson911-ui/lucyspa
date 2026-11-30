'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { cx } from './cx';
import { inertBackground } from './modal-inert';
import type { Presence } from './motion';
import { inCustomerSite, panelPresence, PRESENCE_ATTRIBUTE } from './presence';
import { lockScroll } from './scroll-lock';
import { PHONE_QUERY } from './use-media-query';

/** Space between the lower edge of a bar that holds the anchor (`data-popover-edge`) and the panel's top: none (Owner, 2026-10-26, third round; the second round's 8 px is withdrawn). */
const EDGE_GAP = 0;
/** Fired on a `data-popover-edge` bar on every tick of a tween that moves its drawn lower edge (`HeaderSurface`), so an open panel under it follows in that same tick. */
export const EDGE_MOVE_EVENT = 'ls:popover-edge-move';

/** Frames a panel under a bar keeps following its anchor after the last scroll or resize, so a bar that changes height by a transition is followed to its end (a transition of 300 ms is about 18 frames). */
const SETTLE_FRAMES = 24;

/** Space kept between a panel and the screen's edges. */
const EDGE_MARGIN = 8;

/**
 * Places a panel of `panel` size next to `anchor`: below if it fits, else above; clamped to the viewport.
 * `floor` is the highest y the panel's top may take when the anchor sits inside a bar taller than itself (the customer header
 * is 72 px high around a 44 px button: 4 px under the button is 10 px inside the header). The panel then always opens flush
 * under the bar, and never above it.
 */
export function placePanel(
  anchor: { top: number; bottom: number; left: number; right: number },
  panel: { width: number; height: number },
  viewport: { width: number; height: number },
  align: 'start' | 'end',
  gap = 4,
  margin = EDGE_MARGIN,
  floor?: number,
): { top: number; left: number } {
  const below = Math.max(anchor.bottom + gap, floor ?? Number.NEGATIVE_INFINITY);
  const fitsBelow = below + panel.height <= viewport.height - margin;
  const above = anchor.top - gap - panel.height;
  const top = fitsBelow || floor !== undefined || above < margin ? below : above;
  const wanted = align === 'end' ? anchor.right - panel.width : anchor.left;
  const left = Math.max(margin, Math.min(wanted, viewport.width - panel.width - margin));
  // A panel that fits neither above nor below (a long list at a large text size, a landscape phone) slides up until its foot is on the screen, over its trigger if it must: a fixed panel
  // that hangs below the screen cannot be scrolled to, and its last rows and buttons would be out of reach.
  // Whole pixels: a trigger on a half pixel (a centred container in a window whose width is odd, the browser's own scrollbar) put the panel there too, and a 1 px border on a half pixel is drawn as a
  // blurred 2 px grey edge that does not meet the corner arcs (found on the account menu, Owner 2026-10-26).
  // Under a bar (`floor`) the panel never rises above the bar's edge: `Popover` caps its height to the room left below the bar (`--ls-popover-room`), so the foot-on-screen rule above never needs to.
  return {
    top: Math.round(
      Math.max(floor ?? margin, margin, Math.min(top, viewport.height - margin - panel.height)),
    ),
    left: Math.round(left),
  };
}

/** Extra time, past the animation's own length, before a panel whose `animationend` never fires is removed. */
const EXIT_SLACK_MS = 60;

/** A computed `animation-duration` ("0.18s", "180ms", or a list) as milliseconds: the longest entry. */
export function exitDuration(value: string): number {
  return value.split(',').reduce((longest, part) => {
    const text = part.trim();
    const number = Number.parseFloat(text);
    if (Number.isNaN(number)) return longest;
    return Math.max(longest, text.endsWith('ms') ? number : number * 1000);
  }, 0);
}

/**
 * Where a fixed panel's coordinates start: the screen's corner, unless an ancestor is transformed (then that ancestor's box: the shrinking site header). A throwaway fixed probe next to the panel reports it.
 * The probe is put in BEFORE the other reads of a placement and read AFTER them, so the one layout those reads force also places the probe: it costs no layout of its own (measured 2026-10-26: a probe added and
 * read on its own forced a 16 ms layout of the products page, twice per opening). Reading the ancestors' computed styles instead was tried and rejected: whether an element holds fixed children depends on the engine
 * (a query container does not in Chromium), and a wrong guess puts the panel off screen.
 */
function addOriginProbe(panel: HTMLElement): HTMLElement | null {
  const parent = panel.parentElement;
  if (!parent) return null;
  const probe = document.createElement('span');
  probe.style.position = 'fixed';
  probe.style.top = '0';
  probe.style.left = '0';
  probe.style.width = '0';
  probe.style.height = '0';
  probe.style.visibility = 'hidden';
  parent.appendChild(probe);
  return probe;
}

function readOriginProbe(probe: HTMLElement | null): { x: number; y: number } {
  if (!probe) return { x: 0, y: 0 };
  const box = probe.getBoundingClientRect();
  probe.remove();
  return { x: box.left, y: box.top };
}

/**
 * A floating panel anchored to an element. It closes on Escape and on a press outside, and follows
 * its anchor while the page scrolls or resizes. Focus handling stays with the owner (Menu, pickers).
 */
export function Popover({
  open,
  onClose,
  anchorRef,
  align = 'end',
  role,
  id,
  label,
  className,
  children,
  onKeyDown,
  ref,
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  align?: 'start' | 'end' | undefined;
  role?: string | undefined;
  id?: string | undefined;
  /** Accessible name of the panel (for `role="dialog"`). */
  label?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
  onKeyDown?: ((event: ReactKeyboardEvent<HTMLDivElement>) => void) | undefined;
  ref?: RefObject<HTMLDivElement | null> | undefined;
}) {
  const ownRef = useRef<HTMLDivElement | null>(null);
  const panelRef = ref ?? ownRef;
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' });
  // The panel stays in the page while its exit animation runs (site.css), then is removed. Without an animation (the
  // staff area, reduced motion, tests) it is removed at once.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  // On the public site the panel's coming and going is a reversible GSAP presence (see the effect after the placement below). Any other place (the staff screens, GSAP not loaded yet, motion off) keeps the
  // stylesheet's own animation, which is what this effect waits for before it removes a closed panel.
  const presence = useRef<{ panel: HTMLElement; control: Presence } | null>(null);

  useLayoutEffect(() => {
    if (open || !mounted || presence.current) return undefined;
    const panel = panelRef.current;
    const computed = panel ? getComputedStyle(panel) : null;
    const ms =
      computed && computed.animationName !== 'none' ? exitDuration(computed.animationDuration) : 0;
    if (!panel || ms <= 0) {
      setMounted(false);
      return undefined;
    }
    const done = () => setMounted(false);
    panel.addEventListener('animationend', done);
    const timer = window.setTimeout(done, ms + EXIT_SLACK_MS);
    return () => {
      panel.removeEventListener('animationend', done);
      window.clearTimeout(timer);
    };
  }, [open, mounted, panelRef]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    // Every read first (anchor box, panel size, the containing block's origin), then the writes: one layout per call
    // (rbp js-batch-dom-css).
    // The containing block's origin is read once per opening: the second placement in the same synchronous pass finds the same answer, and reading it again (a probe element, then a layout) only costs a layout.
    let originNow: { x: number; y: number } | null = null;
    const measure = (reuse = false): CSSProperties | null => {
      const anchor = anchorRef.current;
      if (!anchor || !panel) return null;
      const probe = reuse && originNow ? null : addOriginProbe(panel);
      // HIG C62: no popover at phone width; the panel becomes a bottom sheet (full width, at the bottom edge). The class is
      // written first so the size read below is the sheet's.
      const sheet =
        typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches;
      panel.classList.toggle('ls-popover-sheet', sheet);
      const anchorBox = anchor.getBoundingClientRect();
      // A panel under a bar is as tall as the room left below the bar and scrolls inside itself beyond that (a low window): the height cap is written before the size is read.
      const edge = sheet ? null : anchor.closest('[data-popover-edge]');
      // The floor is the bar's DRAWN lower edge: a bar that marks the layer it draws (`data-popover-edge-line`, the customer header's surface, scaled while the bar shrinks or grows) is read through it, so
      // the panel stays flush in the frames of that change too; at rest the layer is exactly the bar's box.
      const line = edge?.querySelector('[data-popover-edge-line]') ?? edge;
      const floor = line ? line.getBoundingClientRect().bottom + EDGE_GAP : undefined;
      if (floor !== undefined) {
        const room = `${String(Math.max(0, Math.floor(window.innerHeight - floor - EDGE_MARGIN)))}px`;
        if (panel.style.getPropertyValue('--ls-popover-room') !== room) {
          panel.style.setProperty('--ls-popover-room', room);
        }
      }
      const size = { width: panel.offsetWidth, height: panel.offsetHeight };
      // A transformed ancestor (the shrinking site header) becomes the containing block of a fixed panel: measure where
      // its origin is and place relative to it. With no such ancestor the origin is 0, 0.
      const origin = reuse && originNow ? originNow : (originNow = readOriginProbe(probe));
      if (sheet) {
        return {
          top: window.innerHeight - size.height - origin.y,
          left: -origin.x,
          transformOrigin: '50% 100%',
        };
      }
      const position = placePanel(
        anchorBox,
        size,
        { width: window.innerWidth, height: window.innerHeight },
        align,
        undefined,
        undefined,
        floor,
      );
      const fromBelow = position.top >= anchorBox.bottom;
      return {
        top: position.top - origin.y,
        left: position.left - origin.x,
        // The panel opens and closes from the trigger: its scale origin is the middle of the trigger's edge.
        transformOrigin: `${(anchorBox.left + anchorBox.right) / 2 - position.left}px ${
          fromBelow ? 0 : size.height
        }px`,
      };
    };
    // The first placement goes through React (before paint); while the page scrolls or resizes the panel follows its anchor
    // once per frame, written straight to the panel, so neither the panel nor its children re-render per scroll event
    // (rbp rerender-use-ref-transient-values).
    let first = measure();
    if (first && panel) {
      // A panel with a height cap gets a scrollbar of its own, which widens it once it has its place: put it there, then place it again from its final size (the right edge stays the trigger's).
      panel.style.top = `${String(first.top)}px`;
      panel.style.left = `${String(first.left)}px`;
      first = measure(true) ?? first;
    }
    if (first) setStyle(first);
    let frame = 0;
    let quiet = 0;
    let lastTop = Number.NaN;
    const follow = () => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = measure();
        if (!next || !panel) return;
        panel.style.top = `${String(next.top)}px`;
        panel.style.left = `${String(next.left)}px`;
        panel.style.transformOrigin = String(next.transformOrigin);
        // A bar that changes height by a transition (the customer header shrinking when the page scrolls under it) moves the panel's floor on the frames AFTER the scroll event: the panel keeps following until it
        // has stood still for a few frames, so it never stays at the bar's old lower edge (a 16 px gap found with the account menu open while the page scrolled).
        const top = Number(next.top);
        quiet = top === lastTop ? quiet + 1 : 0;
        lastTop = top;
        if (quiet < SETTLE_FRAMES && anchorRef.current?.closest('[data-popover-edge]')) follow();
      });
    };
    const trigger = () => {
      quiet = 0;
      follow();
    };
    window.addEventListener('resize', trigger, { passive: true });
    window.addEventListener('scroll', trigger, { capture: true, passive: true });
    // A bar whose drawn edge is moved by a tween (the customer header's shrink, `EDGE_MOVE_EVENT` on every tick) is followed IN that tick, after the tween has written its transforms: a panel placed in its own
    // animation frame read the edge of the frame before and stood up to 5 px below it while the bar shrank (painted frames, 1440 px, 2026-11-30; 2.5 px with the old height transition).
    const edgeBar = anchorRef.current?.closest('[data-popover-edge]') ?? null;
    const onEdgeMove = () => {
      const next = measure(true);
      if (!next || !panel) return;
      panel.style.top = `${String(next.top)}px`;
      panel.style.left = `${String(next.left)}px`;
      panel.style.transformOrigin = String(next.transformOrigin);
    };
    edgeBar?.addEventListener(EDGE_MOVE_EVENT, onEdgeMove);
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      window.removeEventListener('resize', trigger);
      window.removeEventListener('scroll', trigger, true);
      edgeBar?.removeEventListener(EDGE_MOVE_EVENT, onEdgeMove);
    };
  }, [open, align, anchorRef, panelRef]);

  // Presence (presence.ts), after the placement so the panel's size, its sheet class and its origin are final: opening in the middle of a closing, or the reverse, goes on from the state the panel is in.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || !inCustomerSite(panel)) return undefined;
    if (presence.current && presence.current.panel !== panel) {
      presence.current.control.kill();
      presence.current = null;
    }
    if (open) {
      if (!presence.current) {
        const control = panelPresence(panel);
        if (control) presence.current = { panel, control };
      }
      if (presence.current) {
        panel.setAttribute(PRESENCE_ATTRIBUTE, 'gsap');
        presence.current.control.show();
      }
    } else if (presence.current) {
      const current = presence.current;
      current.control.hide(() => {
        if (presence.current !== current) return;
        // The panel is closed (faded out): it keeps that look until it is removed, instead of being put back whole for the frame before React unmounts it.
        current.control.kill(true);
        presence.current = null;
        setMounted(false);
      });
    }
    return undefined;
  }, [open, mounted, panelRef]);
  useLayoutEffect(
    () => () => {
      presence.current?.control.kill();
      presence.current = null;
    },
    [],
  );

  // The latest onClose, read by the document listeners: callers pass inline closures, and the listeners stay attached once per
  // opening instead of being removed and added again on every render (rbp advanced-event-handler-refs).
  const closeRef = useRef(onClose);
  useLayoutEffect(() => {
    closeRef.current = onClose;
  });

  // The phone's bottom sheet is a modal surface in all but name (customer site, Owner 2026-10-27): while it is open the page behind is inert and does not scroll, so a press beside the sheet can only dismiss it.
  // The trigger stays live (the focus comes back to it). It was found by pressing a product card above an open sheet: the sheet closed AND the card opened, and the page behind scrolled under the sheet.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    if (!panel || !inCustomerSite(panel) || !panel.classList.contains('ls-popover-sheet')) {
      return undefined;
    }
    const free = inertBackground(panel, document.body, [anchorRef.current]);
    const unlock = lockScroll();
    panel.setAttribute('aria-modal', 'true');
    return () => {
      panel.removeAttribute('aria-modal');
      free();
      unlock();
    };
  }, [open, anchorRef, panelRef]);

  useEffect(() => {
    if (!open) return undefined;
    const customer = () => (panelRef.current ? inCustomerSite(panelRef.current) : false);
    const sheet = () => panelRef.current?.classList.contains('ls-popover-sheet') ?? false;
    const outside = (target: Node | null) =>
      !target || !(panelRef.current?.contains(target) || anchorRef.current?.contains(target));
    let swallowTimer = 0;
    // A floating panel is dismissed by a press outside it, and that press must not also do what lies under it (a native select does not): on the customer site the click that ends the same gesture is swallowed
    // once. On a sheet the press itself is ignored and the click closes it (below), so both ends of the gesture land on the sheet's own cover.
    const swallowNextClick = () => {
      const stop = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        done();
      };
      const done = () => {
        window.clearTimeout(swallowTimer);
        document.removeEventListener('click', stop, true);
      };
      document.addEventListener('click', stop, true);
      swallowTimer = window.setTimeout(done, 800);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!outside(event.target as Node | null)) return;
      if (customer()) {
        if (sheet()) return;
        swallowNextClick();
      }
      closeRef.current();
    };
    const onClick = (event: MouseEvent) => {
      if (!customer() || !sheet() || !outside(event.target as Node | null)) return;
      event.preventDefault();
      event.stopPropagation();
      closeRef.current();
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      closeRef.current();
      // preventScroll: the trigger may sit in the sticky header, and focusing it scrolls the page back to the header's place in the flow (a page scrolled 300 px jumped to 48 on Escape).
      anchorRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onEscape);
    return () => {
      window.clearTimeout(swallowTimer);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open, anchorRef, panelRef]);

  if (!open && !mounted) return null;
  return (
    <div
      ref={panelRef}
      id={id}
      role={role}
      aria-label={label}
      className={cx('ls-popover', className)}
      style={style}
      data-state={open ? 'open' : 'closed'}
      inert={open ? undefined : true}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}
