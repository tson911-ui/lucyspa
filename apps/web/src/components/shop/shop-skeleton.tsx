import type { ReactNode } from 'react';

/**
 * What a shop screen shows while its data loads: flat blocks of the same size as the real cards (so nothing jumps when the content arrives),
 * one status line for readers, and a soft appearance that waits a moment first (a fast answer never flashes a placeholder). No looping shimmer.
 * The page's h1 stays real above it (ShopScreen).
 */
export function ShopSkeleton({
  kind,
  label,
}: {
  kind: 'cart' | 'checkout' | 'order';
  label: ReactNode;
}) {
  return (
    <div className="ls-sh-skel" role="status" aria-busy="true" data-kind={kind}>
      <span className="ls-visually-hidden">{label}</span>
      <div className="ls-sh-layout" aria-hidden="true">
        <div className="ls-sh-card ls-sh-skel-main">
          <span className="ls-sh-skel-bar" data-size="title" />
          <span className="ls-sh-skel-row" />
          <span className="ls-sh-skel-row" />
          {kind === 'checkout' ? <span className="ls-sh-skel-row" /> : null}
        </div>
        <div className="ls-sh-card ls-sh-skel-side">
          <span className="ls-sh-skel-bar" data-size="title" />
          <span className="ls-sh-skel-bar" />
          <span className="ls-sh-skel-bar" />
          <span className="ls-sh-skel-button" />
        </div>
      </div>
    </div>
  );
}
