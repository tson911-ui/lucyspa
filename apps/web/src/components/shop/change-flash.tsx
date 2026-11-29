'use client';

import type { ReactNode } from 'react';
import { useChangeCount } from '../../lib/use-change-count';

/**
 * A value that glows softly for a moment when it changes to a new CONFIRMED value (a line total or the subtotal after the server answered):
 * the cue answers a result, never a tap. Nothing glows on the first load; the span is remounted (key) per change so a quick second change
 * replaces the cue instead of stacking one; reduced motion and the effects switch zero the animation (base.css).
 */
export function ChangeFlash({ value, children }: { value: unknown; children: ReactNode }) {
  const changes = useChangeCount(value);
  return (
    <span key={changes} className="ls-flash" data-flash={changes > 0 ? 'true' : undefined}>
      {children}
    </span>
  );
}
