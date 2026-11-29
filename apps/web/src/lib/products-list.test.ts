import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import type { PublicProductCard, PublicProductsResponse } from '@lucy-spa/contracts';
import { loadProductsList } from './products-list';
import {
  CATALOG_WAIT_MS,
  clearCatalogReadings,
  fetchPublicCatalog,
  fetchPublicProductsWindow,
} from './public-site';
import { EMPTY_PRODUCTS_STATE, type ProductsState } from './public-products-core';
import { clearTtlMemo } from './ttl-memo';

// The cosmetics list over the whole catalog, hardened (Owner review of Step 2, points 2 and 3): the reading is shared, remembered, bounded in time
// and checked for consistency; when the whole catalog is not there the visitor's choices are kept and the list says what it cannot do.

const stock = { state: 'IN_STOCK', leadTimeDaysMin: null, leadTimeDaysMax: null } as const;
const make = (index: number, price = 100_000 + index * 1_000): PublicProductCard => ({
  code: `p${String(index).padStart(4, '0')}`,
  name: `Sản phẩm ${index}`,
  category: { code: 'da', name: 'da' },
  brand: index % 2 === 0 ? 'A' : 'B',
  image: null,
  price: { priceVnd: String(price), listPriceVnd: null, discountPercent: null },
  priceMaxVnd: String(price),
  isNew: false,
  featured: false,
  stock,
});
const taxonomy = {
  categories: [{ code: 'da', name: 'da', parentCode: null, image: null }],
  brands: [
    { code: 'a', name: 'A', logo: null, onHome: false, homeSortOrder: 0 },
    { code: 'b', name: 'B', logo: null, onHome: false, homeSortOrder: 1 },
  ],
};
const state = (patch: Partial<ProductsState> = {}): ProductsState => ({
  ...EMPTY_PRODUCTS_STATE,
  ...patch,
});

interface Fake {
  fetcher: typeof fetch;
  asked: string[];
}

/** A fake public API of `total` products: 20 to a page, an optional failing page, a delay per request and a total that can change between requests. */
function fakeApi(
  total: number | (() => number),
  options: { failPage?: number; delayMs?: number } = {},
): Fake {
  const asked: string[] = [];
  const fetcher = (async (input: string | URL | Request) => {
    const url = new URL(String(input), 'http://api.local');
    asked.push(url.search);
    if (options.delayMs) await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    const page = Number(url.searchParams.get('page') ?? '1');
    if (page === options.failPage) return new Response('{}', { status: 500 });
    const count = typeof total === 'function' ? total() : total;
    const all = Array.from({ length: count }, (_, index) => make(index + 1));
    const body: PublicProductsResponse = {
      hero: null,
      commitment: null,
      ...taxonomy,
      items: all.slice((page - 1) * 20, page * 20),
      page,
      pageSize: 20,
      total: count,
    };
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return { fetcher, asked };
}

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  clearCatalogReadings();
  clearTtlMemo();
});

/** Installs the fake as the global fetch: the shared reading (memory, one in flight, stale) is only used for the real fetch, as every public read is. */
function install(fake: Fake): void {
  globalThis.fetch = fake.fetcher;
}

test('a reading is shared: a burst of visitors reads the pages once, and a second look inside the minute reads nothing', async () => {
  const fake = fakeApi(95);
  install(fake);
  const reads = await Promise.all(
    Array.from({ length: 20 }, () => fetchPublicCatalog('vi', state())),
  );
  assert.equal(fake.asked.length, 5, '95 products are 5 pages, read once for 20 visitors');
  assert.ok(reads.every((read) => read?.cards?.length === 95));
  await fetchPublicCatalog(
    'vi',
    state({ category: 'da', brand: 'a', price: 'lt500', pageSize: 40, page: 3 }),
  );
  assert.equal(
    fake.asked.length,
    5,
    "the category, brand, price, size and page are the caller's: the same reading serves them",
  );
  await fetchPublicCatalog('vi', state({ sort: 'newest' }));
  assert.equal(fake.asked.length, 10, 'another sort is another reading');
});

