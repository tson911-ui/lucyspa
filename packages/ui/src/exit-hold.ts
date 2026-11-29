'use client';

import { useEffect, useRef, useState } from 'react';

/** How long a closed dialog is kept in the page so it can leave (the dialog's own exit is `--ls-dur-fast`, 150 ms, and it falls back to nothing when motion is off). */
export const EXIT_HOLD_MS = 260;

/**
 * Keeps what a conditionally shown surface needs for its exit (Owner, 2026-10-26, motion system). A page that draws a dialog with `{asking ? <ConfirmDialog /> : null}` removes it the instant `asking` goes
 * false, so it can never fade out. With `const held = useExitHold(asking)` and `{held ? <ConfirmDialog open={Boolean(asking)} ... /> : null}` the dialog stays in the page, inert, for the length of its exit and
 * is then removed. Returns the value while it is set, then the last set value for `EXIT_HOLD_MS`, then null. Nothing but the last value is remembered, nothing runs when it never changes, and the timer is
 * cleared when the value comes back or the component goes.
 */
export function useExitHold<T>(
  value: T | null | false | undefined,
  holdMs = EXIT_HOLD_MS,
): T | null {
  const last = useRef<T | null>(null);
  const [, setTick] = useState(0);
  if (value) last.current = value;
  const set = Boolean(value);
  useEffect(() => {
    if (set) return undefined;
    const timer = window.setTimeout(() => {
      last.current = null;
      setTick((tick) => tick + 1);
    }, holdMs);
    return () => window.clearTimeout(timer);
  }, [set, holdMs]);
  return value ? value : last.current;
}
