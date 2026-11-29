'use client';

import type { PublicProductsResponse } from '@lucy-spa/contracts';
import type { Locale } from '../../i18n/locales';
import { parsePublicProducts } from '../../lib/public-products-core';
import { useFetch } from '../customer/screens/bookings';
import { useCustomer } from '../customer/session';
import { ProductCard } from '../public/product-card';

/** How many products the empty cart suggests (the PNG draws four). */
const FEATURED_COUNT = 4;

/**
 * "Sản phẩm nổi bật" under the empty cart (29 PNG pair): the first products of the public catalog, the same cards as the product list. The
 * block is an extra: while the catalog is read, or when it cannot be read or holds nothing, it draws nothing, so the empty cart never shows
 * an error for a part nobody asked for. Real data only: nothing is invented to fill the row.
 */
export function FeaturedProducts({ locale, title }: { locale: Locale; title: string }) {
  const { api } = useCustomer();
  const read = useFetch(
    async () =>
      parsePublicProducts(await api.get<unknown>(`/api/v1/public/products?locale=${locale}`)),
    `featured-${locale}`,
  );
  const cards = (read.data as PublicProductsResponse | null)?.items.slice(0, FEATURED_COUNT) ?? [];
  if (cards.length === 0) return null;
  return (
    <section className="ls-sh-featured" aria-labelledby="cart-featured-title">
      <h2 id="cart-featured-title" className="ls-sh-featured-title">
        {title}
      </h2>
      <ul className="ls-sh-featured-grid">
        {cards.map((card) => (
          <li key={card.code}>
            <ProductCard locale={locale} card={card} />
          </li>
        ))}
      </ul>
    </section>
  );
}
