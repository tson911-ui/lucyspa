import type {
  PublicProductBrand,
  PublicProductCard,
  PublicProductCategory,
} from '@lucy-spa/contracts';
import {
  PRICE_RANGE_BOUNDS,
  PRODUCT_PRICE_RANGES,
  pageSizeOf,
  type ProductPriceRange,
  type ProductsState,
} from './public-products-core';

// The cosmetics list as the web server derives it from the WHOLE catalog (04-products PNG: counts beside the categories, the brands and the
// price ranges, a price filter, a page size). The public API only answers one page of 20 for a search, a category, a brand and a sort, and
// knows no price or count, so the server reads every page of the search (`fetchPublicCatalog`) and cuts the rest here. Nothing is ever
// filtered on one page and shown as the whole catalog: a count or a filter is over every product the search found. Pure, unit-tested.

/** More pages than this (1 000 products) and the whole catalog is not read: the list then shows the API's own page (no counts, no price). */
export const CATALOG_MAX_PAGES = 50;

export interface CatalogHead {
  categories: readonly Pick<PublicProductCategory, 'code' | 'parentCode'>[];
  brands: readonly Pick<PublicProductBrand, 'code' | 'name'>[];
}

/** How many products each choice would show. Every facet counts the products that pass the OTHER choices, so a number is what a click shows. */
export interface CatalogFacets {
  /** The products that pass every choice but the category (the "Tất cả" row of the categories). */
  all: number;
  categories: Record<string, number>;
  brands: Record<string, number>;
  prices: Record<ProductPriceRange, number>;
  /** The products that pass the brand and the price only. */
  anyBrand: number;
  anyPrice: number;
}

export interface CatalogView {
  /** The products of the chosen page. */
  items: PublicProductCard[];
  /** The products that pass every choice, over all pages. */
  total: number;
  page: number;
  pageSize: number;
  facets: CatalogFacets;
}

/**
 * Whether a card can be matched to a brand code: a card carries the brand's NAME, so two brands with one name would be counted together.
 * The catalog is then not derived (the API's own page is shown).
 */
export const brandsAreDistinct = (brands: CatalogHead['brands']): boolean =>
  new Set(brands.map((brand) => brand.name)).size === brands.length;

/** The category and every category below it, as the API's own category filter takes them (a parent holds its children's products). */
function categoryScope(categories: CatalogHead['categories'], code: string): Set<string> | null {
  if (!categories.some((category) => category.code === code)) return null;
  const scope = new Set([code]);
  for (let changed = true; changed;) {
    changed = false;
    for (const category of categories) {
      if (
        category.parentCode !== null &&
        scope.has(category.parentCode) &&
        !scope.has(category.code)
      ) {
        scope.add(category.code);
        changed = true;
      }
    }
  }
  return scope;
}

export const inPriceRange = (card: Pick<PublicProductCard, 'price'>, range: ProductPriceRange) => {
  const price = BigInt(card.price.priceVnd);
  const { min, max } = PRICE_RANGE_BOUNDS[range];
  return price >= min && (max === null || price < max);
};

export function deriveCatalog(
  cards: readonly PublicProductCard[],
  head: CatalogHead,
  state: ProductsState,
): CatalogView {
  const pageSize = pageSizeOf(state);
  const none = new Set<string>();
  // An unknown category or brand matches nothing, as the API answers it.
  const chosenScope =
    state.category === '' ? null : (categoryScope(head.categories, state.category) ?? none);
  const brandName =
    state.brand === ''
      ? null
      : (head.brands.find((brand) => brand.code === state.brand)?.name ?? null);
  const unknownBrand = state.brand !== '' && brandName === null;
  const inCategory = (card: PublicProductCard, scope: Set<string> | null) =>
    scope === null || (card.category !== null && scope.has(card.category.code));
  const inBrand = (card: PublicProductCard) =>
    !unknownBrand && (brandName === null || card.brand === brandName);
  const inPrice = (card: PublicProductCard) => !state.price || inPriceRange(card, state.price);

  const shown = cards.filter(
    (card) => inCategory(card, chosenScope) && inBrand(card) && inPrice(card),
  );

  const categories: Record<string, number> = {};
  for (const category of head.categories) {
    const scope = categoryScope(head.categories, category.code) ?? none;
    categories[category.code] = cards.filter(
      (card) => inCategory(card, scope) && inBrand(card) && inPrice(card),
    ).length;
  }
  const brands: Record<string, number> = {};
  for (const brand of head.brands) {
    brands[brand.code] = cards.filter(
      (card) => inCategory(card, chosenScope) && card.brand === brand.name && inPrice(card),
    ).length;
  }
  const prices = {} as Record<ProductPriceRange, number>;
  for (const range of PRODUCT_PRICE_RANGES) {
    prices[range] = cards.filter(
      (card) => inCategory(card, chosenScope) && inBrand(card) && inPriceRange(card, range),
    ).length;
  }
  const start = (state.page - 1) * pageSize;
  return {
    items: shown.slice(start, start + pageSize),
    total: shown.length,
    page: state.page,
    pageSize,
    facets: {
      all: cards.filter((card) => inBrand(card) && inPrice(card)).length,
      categories,
      brands,
      prices,
      anyBrand: cards.filter((card) => inCategory(card, chosenScope) && inPrice(card)).length,
      anyPrice: cards.filter((card) => inCategory(card, chosenScope) && inBrand(card)).length,
    },
  };
}
