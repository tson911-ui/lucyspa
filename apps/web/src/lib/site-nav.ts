import type { IconName, SiteNavItem } from '@lucy-spa/ui';
import type { SiteText } from '../i18n/site';

/**
 * The one list behind the header menu, the phone menu (the hamburger's panel) and the footer (Part 2 contract 3.3). A new destination
 * (for example the cosmetics shop in a later phase) is one entry here plus its route and its text; nothing else changes.
 */
export interface SiteNavEntry {
  key: 'home' | 'services' | 'products' | 'book' | 'bookings' | 'invoices' | 'account' | 'contact';
  /** Path after `/{locale}`. */
  path: string;
  /** `exact` matches only the path; `prefix` also its sub-pages. */
  match: 'exact' | 'prefix';
  /** A route that does not exist yet stays out of every menu. */
  enabled: boolean;
  /** Shown only to a signed-in member (the member pages). */
  members: boolean;
  header: boolean;
  menuIcon: IconName | null;
  /** Stays out of every menu while the shop has no published product (the page itself still answers, kindly). */
  needsProducts?: boolean;
  footer: 'discover' | null;
}

export const SITE_NAV: readonly SiteNavEntry[] = [
  {
    key: 'home',
    path: '',
    match: 'exact',
    enabled: true,
    members: false,
    header: false,
    menuIcon: 'home',
    footer: null,
  },
  {
    key: 'services',
    path: '/services',
    match: 'prefix',
    enabled: true,
    members: false,
    header: true,
    menuIcon: 'clipboard',
    footer: 'discover',
  },
  // The cosmetics catalog (Phase 6 P6-6, OQ-P6-27): one menu item for everyone; on a phone only guests get a tab.
  {
    key: 'products',
    path: '/products',
    match: 'prefix',
    enabled: true,
    members: false,
    header: true,
    menuIcon: 'shopping-bag',
    needsProducts: true,
    footer: 'discover',
  },
  // Booking is a stand-alone page outside the account (Owner, 2026-11-02): `/{locale}/booking`. It is not a header menu item (the header has no "Đặt lịch" button any more: the entry points are the
  // hero buttons of the home and the services list, the buttons of the account pages, a service page and the hamburger's panel). The old address `/{locale}/account/book` is a redirect (next.config.ts).
  {
    key: 'book',
    path: '/booking',
    match: 'prefix',
    enabled: true,
    members: false,
    header: false,
    menuIcon: 'calendar-check',
    footer: 'discover',
  },
  {
    key: 'bookings',
    path: '/account/bookings',
    match: 'prefix',
    enabled: true,
    members: true,
    header: false,
    menuIcon: 'calendar',
    footer: null,
  },
  {
    key: 'invoices',
    path: '/account/invoices',
    match: 'prefix',
    enabled: true,
    members: true,
    header: false,
    menuIcon: 'receipt',
    footer: null,
  },
  // The contact page (session 7b): a footer link only (the floating contact button is the way in everywhere else).
  {
    key: 'contact',
    path: '/contact',
    match: 'exact',
    enabled: true,
    members: false,
    header: false,
    menuIcon: null,
    footer: 'discover',
  },
  // The account pages as a whole (overview, sign-in): only the account menu leads there.
  {
    key: 'account',
    path: '/account',
    match: 'prefix',
    enabled: true,
    members: false,
    header: false,
    menuIcon: null,
    footer: null,
  },
];

const hrefOf = (locale: string, entry: SiteNavEntry) => `/${locale}${entry.path}`;

/**
 * Where an "Đặt lịch" entry leads (the phone menu, the hero buttons, the account pages' buttons, a service page). The booking page (`/{locale}/booking`, a stand-alone page outside the account
 * since 2026-11-02) needs a member: for a visitor whose session has been read and is not a member, opening it first drew the page's "checking" skeleton (a page that is not the destination) and then
 * replaced it with the sign-in page, a flash of one frame without View Transitions and about 250 ms with them (Owner 2026-10-28, measured). Such a visitor now goes straight to sign-in, with the booking
 * page as the place to return to: the same address the redirect ended on (`loginHref` of the member area builds it the same way; a test compares the two).
 */
export function bookingHref(locale: string, viaSignIn = false, search = ''): string {
  const query = search.startsWith('?') && search.length > 1 ? search : '';
  const booking = `/${locale}/booking${query}`;
  return viaSignIn ? `/${locale}/account/login?next=${encodeURIComponent(booking)}` : booking;
}

