import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PublicProductCard, PublicProductsResponse } from '@lucy-spa/contracts';
import { brandsAreDistinct, deriveCatalog, inPriceRange } from './public-catalog-core';
import { fetchPublicCatalog } from './public-site';
import {
  EMPTY_PRODUCTS_STATE,
  isPlainList,
  lastPage,
  productsApiQuery,
  productsQuery,
  productsStateOf,
  withFilter,
  type ProductsState,
} from './public-products-core';

// The cosmetics list over the WHOLE catalog (Owner review of Step 2, point 4): counts, a price range and a page size are cut from every
// product the search found, never from one page. The old assertion (no price range, no counts, always 20 to a page, because the API gives
// none) is replaced by these: the API's own filters stay the API's, the rest is derived and must agree with what a click shows.

const stock = { state: 'IN_STOCK', leadTimeDaysMin: null, leadTimeDaysMax: null } as const;
const make = (
  index: number,
  category: string | null,
  brand: string | null,
  price: number,
): PublicProductCard => ({
  code: `p${index}`,
  name: `Sản phẩm ${index}`,
  category: category === null ? null : { code: category, name: category },
  brand,
  image: null,
  price: { priceVnd: String(price), listPriceVnd: null, discountPercent: null },
  priceMaxVnd: String(price),
  isNew: false,
  featured: false,
  stock,
});

// 8 products over a parent ("da") with a child ("da-mat"), a second category ("toc"), two brands and every price range, boundaries included.
const cards = [
  make(1, 'da', 'A', 499_999),
  make(2, 'da-mat', 'A', 500_000),
  make(3, 'da-mat', 'B', 999_999),
  make(4, 'toc', 'B', 1_000_000),
  make(5, 'toc', 'A', 1_999_999),
  make(6, 'da', 'B', 2_000_000),
  make(7, null, 'A', 3_000_000),
  make(8, 'toc', null, 100_000),
];
const head = {
  categories: [
    { code: 'da', parentCode: null },
    { code: 'da-mat', parentCode: 'da' },
    { code: 'toc', parentCode: null },
  ],
  brands: [
    { code: 'a', name: 'A' },
    { code: 'b', name: 'B' },
  ],
};
const state = (patch: Partial<ProductsState> = {}): ProductsState => ({
  ...EMPTY_PRODUCTS_STATE,
  ...patch,
});
const codes = (view: { items: PublicProductCard[] }) => view.items.map((item) => item.code);

test('a price is in exactly one range: the lower bound is in, the upper bound is out', () => {
  const ranges = ['lt500', '500-1000', '1000-2000', 'gte2000'] as const;
  for (const card of cards) {
    assert.equal(
      ranges.filter((range) => inPriceRange(card, range)).length,
      1,
      `price ${card.price.priceVnd}`,
    );
  }
  assert.equal(inPriceRange(cards[0]!, 'lt500'), true);
  assert.equal(inPriceRange(cards[1]!, '500-1000'), true);
  assert.equal(inPriceRange(cards[3]!, '1000-2000'), true);
  assert.equal(inPriceRange(cards[5]!, 'gte2000'), true);
});

test('no choice shows every product and counts every one', () => {
  const view = deriveCatalog(cards, head, state());
  assert.equal(view.total, 8);
  assert.equal(view.facets.all, 8);
  // A parent holds its children's products; a product without a category is in no category (only in "Tất cả").
  assert.deepEqual(view.facets.categories, { da: 4, 'da-mat': 2, toc: 3 });
  assert.deepEqual(view.facets.brands, { a: 4, b: 3 });
  assert.deepEqual(view.facets.prices, { lt500: 2, '500-1000': 2, '1000-2000': 2, gte2000: 2 });
});

test('a category includes its sub-categories, as the API does; an unknown one matches nothing', () => {
  assert.deepEqual(codes(deriveCatalog(cards, head, state({ category: 'da' }))), [
    'p1',
    'p2',
    'p3',
    'p6',
  ]);
  assert.deepEqual(codes(deriveCatalog(cards, head, state({ category: 'da-mat' }))), ['p2', 'p3']);
  assert.equal(deriveCatalog(cards, head, state({ category: 'nope' })).total, 0);
  assert.equal(deriveCatalog(cards, head, state({ brand: 'nope' })).total, 0);
});

test('the price filter is over every product, in the order the search gave', () => {
  const view = deriveCatalog(cards, head, state({ price: '500-1000' }));
  assert.deepEqual(codes(view), ['p2', 'p3']);
  assert.equal(view.total, 2);
  assert.deepEqual(codes(deriveCatalog(cards, head, state({ price: 'gte2000' }))), ['p6', 'p7']);
});

test('the choices combine, and every count is what a click would show', () => {
  const chosen = state({ category: 'da', brand: 'b', price: 'gte2000' });
  assert.deepEqual(codes(deriveCatalog(cards, head, chosen)), ['p6']);
  const view = deriveCatalog(cards, head, state({ category: 'da', brand: 'b' }));
  // For each facet, the number is the total of the list after clicking that row (the others kept).
  for (const range of ['lt500', '500-1000', '1000-2000', 'gte2000'] as const) {
    assert.equal(
      view.facets.prices[range],
      deriveCatalog(cards, head, state({ category: 'da', brand: 'b', price: range })).total,
      range,
    );
  }
  for (const brand of ['a', 'b']) {
    assert.equal(
      view.facets.brands[brand],
      deriveCatalog(cards, head, state({ category: 'da', brand })).total,
      brand,
    );
  }
  for (const category of ['da', 'da-mat', 'toc']) {
    assert.equal(
      view.facets.categories[category],
      deriveCatalog(cards, head, state({ category, brand: 'b' })).total,
      category,
    );
  }
});

