import type {
  PublicProductsResponse,
  PublicServicesResponse,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import Link from 'next/link';
import { Suspense } from 'react';
import { BrandIcon, SiteFooter, type FooterColumn } from '@lucy-spa/ui';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { fill } from '../../lib/fill';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { homeGroups, homeProductCategories, serviceGroupHref } from '../../lib/public-site-core';
import type { SiteDecorSpec } from '../../lib/season-core';
import { PrepaintScript } from '../navigation/prepaint-script';
import { SiteLogo } from '../season/site-frame-view';
import { footerBlockItems } from './footer-blocks';
import { HEADER_PREPAINT_CODE } from './header-prepaint';
import { PublicMobileMenu } from './mobile-menu-content';
import { PublicLang, PublicNav, PublicSiteHeader, PublicTools } from './site-chrome-client';

/** The links under "Dịch vụ" and "Mỹ phẩm": the PNG draws four of each, which keeps the footer as compact as the mockup (every group is on the services page and in the menu). */
const FOOTER_LINKS_MAX = 4;

/**
 * The shared site header (Part 2 contract 3, 5.1): brand, menu, language, account and cart tools (the header has no booking button: Owner, 2026-11-02). The public layout, the member area and the admin's season preview draw the same piece, so what the Owner
 * previews is the page a visitor gets.
 */
export function PublicHeader({
  locale,
  decor,
  hasProducts = true,
}: {
  locale: Locale;
  /** The season's site decoration (logo accent), or null for the plain wordmark. */
  decor: SiteDecorSpec | null;
  /**
   * False while no product is published: the Mỹ phẩm menu entry is left out. A promise streams the menu: the header paints at
   * once with the full menu and the entry is settled when the answer arrives (rbp async-suspense-boundaries).
   */
  hasProducts?: boolean | Promise<boolean>;
}) {
  const text = getSiteText(locale);
  return (
    <PublicSiteHeader
      brand={
        <>
          <Link
            href={`/${locale}`}
            aria-label={text.header.brand}
            className="ls-logo-link"
            prefetch
            transitionTypes={NAV_TRANSITION}
          >
            {/* The header shows the wordmark alone (Owner, 2026-10-22; "LUCY" from 2026-10-29, the shop's name stays "Lucy Spa" in the link's label, and the footer shows "LUCY SPA"): live text centred on the bar, Inter 700 (2026-10-31); the L drawing is gone from the customer site and stays only in the favicon. The season's accent hangs off the text. The link's label names it. */}
            <SiteLogo decor={decor}>
              <span className="ls-logo-text" aria-hidden="true" translate="no">
                Lucy
              </span>
            </SiteLogo>
          </Link>
          {/* The header surface's state before the first paint (see header-prepaint.ts); it draws nothing. */}
          <PrepaintScript code={HEADER_PREPAINT_CODE} />
        </>
      }
      nav={
        typeof hasProducts === 'boolean' ? (
          <PublicNav locale={locale} hasProducts={hasProducts} />
        ) : (
          <Suspense fallback={<PublicNav locale={locale} />}>
            <NavWhenKnown locale={locale} hasProducts={hasProducts} />
          </Suspense>
        )
      }
      lang={<PublicLang locale={locale} />}
      tools={<PublicTools locale={locale} />}
      menu={
        typeof hasProducts === 'boolean' ? (
          <PublicMobileMenu locale={locale} hasProducts={hasProducts} />
        ) : (
          <Suspense fallback={<PublicMobileMenu locale={locale} />}>
            <MenuWhenKnown locale={locale} hasProducts={hasProducts} />
          </Suspense>
        )
      }
    />
  );
}

async function NavWhenKnown({
  locale,
  hasProducts,
}: {
  locale: Locale;
  hasProducts: Promise<boolean>;
}) {
  return <PublicNav locale={locale} hasProducts={await hasProducts} />;
}

async function MenuWhenKnown({
  locale,
  hasProducts,
}: {
  locale: Locale;
  hasProducts: Promise<boolean>;
}) {
  return <PublicMobileMenu locale={locale} hasProducts={await hasProducts} />;
}

export function PublicFooter({
  locale,
  site,
  services = null,
  products = null,
  year,
  hasProducts = true,
}: {
  locale: Locale;
  /** The shop profile; null when it could not be read (the footer then has no tagline, social icons or policy links). */
  site: PublicSiteResponse | null;
  /** The live service groups, for the "Dịch vụ" column (null: the column is left out). */
  services?: PublicServicesResponse | null | undefined;
  /** The cosmetics catalog's top-level categories, for the "Mỹ phẩm" column (null: the column is left out). */
  products?: PublicProductsResponse | null | undefined;
  year?: number;
  hasProducts?: boolean;
}) {
  const text = getSiteText(locale);
  // "Thông tin" holds the contact page and the terms and privacy pages by their role under fixed labels (Owner, 2026-10-15 for the labels, 2026-10-31 for the place: the "Chính sách" drop-down and the legal line of the base are gone). The privacy
  // link opens the policy page on its privacy tab, and the terms link opens the terms; every other policy is one press away from the tabs of that page, so nothing is removed.
  const policyPages = site?.pages ?? [];
  const legalPages = (['TERMS', 'PRIVACY'] as const).flatMap((role) =>
    policyPages
      .filter((page) => page.role === role)
      .slice(0, 1)
      .map((page) => ({
        slug: page.slug,
        label: role === 'TERMS' ? text.footer.legalTerms : text.footer.legalPrivacy,
      })),
  );
  // The Facebook page and Zalo icons under the tagline (Owner request 2026-10-06): monochrome like the other footer
  // links, the official colour on hover; an empty link leaves its icon out.
  const newTab = (name: string) => fill(text.footer.newTab, { name });
  const socialIcons =
    site && (site.facebookUrl || site.zaloUrl) ? (
      <span className="ls-footer-icons" role="group" aria-label={text.footer.social}>
        {site.facebookUrl ? (
          <a
            className="ls-footer-icon"
            data-network="facebook"
            href={site.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={newTab(text.footer.networks.facebook)}
          >
            <BrandIcon name="facebook" size={24} />
          </a>
        ) : null}
        {site.zaloUrl ? (
          <a
            className="ls-footer-icon"
            data-network="zalo"
            href={site.zaloUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={newTab(text.footer.networks.zalo)}
          >
            <BrandIcon name="zalo" size={32} />
          </a>
        ) : null}
      </span>
    ) : null;
  const groups = services ? homeGroups(services, site) : [];
  const categories = hasProducts ? homeProductCategories(products) : [];
  const columns: FooterColumn[] = [
    // The service groups, in the Owner's order (the real groups, not a fixed list).
    ...(groups.length > 0
      ? [
          {
            key: 'services',
            title: text.footer.services,
            items: groups.slice(0, FOOTER_LINKS_MAX).map(({ group }) => (
              <Link
                key={group.code}
                href={serviceGroupHref(locale, group.code)}
                prefetch
                transitionTypes={NAV_TRANSITION}
              >
                {group.name}
              </Link>
            )),
          },
        ]
      : []),
    ...(categories.length > 0
      ? [
          {
            key: 'products',
            title: text.footer.products,
            items: categories.slice(0, FOOTER_LINKS_MAX).map((category) => (
              <Link
                key={category.code}
                href={`/${locale}/products?category=${encodeURIComponent(category.code)}`}
                prefetch
                transitionTypes={NAV_TRANSITION}
              >
                {category.name}
              </Link>
            )),
          },
        ]
      : []),
    {
      key: 'info',
      title: text.footer.info,
      items: [
        <Link key="contact" href={`/${locale}/contact`} prefetch transitionTypes={NAV_TRANSITION}>
          {text.footer.contact}
        </Link>,
        ...legalPages.map((page) => (
          <Link
            key={page.slug}
            href={`/${locale}/${page.slug}`}
            prefetch
            transitionTypes={NAV_TRANSITION}
          >
            {page.label}
          </Link>
        )),
      ],
    },
  ];
  const rights = text.footer.rights.replace('{year}', String(year ?? new Date().getFullYear()));
  return (
    <SiteFooter
      brand={
        <>
          <Link
            href={`/${locale}`}
            aria-label={text.header.brand}
            className="ls-logo-link ls-site-footer-logo"
            prefetch
            transitionTypes={NAV_TRANSITION}
          >
            {/* Owner, 2026-10-31: the footer shows the words alone, "LUCY SPA" in the burgundy; the L drawing is gone from the footer (and from the whole customer site). The link's label names the shop. */}
            <span className="ls-logo-text" aria-hidden="true" translate="no">
              LUCY SPA
            </span>
          </Link>
          {/* The shop's own tagline (Admin > Website > Shop info), nothing written here. */}
          {site?.tagline ? <p className="ls-footer-tagline">{site.tagline}</p> : null}
          {socialIcons}
        </>
      }
      blocks={footerBlockItems(site?.footerBlocks ?? [], locale)}
      columns={columns}
      // The last row is the copyright alone, centred (Owner, 2026-10-31): the legal links moved up into "Thông tin".
      base={<span>{rights}</span>}
    />
  );
}
