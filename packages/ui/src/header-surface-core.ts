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
 * Whether the glass shows. `scrolled` is the page's scroll position and `gap` is how far the header sits below the place where it sticks (the announcement bar still above it, 0 once it is stuck). The
 * header is flat while the announcement bar is in view, so the glass appears when the bar has scrolled away and the header is the thing that stays.
 */
export function surfaceNext(current: boolean, scrolled: number, gap: number): boolean {
  if (current) return !(scrolled <= SURFACE_OFF_PX || gap >= STUCK_OFF_PX);
  return scrolled >= SURFACE_ON_PX && gap <= STUCK_ON_PX;
}