test('the page size cuts the filtered list, not one page of it', () => {
  const many = Array.from({ length: 130 }, (_, index) => make(index, 'da', 'A', 600_000 + index));
  const first = deriveCatalog(many, head, state({ pageSize: 40, price: '500-1000' }));
  assert.equal(first.total, 130);
  assert.equal(first.items.length, 40);
  assert.equal(first.pageSize, 40);
  const last = deriveCatalog(many, head, state({ pageSize: 40, price: '500-1000', page: 4 }));
  assert.equal(last.items.length, 10);
  assert.equal(codes(last)[0], 'p120');
  assert.equal(deriveCatalog(many, head, state({ page: 7 })).items.length, 10);
  assert.equal(deriveCatalog(many, head, state({ page: 8 })).items.length, 0);
  assert.equal(lastPage(130, 40), 4);
  assert.equal(lastPage(130), 7);
});

test('two brands with one name cannot be told apart on a card: the catalog is not derived', () => {
  assert.equal(brandsAreDistinct(head.brands), true);
  assert.equal(
    brandsAreDistinct([
      { code: 'a', name: 'Lucy' },
      { code: 'b', name: 'Lucy' },
    ]),
    false,
  );
});

test('the address keeps the price and the size; the API never gets them', () => {
  const asked = productsStateOf({ price: '500-1000', pageSize: '40', brand: 'a', page: '2' });
  assert.deepEqual(asked, {
    price: '500-1000',
    pageSize: 40,
    q: '',
    category: '',
    brand: 'a',
    sort: 'featured',
    page: 2,
  });
  assert.equal(productsQuery(asked), '?brand=a&price=500-1000&pageSize=40&page=2');
  assert.equal(productsApiQuery(asked), '?brand=a&page=2');
  assert.equal(productsStateOf({ price: '1', pageSize: '25' }).price, undefined);
  assert.equal(productsStateOf({ pageSize: '20' }).pageSize, undefined);
  assert.equal(isPlainList(asked), false);
  assert.equal(isPlainList(state({ pageSize: 20 })), true);
  // A change of the price or the size starts again at the first page.
  assert.equal(withFilter(asked, { price: '' }).page, 1);
  assert.equal(productsQuery(withFilter(asked, { price: '', pageSize: 20 })), '?brand=a');
});

// ---- the whole catalog is read: every page of the search, the first page's answer for the head, no part presented as the whole

function answer(items: PublicProductCard[], total: number, page: number): PublicProductsResponse {
  return {
    hero: null,
    commitment: null,
    categories: head.categories.map((category) => ({
      ...category,
      name: category.code,
      image: null,
    })),
    brands: head.brands.map((brand) => ({ ...brand, logo: null, onHome: false, homeSortOrder: 0 })),
    items,
    page,
    pageSize: 20,
    total,
  };
}

function fakeApi(total: number, options: { failPage?: number } = {}) {
  const all = Array.from({ length: total }, (_, index) => make(index + 1, 'da', 'A', 1000 + index));
  const asked: string[] = [];
  const fetcher = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    asked.push(url.search);
    const page = Number(url.searchParams.get('page') ?? '1');
    if (page === options.failPage) return new Response('{}', { status: 500 });
    const body = answer(all.slice((page - 1) * 20, page * 20), total, page);
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return { fetcher, asked };
}

test('the whole catalog is read page by page, the category, brand and price kept out of the reads', async () => {
  const { fetcher, asked } = fakeApi(95);
  const read = await fetchPublicCatalog(
    'vi',
    state({
      q: 'kem',
      category: 'da',
      brand: 'a',
      price: 'lt500',
      pageSize: 40,
      sort: 'newest',
      page: 3,
    }),
    fetcher,
  );
  assert.ok(read && read.cards);
  assert.equal(read.cards.length, 95);
  assert.equal(new Set(read.cards.map((card) => card.code)).size, 95);
  assert.equal(asked.length, 5);
  for (const search of asked) {
    const query = new URLSearchParams(search);
    assert.equal(query.get('q'), 'kem');
    assert.equal(query.get('sort'), 'newest');
    for (const key of ['category', 'brand', 'price', 'pageSize'])
      assert.equal(query.has(key), false, key);
  }
  assert.deepEqual(asked.map((search) => new URLSearchParams(search).get('page') ?? '1').sort(), [
    '1',
    '2',
    '3',
    '4',
    '5',
  ]);
});

test('a page that cannot be read, or too many pages, never gives a part as the whole', async () => {
  const failing = await fetchPublicCatalog('vi', state(), fakeApi(95, { failPage: 3 }).fetcher);
  assert.ok(failing);
  assert.equal(failing.cards, null);
  const huge = fakeApi(20 * 51);
  const tooMany = await fetchPublicCatalog('vi', state(), huge.fetcher);
  assert.ok(tooMany);
  assert.equal(tooMany.cards, null);
  assert.equal(huge.asked.length, 1);
  const unreachable = await fetchPublicCatalog(
    'vi',
    state(),
    (async () => new Response('{}', { status: 500 })) as typeof fetch,
  );
  assert.equal(unreachable, null);
});

test('one page of results is the whole catalog without more reads', async () => {
  const { fetcher, asked } = fakeApi(7);
  const read = await fetchPublicCatalog('vi', state(), fetcher);
  assert.equal(read?.cards?.length, 7);
  assert.equal(asked.length, 1);
});