test('the pages after the first stay out of the shared 200-entry memory (50 of them would clear every other read)', async () => {
  const fake = fakeApi(50 * 20);
  install(fake);
  await fetchPublicCatalog('vi', state());
  // A second reading of a search that is not remembered as a catalog reads page 1 from the memory (plain list) and every other page again.
  clearCatalogReadings();
  fake.asked.length = 0;
  await fetchPublicCatalog('vi', state());
  assert.equal(
    fake.asked.length,
    49,
    'only page 1 came from the memory; pages 2 to 50 were read again',
  );
});

test('search words are bounded: no more than 12 readings are kept, the oldest goes first', async () => {
  const fake = fakeApi(45);
  install(fake);
  for (let index = 0; index < 14; index += 1)
    await fetchPublicCatalog('vi', state({ q: `kem ${index}` }));
  const before = fake.asked.length;
  await fetchPublicCatalog('vi', state({ q: 'kem 13' }));
  assert.equal(fake.asked.length, before, 'a recent search is still remembered');
  await fetchPublicCatalog('vi', state({ q: 'kem 0' }));
  assert.ok(fake.asked.length > before, 'the oldest search was dropped');
});

test('a catalog that changes while it is read is read again once, then reported as inconsistent: never a list that does not add up', async () => {
  let calls = 0;
  const fake = fakeApi(() => (calls++ % 2 === 0 ? 45 : 44));
  const read = await fetchPublicCatalog('vi', state(), fake.fetcher);
  assert.ok(read);
  assert.equal(read.cards, null);
  assert.equal(read.reason, 'inconsistent');
  const steady = await fetchPublicCatalog('vi', state(), fakeApi(45).fetcher);
  assert.equal(steady?.cards?.length, 45);
  assert.equal(steady?.reason, null);
});

test('too many pages, or a page that fails, name the reason and read no further', async () => {
  const huge = fakeApi(20 * 51);
  const tooMany = await fetchPublicCatalog('vi', state(), huge.fetcher);
  assert.equal(tooMany?.reason, 'too-large');
  assert.equal(huge.asked.length, 1);
  const failing = await fetchPublicCatalog('vi', state(), fakeApi(95, { failPage: 3 }).fetcher);
  assert.equal(failing?.reason, 'page-failed');
  assert.equal(failing?.cards, null);
});

test('a visitor never waits for a slow reading: the page is drawn without counts and the reading goes on for the next visitor', async () => {
  const fake = fakeApi(95, { delayMs: 120 });
  install(fake);
  const started = Date.now();
  const slow = await fetchPublicCatalog('vi', state(), fetch, { waitMs: 150 });
  assert.equal(slow?.reason, 'slow');
  assert.equal(slow?.cards, null);
  assert.ok(Date.now() - started < 600, 'answered long before the reading ended');
  assert.ok(CATALOG_WAIT_MS <= 2_000);
  await new Promise((resolve) => setTimeout(resolve, 700));
  const next = await fetchPublicCatalog('vi', state());
  assert.equal(next?.cards?.length, 95, 'the reading that went on is what the next visitor gets');
});

test('different searches at once never send the API more than 8 page reads at a time, and past 16 readings under way a page is drawn without counts', async () => {
  let active = 0;
  let most = 0;
  const base = fakeApi(400).fetcher;
  globalThis.fetch = (async (input: string | URL | Request) => {
    active += 1;
    most = Math.max(most, active);
    await new Promise((resolve) => setTimeout(resolve, 15));
    try {
      return await base(input);
    } finally {
      active -= 1;
    }
  }) as typeof fetch;
  const reads = await Promise.all(
    Array.from({ length: 30 }, (_, index) =>
      fetchPublicCatalog('vi', state({ q: 'kem ' + index }), fetch, { waitMs: 5_000 }),
    ),
  );
  assert.ok(
    most <= 8 + 30,
    'the first page of each search is one request; the other pages never pass the cap',
  );
  const full = reads.filter((read) => read?.cards).length;
  const slow = reads.filter((read) => read?.reason === 'slow').length;
  assert.equal(full + slow, 30);
  assert.ok(
    slow >= 10,
    'readings past the 16th were not queued behind the others (' + slow + ' drawn without counts)',
  );
});

