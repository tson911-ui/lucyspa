'use client';

import { SiteHeader, SiteNav, type SiteLinkComponent } from '@lucy-spa/ui';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { getSiteText } from '../../i18n/site';
import type { Locale } from '../../i18n/locales';
import { headerNavItems, otherLocalePath } from '../../lib/site-nav';
import { CartLink } from '../shop/cart-link';
import { PublicAccountMenu } from './account-menu';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { useSiteSession } from './site-session';

// The parts of the site chrome that depend on the current page (current menu entry, the other language's URL).

/**
 * The menus' router link. `prefetch` loads the whole page (not only up to its loading skeleton) as soon as the link is
 * on screen, so a click shows the page at once. Production only; the pages are public and cached, so this is cheap.
 */
const PrefetchLink: SiteLinkComponent = ({ children, ...rest }) => (
  <Link prefetch transitionTypes={NAV_TRANSITION} {...rest}>
    {children}
  </Link>
);

/** The site header: the same white sticky bar (menu, centred wordmark, end tools) on every public and member page. */
export function PublicSiteHeader(slots: {
  brand: ReactNode;
  nav: ReactNode;
  lang: ReactNode;
  tools: ReactNode;
  menu: ReactNode;
}) {
  // The path is the surface's route key: the header is read again in the commit of every new page (Owner, 2026-10-29; the glass state follows the scroll position the new page was put at).
  const pathname = usePathname();
  return <SiteHeader {...slots} routeKey={pathname} />;
}

/** The menu at the start of the bar: Dịch vụ and Mỹ phẩm (the wordmark leads home; Lịch hẹn and Hóa đơn are entries of the account menu). */
export function PublicNav({
  locale,
  hasProducts = true,
}: {
  locale: Locale;
  /** False while no product is published: the Mỹ phẩm entry is then left out. */
  hasProducts?: boolean;
}) {
  const text = getSiteText(locale);
  const pathname = usePathname();
  const { signedIn } = useSiteSession();
  return (
    <SiteNav
      label={text.nav.menu}
      items={headerNavItems(locale, pathname, text.nav, signedIn, hasProducts)}
      LinkComponent={PrefetchLink}
    />
  );
}

/**
 * The other language's link. The visible code is part of the accessible name ("English (EN)", WIG label in name) and neither is
 * machine-translated. The query (list filters, page, booking step) is kept, so switching language stays on the same view.
 */
function LanguageLink({ locale, search }: { locale: Locale; search: string }) {
  const text = getSiteText(locale);
  const pathname = usePathname();
  const other = locale === 'vi' ? 'en' : 'vi';
  const code = other.toUpperCase();
  const link = (
    <Link
      className="ls-site-tool"
      // The whole other-language page is loaded as soon as the link is on screen, like the menus' links (`PrefetchLink`): without it a click fetched the page after the press and the
      // route's loading skeleton painted between the two languages (home, lists, account, booking: a flash found by a frame trace, Owner 2026-10-26). No transition type: the page is
      // replaced as soon as it is there, with no fade added to cover a wait.
      prefetch
      href={`${otherLocalePath(pathname, locale)}${search ? `?${search}` : ''}`}
      hrefLang={other}
      lang={other}
      translate="no"
      aria-label={`${text.header.switchLanguage} (${code})`}
    >
      {code}
    </Link>
  );
  const current = (
    <span className="ls-site-lang-current" lang={locale} translate="no" aria-current="true">
      {locale.toUpperCase()}
    </span>
  );
  // Both codes are drawn in ONE fixed order, "EN | VI" (the new header, Owner 2026-10-21): the current one is plain text, the other one is the link.
  return (
    <span className="ls-site-lang">
      {locale === 'en' ? current : link}
      <span className="ls-site-lang-sep" aria-hidden="true" />
      {locale === 'en' ? link : current}
    </span>
  );
}

function LanguageLinkWithQuery({ locale }: { locale: Locale }) {
  // Outside the app router (unit tests) there is no search-params context and the hook returns null.
  const params = useSearchParams() as URLSearchParams | null;
  return <LanguageLink locale={locale} search={params?.toString() ?? ''} />;
}

/** The language switch "EN | VI" of the bar (the new header, Owner 2026-10-21). */
export function PublicLang({ locale }: { locale: Locale }) {
  return (
    // useSearchParams needs a Suspense boundary when a page is prerendered; the fallback is the same link without the query.
    <Suspense fallback={<LanguageLink locale={locale} search="" />}>
      <LanguageLinkWithQuery locale={locale} />
    </Suspense>
  );
}

/**
 * The cart and then the account, the last two tools of the bar (Owner, 2026-11-02, fourteenth pasted message: the cart is the inner tool and the account the outermost, at the end of the
 * bar; it was the account first): round 44 px tools (40 px on a fine pointer). The notification bell is no longer a tool of the bar: it is an entry of the account menu (with the unread
 * count on the account button), at every width.
 */
export function PublicTools({ locale }: { locale: Locale }) {
  return (
    <>
      <CartLink locale={locale} />
      <PublicAccountMenu locale={locale} />
    </>
  );
}
