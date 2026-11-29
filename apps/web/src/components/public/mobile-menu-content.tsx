'use client';

import { Icon, MobileMenu } from '@lucy-spa/ui';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type MouseEvent } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { menuItems, otherLocalePath } from '../../lib/site-nav';
import { BookingLink, useBookingEntry } from './booking-link';
import { useSiteSession } from './site-session';

/** A press that is the page's own to follow (the main button, no modifier): a press with Ctrl, Shift, Alt, Meta or another button is the browser's (a new tab) and leaves the panel open. */
const plain = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * The two languages in the panel (Owner, 2026-10-29): "Tiếng Việt" and "English", the current one marked (`aria-current`, burgundy with white words) and the other the link to the same page in the other language, with its
 * query kept (list filters, page, booking step) as the header's switch does (`otherLocalePath`).
 */
function MenuLanguageLinks({
  locale,
  pathname,
  search,
  onPress,
}: {
  locale: Locale;
  pathname: string;
  search: string;
  onPress: () => void;
}) {
  const text = getSiteText(locale);
  const other: Locale = locale === 'vi' ? 'en' : 'vi';
  const names = { vi: text.header.languageVi, en: text.header.languageEn } as const;
  return (
    <div className="ls-mm-langs">
      {(['vi', 'en'] as const).map((code) =>
        code === locale ? (
          <span
            key={code}
            className="ls-mm-lang-item"
            lang={code}
            translate="no"
            aria-current="true"
          >
            {names[code]}
          </span>
        ) : (
          <Link
            key={code}
            className="ls-mm-lang-item"
            // Prefetched like the header's switch, so the press shows the other language's page at once (no skeleton between the two); no transition type: the page is replaced as soon as it is there.
            prefetch
            href={`${otherLocalePath(pathname, locale)}${search ? `?${search}` : ''}`}
            hrefLang={other}
            lang={other}
            translate="no"
            onClick={(event) => {
              if (plain(event)) onPress();
            }}
          >
            {names[code]}
          </Link>
        ),
      )}
    </div>
  );
}

function MenuLanguageWithQuery({ locale, onPress }: { locale: Locale; onPress: () => void }) {
  const pathname = usePathname();
  // Outside the app router (unit tests) there is no search-params context and the hook returns null.
  const params = useSearchParams() as URLSearchParams | null;
  return (
    <MenuLanguageLinks
      locale={locale}
      pathname={pathname}
      search={params?.toString() ?? ''}
      onPress={onPress}
    />
  );
}

/**
 * The panel's links exist only while it is open, so on their own they are not prefetched: a cold press on a slow link then showed the next page's loading skeleton (the bottom bar's links were always drawn, and so always
 * prefetched; `router.prefetch` is only the "auto" prefetch, not the full one a `prefetch` link makes, and did not remove it). So the destinations (the booking entry's own address included, and the other language's page) are
 * also drawn as links that nobody can reach (`inert`, hidden from assistive technology, one transparent pixel, only below 1024 px): the router prefetches them as it prefetched the bar's.
 */
function MenuPrefetch({ hrefs, language }: { hrefs: readonly string[]; language: string }) {
  return (
    <span className="ls-mm-prefetch" aria-hidden="true" inert>
      {hrefs.map((href) => (
        <Link key={href} href={href} prefetch tabIndex={-1} />
      ))}
      <Link href={language} prefetch tabIndex={-1} />
    </span>
  );
}

/**
 * Drawn while the panel is open: the destinations are asked for once more, so a prefetch that failed earlier (a dropped request, an offline moment) gets another try while the visitor reads the menu.
 * (Owner, 2026-10-30, third order: the press must not rely on the first prefetch alone. A route that was never prefetched and never visited still draws its loading page, as on every link of the site.)
 */
function MenuReprefetch({ hrefs }: { hrefs: readonly string[] }) {
  const router = useRouter();
  const key = hrefs.join(' ');
  useEffect(() => {
    for (const href of key.split(' ')) router.prefetch(href);
  }, [key, router]);
  return null;
}

/** The prefetch of the other language's page, with the page's query kept (the same address as the panel's language link). */
function MenuPrefetchWithQuery({
  locale,
  pathname,
  hrefs,
}: {
  locale: Locale;
  pathname: string;
  hrefs: readonly string[];
}) {
  // Outside the app router (unit tests) there is no search-params context and the hook returns null.
  const params = useSearchParams() as URLSearchParams | null;
  const search = params?.toString() ?? '';
  return (
    <MenuPrefetch
      hrefs={hrefs}
      language={`${otherLocalePath(pathname, locale)}${search ? `?${search}` : ''}`}
    />
  );
}

/**
 * The phone's menu (below 1024 px; Owner, 2026-10-29, second order): the entries the bottom tab bar used to have, from the one list behind the menus (`menuItems`, by the session and the role: the booking entry leads where the
 * header's button leads, a member also has "Lịch hẹn" and "Hóa đơn"), then the language. The current page is marked. The booking entry is a `BookingLink` like every other "Đặt lịch" of the site (sign-in first for a visitor
 * whose session was read, a wait before the first answer); every other entry is a prefetched router link with the page transition. A press closes the panel; the panel also closes when the page changes.
 */
export function PublicMobileMenu({
  locale,
  hasProducts = true,
}: {
  locale: Locale;
  /** False while no product is published: the cosmetics entry is left out, as in every other menu. */
  hasProducts?: boolean;
}) {
  const text = getSiteText(locale);
  const pathname = usePathname();
  const { signedIn } = useSiteSession();
  const items = menuItems(locale, pathname, text.nav, signedIn, hasProducts);
  const booking = useBookingEntry(locale).href;
  const destinations = items.map((item) => (item.key === 'book' ? booking : item.href));
  return (
    <>
      <Suspense fallback={null}>
        <MenuPrefetchWithQuery locale={locale} pathname={pathname} hrefs={destinations} />
      </Suspense>
      <MobileMenu title={text.header.menu} closeLabel={text.header.menuClose} routeKey={pathname}>
        {(close) => (
          <>
            <MenuReprefetch hrefs={destinations} />
            <nav aria-label={text.nav.menu}>
              <ul className="ls-mm-list">
                {items.map((item) => {
                  const inside = (
                    <>
                      <Icon name={item.icon} size={20} aria-hidden="true" />
                      <span>{item.label}</span>
                    </>
                  );
                  return (
                    <li key={item.key}>
                      {item.key === 'book' ? (
                        <BookingLink
                          locale={locale}
                          prefetch
                          className="ls-mm-link"
                          aria-current={item.current ? 'page' : undefined}
                          onNavigate={close}
                        >
                          {inside}
                        </BookingLink>
                      ) : (
                        <Link
                          className="ls-mm-link"
                          href={item.href}
                          prefetch
                          transitionTypes={NAV_TRANSITION}
                          aria-current={item.current ? 'page' : undefined}
                          onClick={(event) => {
                            if (plain(event)) close();
                          }}
                        >
                          {inside}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="ls-mm-lang" role="group" aria-labelledby="ls-mm-lang-title">
              <p className="ls-mm-lang-title" id="ls-mm-lang-title">
                {text.header.language}
              </p>
              {/* useSearchParams needs a Suspense boundary when a page is prerendered; the fallback is the same switch without the query. */}
              <Suspense
                fallback={
                  <MenuLanguageLinks
                    locale={locale}
                    pathname={pathname}
                    search=""
                    onPress={close}
                  />
                }
              >
                <MenuLanguageWithQuery locale={locale} onPress={close} />
              </Suspense>
            </div>
          </>
        )}
      </MobileMenu>
    </>
  );
}
