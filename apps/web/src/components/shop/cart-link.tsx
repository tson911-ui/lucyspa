'use client';

import { Icon } from '@lucy-spa/ui';
import Link from 'next/link';
import { getShopText } from '../../i18n/online-shop';
import type { Locale } from '../../i18n/locales';
import { fill } from '../../lib/fill';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { useChangeCount } from '../../lib/use-change-count';
import { isOpen, useCartLineCount, useOnlineSales } from './shop-data';

/**
 * The cart in the site header (Phase 6 P6-19), the inner tool of the bar's end group, before the account (Owner, 2026-11-02, fourteenth pasted message; it was after it): the icon is always drawn, at every width, for a visitor who is not signed in
 * and while online ordering is closed too, because the "Đặt lịch" button left the bar and the bar's right group is the language, the account and the cart; it opens the cart page, which sends a
 * visitor who is not signed in to sign-in (and back) and says kindly when online ordering is closed. The number of lines is a badge of a signed-in member's real cart while online ordering is open
 * (never a made-up number: with no read answer, no member or no open ordering there is no badge). A narrow phone draws the cart too (the bag of the phone PNGs); there the bell goes into the
 * account menu instead (see `accountMenuItems`).
 */
export function CartLink({ locale }: { locale: Locale }) {
  const { sales } = useOnlineSales();
  const open = isOpen(sales);
  const count = useCartLineCount(open);
  // The badge pops once when the number of lines really changes (never on the first load).
  const bumps = useChangeCount(count);
  const t = getShopText(locale).header;
  const lines = count ?? 0;
  const label = lines > 0 ? fill(t.cartCount, { count: lines }) : t.cart;
  return (
    <span className="ls-site-cart">
      <Link
        className="ls-site-tool"
        href={`/${locale}/cart`}
        aria-label={label}
        prefetch
        transitionTypes={NAV_TRANSITION}
      >
        {/* The bag is drawn smaller inside its box than the account's figure (ink 13 x 14 px against 15 x 14.8 px at the same 20 px), so it is one step larger than the figure (the header's rules set both sizes and the stroke so the
            two tools are one line weight: `.ls-site-header .ls-site-cart svg` and `.ls-site-account svg`; Owner, 2026-11-02, fourteenth and sixteenth pasted messages). */}
        <Icon name="shopping-bag" size={22} strokeWidth={1.59} />
      </Link>
      {lines > 0 ? (
        <span
          key={bumps}
          className="ls-bell-count"
          data-testid="cart-badge"
          data-bump={bumps > 0 ? 'true' : undefined}
          aria-hidden="true"
        >
          {lines > 99 ? '99+' : lines}
        </span>
      ) : null}
    </span>
  );
}
