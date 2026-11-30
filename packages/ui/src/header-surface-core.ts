/**
 * The two states of the customer header's surface (Owner, 2026-10-29; DESIGN.md 18.4 "Header surface"): flat on the page colour at the top, white glass once the page has scrolled under it. Pure rules, so
 * the unit tests pin them and the inline first-paint script and the controller agree.
 */

/** The page must be scrolled at least this far (px) for the glass to appear. */
export const SURFACE_ON_PX = 8;
/** ...and it goes back to flat once the page is within this distance of the top (the two thresholds are apart so a position near them cannot flicker). */
export const SURFACE_OFF_PX = 2;
/** The header counts as stuck when it is at most this far (px) from where it sticks... */
export const STUCK_ON_PX = 0.5;
/** ...and as free again only when it is at least this far from it. */
export const STUCK_OFF_PX = 2.5;
/** After a route change, Back or Forward, or a reload, the surface follows the restored position at once, with no tween, for this long (ms): the scroll is put back in steps after the page is drawn. */
export const SURFACE_QUIET_MS = 1500;

/**
 * The parts of the bar that travel while it shrinks or grows (Owner, 2026-11-30). Only leaves: never the bar (its fixed panels are positioned against it) and never a wrapper that holds a panel (the start zone
 * holds the hamburger's panel, `.ls-menu` the account menu's panel), so a transform in flight never becomes a panel's containing block.
 */
export const SHRINK_PARTS = [
  '.ls-site-nav',
  '.ls-site-menu',
  '.ls-site-lang',
  '.ls-site-cart',
  '.ls-site-account > :not(.ls-menu)',
  '.ls-site-account .ls-menu > :not(.ls-popover)',
].join(', ');
/** The wordmark (moved and scaled) and the surface (scaled from its top edge). */
export const SHRINK_WORD = '.ls-site-brand .ls-logo-text';
export const SHRINK_SURFACE = '.ls-site-header-surface';

/**
 * Whether the glass shows. `scrolled` is the page's scroll position and `gap` is how far the header sits below the place where it sticks (the announcement bar still above it, 0 once it is stuck). The
 * header is flat while the announcement bar is in view, so the glass appears when the bar has scrolled away and the header is the thing that stays.
 */
export function surfaceNext(current: boolean, scrolled: number, gap: number): boolean {
  if (current) return !(scrolled <= SURFACE_OFF_PX || gap >= STUCK_OFF_PX);
  return scrolled >= SURFACE_ON_PX && gap <= STUCK_ON_PX;
}

/** A box as the browser draws it (`getBoundingClientRect`, so a transform in flight is included). */
export interface ShrinkBox {
  left: number;
  top: number;
  height: number;
  width: number;
}

/** How a part of the bar travels while the bar changes size: the surface is scaled from its top edge, a control is moved, the wordmark is moved and scaled about its centre. */
export type ShrinkRole = 'surface' | 'part' | 'word';

/**
 * Where a part starts its trip to its new resting place (`y` in px, `scale` along the role's axis): the inverse of the layout change, so the first frame looks exactly like the last one before it. `x` is held for the
 * whole trip: a transformed box is drawn at its layout position rounded to the whole pixel, while a box at rest is drawn at its fractional position, so without it the word stepped up to half a pixel sideways on the
 * frames it took off and landed (measured on painted frames: 0.65 px at 1440 px; 2026-11-30). `x` puts the fraction back.
 */
export interface ShrinkStart {
  x: number;
  y: number;
  scale: number;
}

/** The fraction a transformed box loses to the pixel grid (its layout position minus the rounded one). */
export function pixelFraction(left: number): number {
  return left - Math.round(left);
}

/** Below these the part is already where it rests (a large text size, where the bar keeps its own height; a bar that is not sticky): nothing to tween. */
const STILL_PX = 0.25;
const STILL_SCALE = 0.002;

/**
 * The transform shrink (Owner, 2026-11-30, choice 1 of the scroll-smoothness report): the bar's height, margin and wordmark size change in one layout with the attribute, and the visible parts travel from
 * where they were drawn (`first`, read before the change, a tween in flight included) to their new place (`last`) by transform alone, so no frame of the 300 ms lays the page out again. Null when nothing moves.
 */
export function shrinkStart(
  role: ShrinkRole,
  first: ShrinkBox,
  last: ShrinkBox,
): ShrinkStart | null {
  if (last.height <= 0 || last.width <= 0) return null;
  if (role === 'surface') {
    const scale = first.height / last.height;
    return Math.abs(scale - 1) < STILL_SCALE ? null : { x: 0, y: 0, scale };
  }
  const y = first.top + first.height / 2 - (last.top + last.height / 2);
  const scale = role === 'word' ? first.width / last.width : 1;
  return Math.abs(y) < STILL_PX && Math.abs(scale - 1) < STILL_SCALE
    ? null
    : { x: pixelFraction(last.left), y, scale };
}
