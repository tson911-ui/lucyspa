import type { PublicSiteResponse } from '@lucy-spa/contracts';
import { MotionGate, SelectIconScope } from '@lucy-spa/ui';
import { Suspense, type ReactNode } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import {
  fetchHasPublicProducts,
  fetchPublicAnnouncements,
  fetchPublicProducts,
  fetchPublicServices,
  fetchPublicSite,
} from '../../lib/public-site';
import { productsStateOf } from '../../lib/public-products-core';
import { loadSiteDecor, SeasonSiteFrame } from '../season/site-frame';
import { ChromeGate } from './chrome-gate';
import { PublicFooter, PublicHeader } from './site-chrome';
import { SiteAnnouncement } from './site-announcement';
import { SiteScrollManager } from './site-scroll-manager';
import { SiteSessionProvider } from './site-session';

/**
 * The one frame of the customer side (Part 2 contract 3.1): the public pages, the member auth pages and the member
 * area all sit between the same header and footer, with the same phone menu (the hamburger's panel; there is no bottom tab bar since 2026-10-29) and the same seasonal decoration.
 *
 * The season decoration and "has products" are awaited here, together (both remembered for a minute, so usually already there):
 * the header menu and the phone menu hydrate with the rest of the frame. Streamed in their own boundaries, a member's session could
 * resolve before they hydrated, and their signed-in entries then differed from the server's HTML (React #418, member pages only).
 * The footer and the floating contact button, which do not depend on the session, stream behind their own boundary
 * (rbp async-suspense-boundaries) and follow the shop profile.
 */
export async function SitePageFrame({ locale, children }: { locale: Locale; children: ReactNode }) {
  const site = fetchPublicSite(locale);
  // The announcement bar is read here (remembered for 10 seconds): it is in the first paint, so it never pushes the page down later.
  const [decor, hasProducts, announcement] = await Promise.all([
    loadSiteDecor(locale),
    fetchHasPublicProducts(locale),
    fetchPublicAnnouncements(locale),
  ]);
  const text = getSiteText(locale);
  // The announcement bar is above the header in the normal flow of the page (not sticky); the header below it is the only sticky part (DESIGN.md 18.4).
  // The auth pages have no announcement bar, no header and no footer at all (Owner, 2026-10-30 for the footer, 2026-10-31 for the announcement and the header, at every width): `ChromeGate` leaves them out of the document there
  // and draws them everywhere else.
  const header = (
    <ChromeGate>
      <SiteAnnouncement
        items={announcement.items}
        intervalSeconds={announcement.intervalSeconds}
        label={text.header.announcement.label}
        pauseLabel={text.header.announcement.pause}
        playLabel={text.header.announcement.play}
        nextLabel={text.header.announcement.next}
        previousLabel={text.header.announcement.previous}
      />
      <PublicHeader locale={locale} decor={decor} hasProducts={hasProducts} />
    </ChromeGate>
  );
  const footer = (
    <ChromeGate>
      <Suspense fallback={null}>
        <FooterWhenKnown locale={locale} site={site} hasProducts={hasProducts} />
      </Suspense>
    </ChromeGate>
  );
  // The 01-home PNG pair draws no floating contact button (DESIGN.md 18.4): the channels stay on the contact page and as the footer icons, and the
  // ContactWidget component and its settings are untouched.
  const content = children;

  return (
    // data-ui="v2": the DESIGN.md token scope (tokens.css). Every dialog and menu render inside this frame, so
    // none of them needs the attribute of its own; nothing here is portaled to the document body.
    <div className="ls-site" data-ui="v2">
      <SelectIconScope>
        <SiteSessionProvider>
          {/* Below 1024 px this is the one scroll container of the page (the app shell, site.css); it fills the screen (no bottom bar since 2026-10-29) and
            keeps the bottom safe area itself. From 1024 px it is display: contents and the document scrolls. */}
          <div className="ls-site-scroll" data-ls-scroll="">
            <SiteScrollManager />
            {decor ? (
              <SeasonSiteFrame decor={decor} locale={locale} header={header} footer={footer}>
                {content}
              </SeasonSiteFrame>
            ) : (
              <div className="site-shell">
                {header}
                {content}
                {footer}
              </div>
            )}
          </div>
        </SiteSessionProvider>
      </SelectIconScope>
      <MotionGate warm />
    </div>
  );
}

async function FooterWhenKnown({
  locale,
  site,
  hasProducts,
}: {
  locale: Locale;
  site: Promise<PublicSiteResponse | null>;
  hasProducts: boolean;
}) {
  // The same answers the home page and the header menu read (remembered for a minute): no extra request on the home page, at most one fetch a minute elsewhere.
  const [shop, services, products] = await Promise.all([
    site,
    fetchPublicServices(locale),
    fetchPublicProducts(locale, productsStateOf({})),
  ]);
  return (
    <PublicFooter
      locale={locale}
      site={shop}
      services={services}
      products={products}
      hasProducts={hasProducts}
    />
  );
}
