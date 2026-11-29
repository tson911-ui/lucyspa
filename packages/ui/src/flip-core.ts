// The arithmetic of a list that changes its results in place (Owner, 2026-10-26, tenth-order completion pass: the layout move of a filtered or sorted list).
// Pure: the component measures, this decides which cards glide from where, which come in, and which are left alone. Positions are the layout positions in the
// document (sums of `offsetLeft` / `offsetTop`, so a transform in flight or a parent's own settle never enters the numbers) and the viewport is the window.

export interface FlipBox {
  x: number;
  y: number;
  /** The card's height: a tall card that only touches the window still counts as on screen. */
  height: number;
}

export interface FlipView {
  /** The document position of the window's top edge. */
  top: number;
  height: number;
}

export interface FlipMove {
  key: string;
  /** Where the card was minus where it is now: the offset it starts from (and glides back to 0). */
  dx: number;
  dy: number;
}

export interface FlipPlan {
  moves: FlipMove[];
  /** Keys with no earlier place, on screen now: they come in (a short rise and fade). */
  entering: string[];
}

/** A move under this many px is the rounding of the layout read, not a move. */
export const FLIP_MIN_PX = 2;
/** How far beyond the window a card still counts as on screen (a fraction of the window's height). */
export const FLIP_REACH = 0.25;
/** A flight longer than this many window heights is a jump, not a glide (the card is simply at its new place). */
export const FLIP_MAX_FLIGHT = 1.2;

function onScreen(y: number, height: number, view: FlipView): boolean {
  const reach = view.height * FLIP_REACH;
  return y + height > view.top - reach && y < view.top + view.height + reach;
}

/**
 * The plan for one change of a list. A card present in both lists glides when it moved and both its old and new places are on (or near) the window and the flight is
 * short; a card that is new comes in only if it is on screen; cards that left are not drawn any more (nothing is cloned). An empty `before` (the first draw) plans nothing.
 */
export function planFlip(
  before: ReadonlyMap<string, FlipBox>,
  after: ReadonlyMap<string, FlipBox>,
  view: FlipView,
): FlipPlan {
  const plan: FlipPlan = { moves: [], entering: [] };
  if (before.size === 0 || view.height <= 0) return plan;
  for (const [key, now] of after) {
    const was = before.get(key);
    if (!was) {
      if (onScreen(now.y, now.height, view)) plan.entering.push(key);
      continue;
    }
    const dx = was.x - now.x;
    const dy = was.y - now.y;
    if (Math.abs(dx) < FLIP_MIN_PX && Math.abs(dy) < FLIP_MIN_PX) continue;
    if (!onScreen(now.y, now.height, view) || !onScreen(was.y, was.height, view)) continue;
    if (Math.abs(dy) > view.height * FLIP_MAX_FLIGHT) continue;
    plan.moves.push({ key, dx, dy });
  }
  return plan;
}

/** The signature of a list's keys in order: the tracker plans only when it changes. */
export function flipSignature(keys: readonly string[], extra = ''): string {
  return `${extra}|${keys.join(',')}`;
}