/**
 * Whether an "Đặt lịch" entry goes straight to sign-in: the session has been read and it is neither a member (the booking page is theirs) nor a staff session (the member area
 * answers that with its own notice and a way to sign out). While the read is pending the entry leads to the booking page, whose guard decides.
 */
export function bookingViaSignIn(session: {
  ready: boolean;
  signedIn: boolean;
  staff: boolean;
  /** The last read of the session failed: the answer is unknown (a member may be signed in), so the booking page's own guard decides. */
  failed?: boolean;
}): boolean {
  return session.ready && !session.signedIn && !session.staff && !session.failed;
}

/** The entry whose page `pathname` is (the longest matching path wins); null on a page that is in no menu. */
export function currentNavKey(pathname: string, locale: string): SiteNavEntry['key'] | null {
  const path = pathname.replace(/\/+$/, '');
  let best: SiteNavEntry | null = null;
  for (const entry of SITE_NAV) {
    if (!entry.enabled) continue;
    const href = hrefOf(locale, entry);
    const hit =
      entry.match === 'exact' ? path === href : path === href || path.startsWith(`${href}/`);
    if (hit && (!best || entry.path.length > best.path.length)) best = entry;
  }
  return best?.key ?? null;
}

/**
 * An entry only for signed-in members stays out of the menus of a visitor who is not signed in; the cosmetics entry stays
 * out while the shop has no published product (`hasProducts`; true when that is not known, so a failed read hides nothing).
 */
const shown = (entry: SiteNavEntry, signedIn: boolean, hasProducts: boolean) =>
  entry.enabled && (!entry.members || signedIn) && (!entry.needsProducts || hasProducts);

export function headerNavItems(
  locale: string,
  pathname: string,
  text: SiteText['nav'],
  signedIn = false,
  hasProducts = true,
): SiteNavItem[] {
  const current = currentNavKey(pathname, locale);
  return SITE_NAV.filter((entry) => entry.header && shown(entry, signedIn, hasProducts)).map(
    (entry) => ({
      key: entry.key,
      label: text[entry.key],
      href: hrefOf(locale, entry),
      current: entry.key === current,
    }),
  );
}

/** One entry of the phone's menu (the hamburger's panel). */
export interface MenuItem {
  key: SiteNavEntry['key'];
  label: string;
  href: string;
  icon: IconName;
  current: boolean;
}

/**
 * The phone's menu (below 1024 px; Owner, 2026-10-29, second order; it replaces the bottom tab bar): every entry the bar had, by the session and the role, from the same `SITE_NAV` list and the same `shown` rule as the
 * header menu and the footer. The bar was capped at five tabs, so a member's bar left out the cosmetics entry; a panel has no cap, so a member sees it too (the entry stays out while no product is published). The booking
 * entry reads "Đặt lịch" and is drawn by the caller as a `BookingLink`, which decides where it leads (sign-in first for a visitor whose session was read); its `href` here is the booking page.
 */
export function menuItems(
  locale: string,
  pathname: string,
  text: SiteText['nav'],
  signedIn = false,
  hasProducts = true,
): MenuItem[] {
  const current = currentNavKey(pathname, locale);
  return SITE_NAV.flatMap((entry) =>
    entry.menuIcon && shown(entry, signedIn, hasProducts)
      ? [
          {
            key: entry.key,
            label: entry.key === 'book' ? text.bookNow : text[entry.key],
            href: entry.key === 'book' ? bookingHref(locale) : hrefOf(locale, entry),
            icon: entry.menuIcon,
            current: entry.key === current,
          },
        ]
      : [],
  );
}

export function footerDiscoverItems(locale: string, text: SiteText['nav'], hasProducts = true) {
  return SITE_NAV.filter(
    (entry) => shown(entry, false, hasProducts) && entry.footer === 'discover',
  ).map((entry) => ({
    key: entry.key,
    label: text[entry.key],
    href: hrefOf(locale, entry),
  }));
}

/** The same page in the other language (the path keeps everything after the locale). */
export function otherLocalePath(pathname: string, locale: string): string {
  const other = locale === 'vi' ? 'en' : 'vi';
  return pathname.replace(new RegExp(`^/${locale}(?=/|$)`), `/${other}`);
}
