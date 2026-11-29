'use client';

import { useEffect } from 'react';
import { MOTION_KILLED, warmMotion } from './motion';
import { primePresence } from './presence';
import { resolveMotionState } from './motion-core';
import { readMotionEnvironment } from './reveal-core';
import { useSeasonFx } from './season-particles';

/**
 * The one gate for motion (Part 2 contract 7, DESIGN.md 11.5): `data-ls-motion` on the document is `full` unless something says
 * otherwise, and `reduced` means no tween at all, in the customer and the staff screens alike. It says `reduced` for: reduced motion,
 * data saver, a low-memory device, the visitor's `ls-fx=off` switch (the same switch that stops the seasonal particles), the
 * staff-wide motion setting, and the build-time kill flag. The stylesheet reads it for the hero parallax, and the GSAP wrapper
 * (`motion.ts`) watches it, so flipping a switch while a page is open takes effect at once.
 *
 * `staffSetting` is the staff-wide motion setting, stubbed: the staff shells will pass the real value when groups 2 and 3 add the
 * setting; until then it is always `on`.
 */
export function MotionGate({
  staffSetting = 'on',
  warm = false,
}: {
  staffSetting?: 'on' | 'off' | undefined;
  /** The public site: load GSAP while the browser is idle so menus, dialogs and groups find it ready (the staff screens leave it to the pages that need it). */
  warm?: boolean | undefined;
}) {
  const { enabled: effectsEnabled } = useSeasonFx();
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      root.dataset['lsMotion'] = resolveMotionState({
        environment: readMotionEnvironment(),
        effectsEnabled,
        staffSetting,
        killed: MOTION_KILLED,
      });
    };
    apply();
    // A visitor can turn reduced motion on while the page is open.
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    query.addEventListener?.('change', apply);
    return () => {
      query.removeEventListener?.('change', apply);
      delete root.dataset['lsMotion'];
    };
  }, [effectsEnabled, staffSetting]);
  useEffect(() => {
    if (!warm) return undefined;
    warmMotion();
    // The tokens a panel's opening needs are read now, while idle, so the click that opens it forces no style recalculation.
    const idle = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(primePresence, { timeout: 2500 });
      } else {
        primePresence();
      }
    }, 600);
    return () => window.clearTimeout(idle);
  }, [warm]);
  return null;
}
