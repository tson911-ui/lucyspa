import type { PublicProductsResponse } from '@lucy-spa/contracts';
import type { Locale } from '../i18n/locales';
import { brandsAreDistinct, deriveCatalog, type CatalogFacets } from './public-catalog-core';
import { fetchPublicCatalog, fetchPublicProductsWindow, type CatalogReason } from './public-site';
import { pageSizeOf, type ProductsState } from './public-products-core';

/**
 * What the cosmetics list shows and what it cannot. Two ways, never a mix:
 *  - the whole catalog is there: every choice (search, category, brand, price range, sort, page size) is applied to all of it and the
 *    counts are over all of it (`facets`);
 *  - it is not (too big, a page failed, the pages did not add up, still being read, two brands with one name): the API's own filters
 *    (search, category, brand, sort) and the chosen page size still work, from the API's pages; there are NO counts and NO price range, and
 *    `limited` says so. A price range the visitor chose is never dropped from the address and never ignored: the list is then not drawn
 *    (`priceBlocked`), because the products of the whole catalog cannot be filtered by price, and the visitor is told and can clear it.
 */
export interface ProductsList {
  data: PublicProductsResponse | null;
  facets: CatalogFacets | null;
  limited: { reason: CatalogReason | 'ambiguous-brands'; priceBlocked: boolean } | null;
}

export async function loadProductsList(
  locale: Locale,
  state: ProductsState,
  fetcher: typeof fetch = fetch,
): Promise<ProductsList> {
  const catalog = await fetchPublicCatalog(locale, state, fetcher);
  if (catalog === null) return { data: null, facets: null, limited: null };
  if (catalog.cards !== null && brandsAreDistinct(catalog.head.brands)) {
    const view = deriveCatalog(catalog.cards, catalog.head, state);
    return {
      data: {
        ...catalog.head,
        items: view.items,
        total: view.total,
        page: view.page,
        pageSize: view.pageSize,
      },
      facets: view.facets,
      limited: null,
    };
  }
  const reason = catalog.cards !== null ? 'ambiguous-brands' : (catalog.reason ?? 'page-failed');
  const priceBlocked = Boolean(state.price);
  if (priceBlocked) {
    // The taxonomy, hero and commitment of the first page; no products, no total: nothing is shown as filtered by a price it was not.
    return {
      data: { ...catalog.head, items: [], total: 0, page: 1, pageSize: pageSizeOf(state) },
      facets: null,
      limited: { reason, priceBlocked },
    };
  }
  const data = await fetchPublicProductsWindow(locale, state, pageSizeOf(state), fetcher);
  return { data, facets: null, limited: data ? { reason, priceBlocked } : null };
}
