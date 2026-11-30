'use client';

import type { ReactNode } from 'react';
import { HeaderFit } from './header-fit';
import { HeaderSurface } from './header-surface';

/**
 * The sticky site header of every public and member page (the new header, Owner 2026-10-21, DESIGN.md 18.4). One bar in three zones: the menu at the
 * start (Dịch vụ, Mỹ phẩm), the wordmark in the exact middle of the bar's whole width (three columns `1fr auto 1fr`, so two groups of different widths never push
 * it aside), and at the end the language, the cart and the account, the account outermost (the "Đặt lịch" button left the bar on 2026-11-02; the cart and the account swapped places in the fourteenth pasted message: booking is a stand-alone page reached from the pages' own buttons and the hamburger's panel). It is the only sticky part of the top of a page (the announcement bar
 * above it scrolls away with the page); it never hides and never changes height, so nothing moves. Its surface has two states (Owner, 2026-10-29): flat on the page colour at the top, white
 * glass once the page has scrolled under it, two layers behind the row that `HeaderSurface` fades into each other (`data-scrolled`); no filter or transform is ever set on the bar itself, because its
 * panels are positioned against it. Below 1024 px (Owner, 2026-10-29, second order) the bar is the hamburger at the start, the wordmark in the middle and the cart then the account at the end: the menu, the booking entry and the language are in the hamburger's panel and there is no bottom tab bar.
 */
export function SiteHeader({
  brand,
  nav,
  lang,
  tools,
  menu,
  routeKey,
}: {
  /** The current page, so the surface is read again in the commit that shows a new page (after its scroll position was put in place). */
  routeKey?: string;
  brand: ReactNode;
  /** Dịch vụ and Mỹ phẩm; drawn from 1024 px. */
  nav: ReactNode;
  /** "EN | VI": at the end of the bar from 1024 px; below it the language is in the hamburger's panel. */
  lang: ReactNode;
  /** The cart and the account (the account outermost, at the end of the bar). */
  tools: ReactNode;
  /** The hamburger and its panel (below 1024 px the menu, the language and the booking entry are in it; Owner, 2026-10-29): drawn at the start of the bar, hidden from 1024 px by the stylesheet. */
  menu?: ReactNode;
}) {
  return (
    // `data-scrolled` is set by the inline first-paint script and by `HeaderSurface`, not by React: the server's markup is the top state and hydration must leave the attribute alone.
    <header className="ls-headerbar ls-site-header" data-popover-edge suppressHydrationWarning>
      <div className="ls-headerbar-row ls-container ls-site-header-row">
        <HeaderFit />
        <HeaderSurface routeKey={routeKey} />
        <div className="ls-site-start">
          {menu}
          {nav}
        </div>
        <div className="ls-site-brand">{brand}</div>
        <div className="ls-site-endzone">
          {lang}
          <div className="ls-site-tools">{tools}</div>
        </div>
      </div>
      {/* The two states of the surface (stylesheet: customer-boutique.css "Header surface"): the flat page colour and the white glass. Decoration only. */}
      <span className="ls-site-header-surface" aria-hidden="true" data-popover-edge-line>
        <span data-layer="flat" />
        <span data-layer="glass" />
      </span>
    </header>
  );
}
