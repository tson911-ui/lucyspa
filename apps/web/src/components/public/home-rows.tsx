import type { PublicProductCard } from '@lucy-spa/contracts';
import { Band, Icon, ImageFrame, RevealGroup, VisuallyHidden } from '@lucy-spa/ui';
import Link from 'next/link';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { serviceIllustration } from '../../lib/hero-pair-core';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { frameImage } from '../../lib/public-image';
import {
  cardPrice,
  serviceEstimate,
  serviceHref,
  type HomeGroup,
} from '../../lib/public-site-core';
import { ProductCard } from './product-card';

/** The home rows show three cards, as v2 draws (DESIGN.md 18.0.4); the rest is one "Xem tất cả" link away. */
export const HOME_ROW_COUNT = 3;

/**
 * The first service of each of the first three groups, in the Owner's order (the featured groups, else every live group). Services have no
 * "featured" flag, so the row is a plain sample of the real list under a neutral heading ("Một số dịch vụ"): no service is called favourite
 * (DESIGN.md 18.0.5, D3).
 */
export function sampleServices(
  groups: readonly HomeGroup[],
  count = HOME_ROW_COUNT,
): { group: HomeGroup['group']; service: HomeGroup['group']['services'][number] }[] {
  return groups
    .flatMap(({ group }) => {
      const service = group.services[0];
      return service ? [{ group, service }] : [];
    })
    .slice(0, count);
}

/**
 * The products of the row: the ones the Owner marked as featured, first, then the rest of the first page, three in all. Whether the heading may
 * say "nổi bật" depends on the Owner's flag (at least one featured product), never on this sample.
 */
export function sampleProducts(
  items: readonly PublicProductCard[],
  count = HOME_ROW_COUNT,
): { cards: PublicProductCard[]; hasFeatured: boolean } {
  const featured = items.filter((card) => card.featured);
  const rest = items.filter((card) => !card.featured);
  return { cards: [...featured, ...rest].slice(0, count), hasFeatured: featured.length > 0 };
}

function RowHead({
  id,
  title,
  href,
  label,
}: {
  id: string;
  title: string;
  href: string;
  label: string;
}) {
  return (
    <div className="ls-row-head" data-reveal-item="">
      <h2 className="ls-row-title" id={id}>
        {title}
      </h2>
      <Link className="ls-row-link" href={href} transitionTypes={NAV_TRANSITION}>
        {label}
        <Icon name="chevron-right" size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

/** The "services" row of the home page: three cards (picture, name, group, time and price), each one link to the service. */
export function HomeServiceRow({
  locale,
  groups,
}: {
  locale: Locale;
  groups: readonly HomeGroup[];
}) {
  const text = getSiteText(locale);
  const picks = sampleServices(groups);
  if (picks.length === 0) return null;
  return (
    <Band tone="page" labelledBy="home-services-title" className="ls-band-row">
      <RevealGroup>
        <RowHead
          id="home-services-title"
          title={text.home.rowServicesTitle}
          href={`/${locale}/services`}
          label={text.home.viewAll}
        />
        <ul className="ls-tiles">
          {picks.map(({ group, service }, index) => {
            const image =
              service.image ?? group.image ?? serviceIllustration(group.code, group.name);
            const picture = frameImage(image, '(min-width: 768px) 30vw, 112px');
            return (
              <li key={service.code} data-reveal-item="">
                <article className="ls-tile">
                  <div className="ls-tile-photo" data-empty={picture.src === null}>
                    {picture.src !== null ? (
                      <ImageFrame
                        {...picture}
                        alt=""
                        ratio="4/3"
                        holdCommit={false}
                        loading={index === 0 ? 'eager' : 'lazy'}
                      />
                    ) : null}
                  </div>
                  <div className="ls-tile-body">
                    <h3 className="ls-tile-name">
                      <Link
                        href={serviceHref(locale, service.code)}
                        transitionTypes={NAV_TRANSITION}
                      >
                        {service.name}
                      </Link>
                    </h3>
                    <p className="ls-tile-sub">{service.description ?? group.name}</p>
                    <p className="ls-tile-meta">
                      <span className="ls-tile-time">
                        <Icon name="clock" size={16} aria-hidden="true" />
                        <VisuallyHidden>{text.services.estimate}: </VisuallyHidden>
                        {serviceEstimate(service, locale)}
                      </span>
                      <span className="ls-tile-price">
                        <VisuallyHidden>{text.services.price}: </VisuallyHidden>
                        {cardPrice(service, locale)}
                      </span>
                    </p>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </RevealGroup>
    </Band>
  );
}

/** The cosmetics row: three of the catalog's own product cards (the same card as the list), the Owner's featured ones first. */
export function HomeProductRow({
  locale,
  items,
}: {
  locale: Locale;
  items: readonly PublicProductCard[];
}) {
  const text = getSiteText(locale);
  const { cards, hasFeatured } = sampleProducts(items);
  if (cards.length === 0) return null;
  return (
    <Band tone="page" labelledBy="home-products-title" className="ls-band-row">
      <RevealGroup>
        <RowHead
          id="home-products-title"
          title={hasFeatured ? text.home.productsTitle : text.home.rowProductsTitle}
          href={`/${locale}/products`}
          label={text.home.viewAll}
        />
        <ul className="ls-tiles" data-kind="products">
          {cards.map((card, index) => (
            <li key={card.code} data-reveal-item="">
              <ProductCard locale={locale} card={card} priority={index === 0} />
            </li>
          ))}
        </ul>
      </RevealGroup>
    </Band>
  );
}
