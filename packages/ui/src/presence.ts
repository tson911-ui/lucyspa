'use client';

// Presence of the customer site's floating panels and modals (Owner, 2026-10-26, motion system; DESIGN.md 18.5.1 "Motion system"). One place decides, from the stylesheet's own tokens, how a panel comes and goes:
// the frame fades and settles from a small offset, the entries of a menu follow one stagger step later, a phone sheet rises from its edge, and a quick reversal goes on from the current state (GSAP through
// the one wrapper, `createPresence`). Only the public site's frame (`.ls-site`) takes part: the staff screens keep the stylesheet's own short entry, so POS and admin do not change.
//
// The tokens are read once, while the browser is idle (`primePresence`, called with the GSAP warm-up), never inside the click that opens a panel: reading a computed style right after the panel was placed forces a
// full style recalculation of the page (25 ms on the products page, traced 2026-10-26), and it showed as the first frames of the opening being late.
import { createPresence, presenceReady, type Presence } from './motion';
import { parseCssDurationMs, parseCssLengthPx } from './motion-core';

/** The attribute that tells the stylesheet this surface is driven by GSAP, so its own keyframes (the fallback while GSAP has not loaded) stand down. */
export const PRESENCE_ATTRIBUTE = 'data-motion';

/** The public site's frame: presence is the customer site's, never the staff screens'. */
export const inCustomerSite = (element: Element): boolean => element.closest('.ls-site') !== null;

interface PresenceTokens {
  pop: number;
  slow: number;
  base: number;
  fast: number;
  step: number;
  popShift: number;
  popScale: number;
  revealShift: number;
}

let cached: PresenceTokens | null = null;

function readTokens(frame: Element): PresenceTokens {
  const style = getComputedStyle(frame);
  const read = (name: string) => style.getPropertyValue(name);
  const seconds = (name: string) => parseCssDurationMs(read(name)) / 1000;
  const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return {
    pop: seconds('--ls-dur-pop'),
    slow: seconds('--ls-dur-slow'),
    base: seconds('--ls-dur-base'),
    fast: seconds('--ls-dur-fast'),
    step: seconds('--ls-stagger'),
    popShift: parseCssLengthPx(read('--ls-pop-shift'), root),
    popScale: Number.parseFloat(read('--ls-pop-scale')) || 1,
    revealShift: parseCssLengthPx(read('--ls-reveal-shift'), root),
  };
}

/** Reads the tokens of the public frame now (while idle). The next opening finds them ready. Safe to call again: it only refreshes. */
export function primePresence(): void {
  const frame = document.querySelector('.ls-site');
  if (frame) cached = readTokens(frame);
}

const tokens = (element: Element): PresenceTokens =>
  cached ?? (cached = readTokens(element.closest('.ls-site') ?? element));

/** The entries a menu or a list of options holds: they settle in a moment after the frame. */
const ENTRIES =
  '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], .ls-ps-options > label';

/**
 * A floating panel (the account menu, the bell, a select's list) or, below 640 px, a bottom sheet. The panel fades and settles from `--ls-pop-shift` and `--ls-pop-scale` over `--ls-dur-pop`; the sheet rises
 * from the screen's edge over `--ls-dur-slow`; closing takes 0.7 of the time. Null when GSAP is not ready or motion is off.
 */
export function panelPresence(panel: HTMLElement): Presence | null {
  if (!presenceReady()) return null;
  const t = tokens(panel);
  const entries = [...panel.querySelectorAll<HTMLElement>(ENTRIES)].slice(0, 8);
  if (panel.classList.contains('ls-popover-sheet')) {
    return createPresence({
      targets: [{ element: panel, from: { opacity: 1, y: panel.offsetHeight } }],
      items: entries,
      inSeconds: t.slow,
      outSeconds: t.slow * 0.7,
      stepSeconds: t.step,
    });
  }
  return createPresence({
    targets: [{ element: panel, from: { opacity: 0, y: -t.popShift, scale: t.popScale } }],
    items: entries,
    inSeconds: t.pop,
    outSeconds: t.pop * 0.7,
    stepSeconds: t.step,
  });
}

/**
 * A modal: the backdrop fades over the card's own time and the card settles (a short rise and fade, as MOTION_SPEC.md 5 says); on a phone the card is a bottom sheet and rises from the edge. Closing is the
 * shorter mirror (`--ls-dur-fast`). Null when GSAP is not ready or motion is off.
 */
export function modalPresence(backdrop: HTMLElement, card: HTMLElement): Presence | null {
  if (!presenceReady()) return null;
  const t = tokens(card);
  // Below 640 px a small or medium dialog is a bottom sheet (components.css), and a bottom drawer always is.
  const phone = window.matchMedia?.('(max-width: 639px)').matches ?? false;
  const sheet =
    card.classList.contains('ls-drawer-bottom') ||
    (phone && (card.classList.contains('ls-dialog-sm') || card.classList.contains('ls-dialog-md')));
  const leave = Math.min(t.fast || t.base * 0.6, t.base);
  return createPresence({
    targets: [
      { element: backdrop, from: { opacity: 0 } },
      {
        element: card,
        from: sheet ? { opacity: 1, y: card.offsetHeight } : { opacity: 0, y: t.revealShift },
      },
    ],
    inSeconds: sheet ? t.slow : t.base,
    outSeconds: leave,
    stepSeconds: t.step,
  });
}

/**
 * The phone's menu panel (Owner, 2026-10-29; the hamburger): the scrim fades in while the panel slides in from the left edge over `--ls-dur-slow`, and closing is the shorter mirror (0.7 of it). A reversal
 * goes on from the current position, so pressing the button again in the middle of either never jumps. Transform and opacity only. Null when GSAP is not ready or motion is off (the panel then shows and hides at once).
 */
export function menuPresence(backdrop: HTMLElement, panel: HTMLElement): Presence | null {
  if (!presenceReady()) return null;
  const t = tokens(panel);
  return createPresence({
    targets: [
      { element: backdrop, from: { opacity: 0 } },
      { element: panel, from: { opacity: 1, x: -panel.offsetWidth } },
    ],
    inSeconds: t.slow,
    outSeconds: t.slow * 0.7,
    stepSeconds: t.step,
  });
}
