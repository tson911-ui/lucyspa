import type {
  PublicCosmeticsFaq,
  PublicCampaign,
  PublicProductDetailResponse,
  PublicProductsCommitment,
  PublicProductsResponse,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import {
  Badge,
  Band,
  buttonClass,
  EmptyState,
  FlipTracker,
  flipSignature,
  Icon,
  Notice,
  PublicMain,
  RevealGroup,
} from '@lucy-spa/ui';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { fill } from '../../lib/fill';
import { shopBandIllustration } from '../../lib/hero-pair-core';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import {
  activeFilterCount,
  activeCampaign,
  PRODUCT_PRICE_RANGES,
  PRODUCTS_LIST_ID,
  productsHref,
  withFilter,
  type ProductsState,
} from '../../lib/public-products-core';
import type { CatalogFacets } from '../../lib/public-catalog-core';
import type { ProductsList } from '../../lib/products-list';
import { directionsUrl, telHref } from '../../lib/public-site-core';
import { StickySide } from '../sticky-side';
import { AccountPerks } from './account-perks';
import { CosmeticsBanner } from './explore-banner';
import { Breadcrumb, type Crumb } from './breadcrumb';
import { CampaignEnded, CampaignHero, CampaignStrips } from './campaign-views';
import { LoadNotice } from './home-sections';
import { ProductCard } from './product-card';
import { ProductGallery } from './product-gallery';
import { ProductImage } from './product-image';
import { ProductInfo, type ProductInfoItem } from './product-info';
import { ProductOffer, type StoreContact } from './product-offer';
import { ProductsPager, ProductsSearch, ProductsSort, ProductsToolbar } from './products-controls';

/** The shop's commitment, as the Owner wrote it: a row of lines with a check beside each (a hairline above and below on the product page). */
function CommitmentBox({
  commitment,
  headingLevel,
  className = 'ls-prod-commitment',
}: {
  commitment: PublicProductsCommitment;
  headingLevel: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <aside className={className} aria-label={commitment.title ?? undefined}>
      {commitment.title ? <Heading>{commitment.title}</Heading> : null}
      <ul>
        {commitment.items.map((item) => (
          <li key={item}>
            <Icon name="check" size={16} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/**
 * The category tree, the brands and the price ranges as link lists: the sidebar of a desktop (04-products PNG pair). Links, so they work
 * without scripts and a filtered list can be shared; the chosen one carries `aria-current`. A sub-category is listed under its parent.
 * `facets` are the counts over the whole catalog (each counts what the other choices leave, so the number is what a click shows); a
 * choice that would show nothing is plain text, not a link. Without `facets` (the whole catalog could not be read) there are no counts
 * and no price ranges. The brands and the price ranges are one choice each (the PNG's boxes are drawn; clicking the chosen one clears it).
 */
function FilterGroups({
  locale,
  state,
  data,
  facets,
  limited,
}: {
  locale: Locale;
  state: ProductsState;
  data: PublicProductsResponse;
  facets: CatalogFacets | null;
  limited: ProductsList['limited'];
}) {
  const text = getSiteText(locale).products;
  const top = data.categories.filter((category) => category.parentCode === null);
  const ordered = top.flatMap((category) => [
    { ...category, child: false },
    ...data.categories
      .filter((entry) => entry.parentCode === category.code)
      .map((entry) => ({ ...entry, child: true })),
  ]);
  const number = new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-GB');
  const option = ({
    key,
    label,
    selected,
    href,
    count,
    child = false,
    box = false,
  }: {
    key: string;
    label: string;
    selected: boolean;
    href: string;
    count?: number | undefined;
    child?: boolean;
    box?: boolean;
  }) => {
    const inner = (
      <>
        {box ? (
          <span className="ls-pl-box" aria-hidden="true">
            {selected ? <Icon name="check" size={12} /> : null}
          </span>
        ) : null}
        <span className="ls-pl-label">{label}</span>
        {count === undefined ? null : <span className="ls-pl-n">{number.format(count)}</span>}
      </>
    );
    return (
      <li key={key} className={child ? 'ls-pl-option-child' : undefined}>
        {count === 0 && !selected ? (
          <span className="ls-pl-off" aria-disabled="true">
            {inner}
          </span>
        ) : (
          <Link
            href={href}
            prefetch={false}
            scroll={false}
            aria-current={selected ? 'true' : undefined}
          >
            {inner}
          </Link>
        )}
      </li>
    );
  };
  return (
    <>
      {ordered.length > 0 ? (
        <section className="ls-pl-block" aria-labelledby="pl-categories">
          <h2 className="ls-pl-block-title" id="pl-categories">
            {text.categories}
          </h2>
          <ul className="ls-pl-options">
            {option({
              key: 'all',
              label: text.allCategories,
              selected: state.category === '',
              href: productsHref(locale, withFilter(state, { category: '' })),
              count: facets?.all,
            })}
            {ordered.map((category) =>
              option({
                key: category.code,
                label: category.name,
                selected: state.category === category.code,
                href: productsHref(locale, withFilter(state, { category: category.code })),
                count: facets?.categories[category.code],
                child: category.child,
              }),
            )}
          </ul>
        </section>
      ) : null}
      {data.brands.length > 1 ? (
        <section className="ls-pl-block" aria-labelledby="pl-brands">
          <h2 className="ls-pl-block-title" id="pl-brands">
            {text.brands}
          </h2>
          <ul className="ls-pl-options">
            {data.brands.map((brand) => {
              const selected = state.brand === brand.code;
              return option({
                key: brand.code,
                label: brand.name,
                selected,
                href: productsHref(
                  locale,
                  withFilter(state, { brand: selected ? '' : brand.code }),
                ),
                count: facets?.brands[brand.code],
                box: true,
              });
            })}
          </ul>
        </section>
      ) : null}
      {limited ? (
        <section className="ls-pl-block" aria-labelledby="pl-prices">
          <h2 className="ls-pl-block-title" id="pl-prices">
            {text.priceTitle}
          </h2>
          <p className="ls-pl-note">{text.limitedPrice}</p>
          {state.price ? (
            <Link
              className="ls-pl-reset"
              href={productsHref(locale, withFilter(state, { price: '' }))}
              scroll={false}
              prefetch={false}
            >
              {text.clearPrice}: {text.priceRanges[state.price]}
            </Link>
          ) : null}
        </section>
      ) : null}
      {facets ? (
        <section className="ls-pl-block" aria-labelledby="pl-prices">
          <h2 className="ls-pl-block-title" id="pl-prices">
            {text.priceTitle}
          </h2>
          <ul className="ls-pl-options">
            {PRODUCT_PRICE_RANGES.map((range) => {
              const selected = state.price === range;
              return option({
                key: range,
                label: text.priceRanges[range],
                selected,
                href: productsHref(locale, withFilter(state, { price: selected ? '' : range })),
                count: facets.prices[range],
                box: true,
              });
            })}
          </ul>
        </section>
      ) : null}
    </>
  );
}

const countText = (text: ReturnType<typeof getSiteText>['products'], count: number) =>
  count === 1 ? text.countOne : fill(text.count, { count });

/**
 * The public cosmetics list (04-products PNG pair, DESIGN.md 18): the head (a banner with the title, the sentence and a picture from a
 * desktop: the Owner's hero, or a running campaign's sale view, or the unbranded still-life illustration; plain text on a phone), then the
 * list band: a desktop's sidebar (search, categories, brands) beside the count, the sort and the grid; a phone's search and three selects above
 * a two-column grid; then the pager, and the Owner's commitment as a last band. Everything the visitor chose is in the address, so the server
 * draws exactly that page. The page has one `h1`. A campaign link that matches no running campaign says the offer has ended (with a way on)
 * instead of an empty list. Nothing reveals on scroll (G2).
 */
export function ProductsView({
  locale,
  data,
  state,
  facets = null,
  limited = null,
  campaigns = null,
  onlineOpen = false,
  faq = null,
}: {
  locale: Locale;
  data: PublicProductsResponse | null;
  state: ProductsState;
  /** The counts over the whole catalog, or null when only the API's own page is known (no counts, no price range, no page size). */
  facets?: CatalogFacets | null;
  /** The whole catalog is not there: the notice, no counts, no price range; a chosen price range blocks the list (see products-list.ts). */
  limited?: ProductsList['limited'];
  /** "Bán online" is ON: only then do the campaign buttons use the Owner's words; otherwise they only lead to the sale. */
  onlineOpen?: boolean;
  /** The campaigns running now (Wave 4 / P6-23); null when they could not be read or there is no news of them: nothing is drawn. */
  campaigns?: readonly PublicCampaign[] | null;
  /** The cosmetics list's own questions (Owner, 2026-11-01; null: none). They close the list, after its pager and the commitment, before the banner, whatever the list holds (results, none, a filter), never between the products. The account section is NOT drawn here (home page only, 2026-11-01). */
  faq?: PublicCosmeticsFaq | null;
}) {
  const text = getSiteText(locale);
  const t = text.products;
  const hero = data?.hero ?? null;
  const hasFilters = data !== null && (data.categories.length > 0 || data.brands.length > 1);
  const title = hero?.title ?? t.title;
  const lead = hero ? hero.text : t.lead;
  // A sale view of a campaign that is running replaces the Owner's hero. A campaign the visitor asked for that is not among the running
  // ones (read successfully) has ended: the list band says so. When the campaigns could not be read, the normal page is shown.
  const sale = activeCampaign(campaigns, state);
  const ended = Boolean(state.campaign) && sale === null && campaigns !== null;
  const plain = !state.campaign;
  const reset = productsHref(
    locale,
    withFilter(state, {
      q: '',
      category: '',
      brand: '',
      price: '',
      ...(sale ? {} : { campaign: '' }),
    }),
  );
  const nothingPublished =
    data !== null &&
    data.total === 0 &&
    state.q === '' &&
    activeFilterCount(state) === 0 &&
    data.categories.length === 0;
  const picture = hero?.image ?? shopBandIllustration();
  return (
    <PublicMain>
      <Band tone="page" className="ls-pl-head">
        {sale ? (
          <CampaignHero locale={locale} campaign={sale} onlineOpen={onlineOpen} />
        ) : (
          <section className="ls-pl-hero" aria-labelledby="products-title-h1">
            <div className="ls-pl-hero-copy ls-enter">
              <h1 className="ls-pl-h1" id="products-title-h1">
                {ended ? t.title : title}
              </h1>
              {ended ? (
                <p className="ls-pl-lead">{t.lead}</p>
              ) : lead ? (
                <p className="ls-pl-lead">{lead}</p>
              ) : null}
            </div>
            {ended ? null : (
              <div className="ls-pl-hero-picture" aria-hidden="true">
                <ProductImage image={picture} sizes="(min-width: 1024px) 560px, 100vw" />
              </div>
            )}
          </section>
        )}
        {plain ? (
          <CampaignStrips locale={locale} campaigns={campaigns} onlineOpen={onlineOpen} />
        ) : null}
      </Band>
      {ended ? (
        <Band tone="page">
          <CampaignEnded locale={locale} />
        </Band>
      ) : data === null ? (
        <Band tone="page">
          <LoadNotice locale={locale} section={t.title} />
        </Band>
      ) : nothingPublished ? (
        <Band tone="page">
          <EmptyState
            icon="droplet"
            title={t.emptyTitle}
            action={
              <Link
                className={buttonClass('secondary')}
                href={`/${locale}/services`}
                transitionTypes={NAV_TRANSITION}
              >
                {t.emptyAction}
              </Link>
            }
          >
            {t.empty}
          </EmptyState>
        </Band>
      ) : (
        <>
          <Band tone="page" label={t.sectionTitle} className="ls-pl-body">
            <div className="ls-pl-layout" data-sidebar={hasFilters ? 'true' : 'false'}>
              {hasFilters ? (
                <aside className="ls-pl-side" aria-label={t.filterTitle}>
                  <div className="ls-side-card">
                    <div className="ls-side-scroll">
                      <section className="ls-pl-block" aria-labelledby="pl-search">
                        <h2 className="ls-pl-block-title" id="pl-search">
                          {t.searchTitle}
                        </h2>
                        <ProductsSearch locale={locale} state={state} />
                      </section>
                      <FilterGroups
                        locale={locale}
                        state={state}
                        data={data}
                        facets={facets}
                        limited={limited}
                      />
                      {activeFilterCount(state) > 0 || state.q !== '' ? (
                        <Link className="ls-pl-reset" href={reset} scroll={false} prefetch={false}>
                          {t.filterReset}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                  <StickySide />
                </aside>
              ) : null}
              <div className="ls-pl-main" id={PRODUCTS_LIST_ID}>
                {/* The cards that stay when the results change (a sort, a filter, a page size) glide to their new places; new ones rise in (a layout move, nothing is cloned). */}
                <FlipTracker
                  signature={flipSignature(
                    data.items.map((card) => card.code),
                    String(state.page),
                  )}
                />
                <ProductsToolbar
                  locale={locale}
                  state={state}
                  brands={data.brands.length > 1 ? data.brands : []}
                  categories={data.categories}
                  showPrice={facets !== null}
                />
                {limited ? <Notice tone="warning">{t.limitedNotice}</Notice> : null}
                <div className="ls-pl-bar">
                  <p className="ls-pl-count" role="status">
                    {limited?.priceBlocked ? '' : countText(t, data.total)}
                  </p>
                  <div className="ls-pl-sort">
                    <span className="ls-pl-sort-label" aria-hidden="true">
                      {t.sortLabel}
                    </span>
                    <ProductsSort locale={locale} state={state} />
                  </div>
                </div>
                {limited?.priceBlocked && state.price ? (
                  <EmptyState
                    icon="alert-triangle"
                    title={t.limitedPriceTitle}
                    action={
                      <>
                        <Link
                          className={buttonClass('primary')}
                          href={productsHref(locale, withFilter(state, { price: '' }))}
                          scroll={false}
                        >
                          {t.clearPrice}
                        </Link>
                        <Link
                          className={buttonClass('secondary')}
                          href={productsHref(locale, state)}
                          scroll={false}
                        >
                          {t.retry}
                        </Link>
                      </>
                    }
                  >
                    {fill(t.limitedPriceText, { range: t.priceRanges[state.price] })}
                  </EmptyState>
                ) : data.items.length === 0 ? (
                  <EmptyState
                    icon="search"
                    title={t.noMatchTitle}
                    action={
                      <Link className={buttonClass('secondary')} href={reset} scroll={false}>
                        {t.filterReset}
                      </Link>
                    }
                  >
                    {t.noMatch}
                  </EmptyState>
                ) : (
                  <RevealGroup>
                    <ul className="ls-pl-grid">
                      {data.items.map((card, index) => (
                        <li key={card.code} data-reveal-item="" data-flip-key={card.code}>
                          <ProductCard
                            locale={locale}
                            card={card}
                            priority={index < 2}
                            level={2}
                            sharePhoto
                          />
                        </li>
                      ))}
                    </ul>
                  </RevealGroup>
                )}
                {data.total > 0 ? (
                  <ProductsPager locale={locale} state={state} total={data.total} sizes />
                ) : null}
              </div>
            </div>
          </Band>
          {data.commitment ? (
            <Band tone="page" className="ls-pl-commit">
              <CommitmentBox commitment={data.commitment} headingLevel={2} />
            </Band>
          ) : null}
          {/* The page ends: the questions about cosmetics (the Owner's own content, Admin > Website > Shop info, outside the list's own columns so they never sit between the products) and the cosmetics banner with its one link to the contact page (Owner, 2026-11-01). The "Tiện ích tài khoản" section is the home page's alone. */}
          {faq ? (
            <AccountPerks locale={locale} perks={faq} id="products-faq-title" rowPrefix="faq" />
          ) : null}
          <CosmeticsBanner locale={locale} id="products-banner-title" />
        </>
      )}
    </PublicMain>
  );
}

/** The shop's phone and map link for the buy column's store actions (B16): the call and the directions are secondary buttons there. */
function storeContact(site: PublicSiteResponse | null, locale: Locale): StoreContact | null {
  if (!site) return null;
  const t = getSiteText(locale);
  return {
    telHref: telHref(site),
    directionsHref: directionsUrl(site),
    callLabel: t.products.store.call,
    directionsLabel: t.products.store.directions,
    newTab: t.infoPage.newTab,
  };
}

/**
 * One product on its own page (05-product-detail PNG pair, DESIGN.md 18): the path above, a split hero with the gallery on the left (its first
 * picture arrives from the list card: the page's one moment; the thumbnails run down its side on a desktop) and, on the right, the brand, the
 * name, the price beside the availability, the variants, the purchase block (the page's one filled button) and the Owner's commitment; then the
 * description and the sections as tabs (accordion on a phone), and the other products of the category. A block is drawn only when it has
 * content. The way back is the path (no chevron as well: one back affordance). The in-shop text block of the old page is not drawn: its
 * phone and directions are the purchase block's own buttons when a product is bought in the shop.
 */
export function ProductDetailView({
  locale,
  detail,
  site,
}: {
  locale: Locale;
  detail: PublicProductDetailResponse | null;
  site: PublicSiteResponse | null;
}) {
  const text = getSiteText(locale);
  const t = text.products;
  const crumbs = (...rest: Crumb[]): Crumb[] => [
    { label: text.nav.home, href: `/${locale}` },
    ...rest,
  ];
  if (detail === null) {
    return (
      <PublicMain>
        <Band tone="page" className="ls-pdp-hero">
          <Breadcrumb label={text.breadcrumb} crumbs={crumbs({ label: text.nav.products })} />
          <h1 className="ls-pl-h1">{t.title}</h1>
        </Band>
        <Band tone="page">
          <LoadNotice locale={locale} section={t.title} />
        </Band>
      </PublicMain>
    );
  }
  const { product, commitment, related } = detail;
  const soldOut = product.variants.every((variant) => variant.stock.state === 'OUT_OF_STOCK');
  const info: ProductInfoItem[] = [
    ...(product.description
      ? [
          {
            id: 'product-description',
            title: t.descriptionTitle,
            content: <p className="ls-pdp-copy">{product.description}</p>,
          },
        ]
      : []),
    ...product.sections.map((section) => ({
      id: `product-section-${section.key}`,
      title: t.sections[section.key],
      content: <p className="ls-pdp-copy">{section.text}</p>,
    })),
  ];
  // A function, so the band is placed first on a sold-out page and last otherwise.
  const relatedBand = () =>
    related.length > 0 ? (
      <Band tone="page" labelledBy="product-related-title" className="ls-pdp-related">
        <div className="ls-pdp-related-head">
          <h2 className="ls-pdp-h2" id="product-related-title">
            {soldOut ? t.similar : t.related}
          </h2>
          <Link
            className="ls-pdp-all"
            href={
              product.category
                ? `/${locale}/products?category=${encodeURIComponent(product.category.code)}`
                : `/${locale}/products`
            }
            transitionTypes={NAV_TRANSITION}
          >
            {t.viewAll}
            <Icon name="arrow-right" size={16} aria-hidden="true" />
          </Link>
        </div>
        <RevealGroup>
          <ul className="ls-pdp-rel-grid">
            {related.map((card) => (
              <li key={card.code} data-reveal-item="">
                <ProductCard locale={locale} card={card} row />
              </li>
            ))}
          </ul>
        </RevealGroup>
      </Band>
    ) : null;
  return (
    <PublicMain>
      <Band tone="page" className="ls-pdp-hero">
        <Breadcrumb
          label={text.breadcrumb}
          crumbs={crumbs(
            { label: text.nav.products, href: `/${locale}/products` },
            ...(product.category
              ? [
                  {
                    label: product.category.name,
                    href: `/${locale}/products?category=${encodeURIComponent(product.category.code)}`,
                  },
                ]
              : []),
            { label: product.name },
          )}
        />
        <div className="ls-pdp-grid">
          <ProductGallery
            images={product.images}
            shareName={`ls-photo-prod-${product.code}`}
            label={t.gallery}
            thumbLabel={t.pictureN}
            previousLabel={t.galleryPrevious}
            nextLabel={t.galleryNext}
            zoomLabel={t.galleryZoom}
            closeLabel={t.galleryClose}
          />
          <div className="ls-pdp-info ls-enter" style={{ '--ls-enter-index': 1 } as CSSProperties}>
            {product.brand ? (
              <p className="ls-pdp-brand" translate="no">
                {product.brand}
              </p>
            ) : null}
            <h1 className="ls-pdp-title">{product.name}</h1>
            {product.seoDescription ? (
              // The only short text the shop approved on the public read (the search-result description); never made from the long description.
              <p className="ls-pdp-lede">{product.seoDescription}</p>
            ) : null}
            {product.isNew ? (
              <div className="ls-pdp-badges">
                <Badge tone="outline">{t.badgeNew}</Badge>
              </div>
            ) : null}
            <ProductOffer
              locale={locale}
              variants={product.variants}
              brand={product.brand}
              code={product.code}
              store={storeContact(site, locale)}
            />
            {commitment ? (
              <CommitmentBox commitment={commitment} headingLevel={2} className="ls-pdp-commit" />
            ) : null}
          </div>
        </div>
      </Band>
      {/* Sold out: the similar products come first, as the next step (product-soldout plan). */}
      {soldOut ? relatedBand() : null}
      {info.length > 0 ? (
        <Band tone="page" label={t.infoLabel} className="ls-pdp-about">
          <ProductInfo items={info} label={t.infoLabel} />
        </Band>
      ) : null}
      {soldOut ? null : relatedBand()}
    </PublicMain>
  );
}
