'use client';

import { forwardRef, type ImgHTMLAttributes } from 'react';

const noop = () => undefined;

/**
 * The customer site's content picture. Plain `<img>` with one difference: it has an `onLoad`.
 *
 * Why: React 19 (react-dom 19.3.0, `maySuspendCommit`) holds the commit of a route change until every new `<img>` that has a `src`, no `onLoad` and no `loading="lazy"` is
 * decoded (the in-view ones for up to 500 ms). The route's `loading.tsx` is a boundary that is new on every route change, so the page cannot stay on the previous screen:
 * the boundary drew its skeleton, the View Transition cross-faded the old page into that skeleton, and the real page replaced it when the pictures were there. Measured on the
 * bottom tab bar (Owner 2026-10-28): holding the pictures 300 / 800 / 2000 ms held the skeleton to 850 to 950 ms, blocking them gave a skeleton on 16 of 16 taps, and with the
 * pictures not holding the commit none of the Trang chủ, Dịch vụ and Mỹ phẩm taps showed one (cold, warm, held, blocked). With this component the page is committed at once and each
 * picture is drawn into its own frame (width, height and the slot's ratio are always set, so nothing moves) as soon as it is decoded.
 *
 * This is the condition of that React version's source, not a documented API: `images-no-commit-hold.test.ts` reads it and fails if React changes it, and it fails when a
 * customer file draws a bare `<img>` that is neither lazy nor routed through here. A picture that is `loading="lazy"` is not held and needs nothing.
 */
export const PageImg = forwardRef<HTMLImageElement, ImgHTMLAttributes<HTMLImageElement>>(
  function PageImg({ onLoad, ...rest }, ref) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- the media route already serves sized WebP renditions
      <img ref={ref} onLoad={onLoad ?? noop} {...rest} />
    );
  },
);