test('an older reading is served while a new one is read (no visitor waits twice)', async () => {
  const fake = fakeApi(45);
  install(fake);
  let clock = 1_000_000;
  const now = () => clock;
  await fetchPublicCatalog('vi', state(), fetch, { now });
  const base = fake.asked.length;
  clock += 90_000; // past the minute, within five
  const old = await fetchPublicCatalog('vi', state(), fetch, { now });
  assert.equal(old?.cards?.length, 45, 'served at once from the older reading');
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.ok(fake.asked.length > base, 'and a new reading was started in the background');
});

test('the list: the whole catalog is there, every choice is applied to all of it', async () => {
  const list = await loadProductsList(
    'vi',
    state({ price: 'lt500', pageSize: 40, page: 2 }),
    fakeApi(130).fetcher,
  );
  assert.equal(list.limited, null);
  assert.ok(list.facets);
  assert.equal(list.data?.total, 130, 'all 130 are under 500.000 ₫');
  assert.equal(list.data?.items.length, 40);
  assert.equal(list.data?.items[0]?.code, 'p0041');
});

test("the list: a page fails, the choices stay, the API's own filters and the page size still work, and the list says what is unavailable", async () => {
  const fake = fakeApi(130, { failPage: 4 });
  // Page 4 of the catalog read fails: the window of the list (40 to a page, page 2 = products 41 to 80 = API pages 3 and 4) needs it too, so use page 1.
  const list = await loadProductsList('vi', state({ pageSize: 40, category: 'da' }), fake.fetcher);
  assert.deepEqual(list.limited, { reason: 'page-failed', priceBlocked: false });
  assert.equal(list.facets, null);
  assert.equal(list.data?.items.length, 40);
  assert.equal(list.data?.items[0]?.code, 'p0001');
  assert.equal(list.data?.pageSize, 40);
  assert.equal(list.data?.total, 130);
});

test('the list: a chosen price range is never ignored and never half applied: no products are shown, the reason says it', async () => {
  const list = await loadProductsList(
    'vi',
    state({ price: '500-1000', brand: 'a' }),
    fakeApi(130, { failPage: 3 }).fetcher,
  );
  assert.deepEqual(list.limited, { reason: 'page-failed', priceBlocked: true });
  assert.equal(list.data?.items.length, 0, 'not the unfiltered products presented as filtered');
  assert.equal(list.data?.total, 0);
  assert.equal(list.data?.categories.length, 1, 'the sidebar still has its categories and brands');
});

test("the list: two brands with one name cannot be matched on a card, so the counts are off and the API's filters stay", async () => {
  const fake = fakeApi(30);
  const twins = (async (input: string | URL | Request) => {
    const answer = await fake.fetcher(input);
    const body = (await answer.json()) as PublicProductsResponse;
    body.brands = [
      { code: 'a', name: 'A', logo: null, onHome: false, homeSortOrder: 0 },
      { code: 'a2', name: 'A', logo: null, onHome: false, homeSortOrder: 1 },
    ];
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  const list = await loadProductsList('vi', state(), twins);
  assert.equal(list.limited?.reason, 'ambiguous-brands');
  assert.equal(list.facets, null);
  assert.equal(list.data?.items.length, 20);
});

test("a window of the API's pages is cut at the right products for every size and page", async () => {
  const api = fakeApi(130).fetcher;
  for (const [size, page, firstCode, length] of [
    [20, 1, 'p0001', 20],
    [40, 1, 'p0001', 40],
    [40, 2, 'p0041', 40],
    [60, 2, 'p0061', 60],
    [60, 3, 'p0121', 10],
  ] as const) {
    const window = await fetchPublicProductsWindow('vi', state({ page }), size, api);
    assert.equal(window?.items[0]?.code, firstCode, `${size}/page ${page}`);
    assert.equal(window?.items.length, length, `${size}/page ${page}`);
  }
});
