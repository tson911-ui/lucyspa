import type {
  PublicPageIndexResponse,
  PublicPageResponse,
  PublicProductCard,
  PublicProductsResponse,
  PublicServiceDetailResponse,
  PublicServicesResponse,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import type { Locale } from '../i18n/locales';
import {
  parsePublicPage,
  parsePublicPageIndex,
  parsePublicServices,
  parsePublicSite,
  parseServiceDetail,
  type HomeData,
} from './public-site-core';
import {
  parseProductCodes,
  parseProductDetail,
  parsePublicCampaigns,
  parsePublicProducts,
  productsApiQuery,
  productsStateOf,
  isProductCode,
  PUBLIC_PRODUCTS_PAGE_SIZE,
  type ProductsState,
} from './public-products-core';
import { CATALOG_MAX_PAGES } from './public-catalog-core';
import { apiOrigin } from './season-server';
import { asPublicSlides, publicSlidesUrl } from './slider-core';
import {
  asPublicAnnouncements,
  NO_ANNOUNCEMENTS,
  publicAnnouncementsUrl,
  type AnnouncementBar,
} from './announcement-core';
import { ttlMemo, type Answer } from './ttl-memo';

/** A slow API must not hold a page for long: past this a section shows a notice instead. */
export const PUBLIC_FETCH_TIMEOUT_MS = 3_000;

async function read(
  path: string,
  fetcher: typeof fetch,
  memo = true,
  ttlMs?: number,
): Promise<{ status: number; body: unknown } | null> {
  const load = async (): Promise<Answer<{ status: number; body: unknown } | null>> => {
    try {
      const response = await fetcher(`${apiOrigin()}${path}`, {
        headers: { accept: 'application/json' },
        credentials: 'omit',
        signal: AbortSignal.timeout(PUBLIC_FETCH_TIMEOUT_MS),
        cache: 'no-store',
      });
      // A 404 is an answer (an unknown or paused service); other statuses and transport errors are failures.
      if (response.status === 404) return { value: { status: 404, body: null }, ok: true };
      if (response.status !== 200) return { value: null, ok: false };
      return { value: { status: 200, body: await response.json() }, ok: true };
    } catch {
      return { value: null, ok: false };
    }
  };
  // Remembered for a minute by the process (see ttlMemo); a caller-supplied fetcher (tests) is never memoized, and neither is a
  // visitor's free-text search (the memo holds 200 entries: an unbounded set of search words must not push the real pages out).
  return fetcher === fetch && memo
    ? ttlMemo(`public:${path}`, load, ttlMs === undefined ? {} : { ttlMs })
    : (await load()).value;
}

/** The announcement bar is remembered for 10 seconds (like the API's own answer), so a change in the admin shows on the next page load within about 20 seconds. */
export const ANNOUNCEMENT_MEMO_MS = 10_000;

/** The announcement bar for a language; any failure or malformed answer is "no bar" (the header then simply has no strip, never a gap). */
export async function fetchPublicAnnouncements(
  locale: Locale,
  fetcher: typeof fetch = fetch,
): Promise<AnnouncementBar> {
  const answer = await read(publicAnnouncementsUrl(locale), fetcher, true, ANNOUNCEMENT_MEMO_MS);
  return answer?.status === 200 ? asPublicAnnouncements(answer.body) : NO_ANNOUNCEMENTS;
}

/** The shop profile for a language, or null on any failure or malformed answer. */
export async function fetchPublicSite(
  locale: Locale,
  fetcher: typeof fetch = fetch,
): Promise<PublicSiteResponse | null> {
  const answer = await read(`/api/v1/public/site?locale=${locale}`, fetcher);
  return answer?.status === 200 ? parsePublicSite(answer.body) : null;
}

export async function fetchPublicServices(
  locale: Locale,
  fetcher: typeof fetch = fetch,
): Promise<PublicServicesResponse | null> {
  const answer = await read(`/api/v1/public/services?locale=${locale}`, fetcher);
  return answer?.status === 200 ? parsePublicServices(answer.body) : null;
}

/** One service: the detail, 'missing' when the API says there is no such visible service, null when it could not be read. */
export async function fetchPublicService(
  locale: Locale,
  code: string,
  fetcher: typeof fetch = fetch,
): Promise<PublicServiceDetailResponse | 'missing' | null> {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(code)) return 'missing';
  const answer = await read(
    `/api/v1/public/services/${encodeURIComponent(code)}?locale=${locale}`,
    fetcher,
  );
  if (answer?.status === 404) return 'missing';
  return answer?.status === 200 ? parseServiceDetail(answer.body) : null;
}

/**
 * One published information page: the page, 'missing' when the API says there is no such published page (a draft, an unpublished
 * page or an unknown address: a real 404), null when it could not be read (an unreachable API must show the error page, never a
 * remembered 404).
 */
export async function fetchPublicPage(
  locale: Locale,
  slug: string,
  fetcher: typeof fetch = fetch,
): Promise<PublicPageResponse | 'missing' | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return 'missing';
  const answer = await read(`/api/v1/public/pages/${slug}?locale=${locale}`, fetcher);
  if (answer?.status === 404) return 'missing';
  return answer?.status === 200 ? parsePublicPage(answer.body) : null;
}

/** The published pages for the sitemap (empty when they cannot be read). */
export async function fetchPublicPageIndex(
  fetcher: typeof fetch = fetch,
): Promise<PublicPageIndexResponse['items']> {
  const answer = await read('/api/v1/public/pages', fetcher);
  return (answer?.status === 200 ? parsePublicPageIndex(answer.body)?.items : null) ?? [];
}

/** One page of the cosmetics catalog for the address bar's state, or null when it could not be read. */
export async function fetchPublicProducts(
  locale: Locale,
  state: ProductsState,
  fetcher: typeof fetch = fetch,
  memo = true,
) {
  const query = productsApiQuery(state);
  const path = `/api/v1/public/products?locale=${locale}${query === '' ? '' : `&${query.slice(1)}`}`;
  // A campaign address is the visitor's own text like a search, so it is never remembered either.
  const answer = await read(path, fetcher, memo && state.q === '' && !state.campaign);
  return answer?.status === 200 ? parsePublicProducts(answer.body) : null;
}

/** How many pages are read at once when the whole catalog is read. */
const CATALOG_READ_BATCH = 6;
/** A reading of the whole catalog is remembered this long (like every public read), then refreshed while the old one is still served. */
const CATALOG_TTL_MS = 60_000;
/** The oldest reading still served while a newer one is being read (a catalog that is slow to read never makes a visitor wait twice). */
const CATALOG_STALE_MAX_MS = 300_000;
/** A reading that failed is remembered briefly: a struggling API is not asked 50 times a second. */
const CATALOG_FAILURE_TTL_MS = 5_000;
/** Readings kept at once (one per language, search words, sort and campaign): a visitor's free search words must not fill the memory. */
const CATALOG_MAX_READINGS = 12;
/** The longest a visitor waits for the whole catalog: after this the page is drawn without counts and price range, and the reading goes on for the next visitor. */
export const CATALOG_WAIT_MS = 1_500;
/** Page reads of the whole catalog in flight at once, over every search: a crowd of different searches cannot send the API more than this at a time. */
const CATALOG_MAX_CONCURRENT = 8;
/** Readings of the whole catalog under way at once (one per search): more than this and the page is drawn without counts (`slow`) instead of queueing another. */
const CATALOG_MAX_FLIGHTS = 16;

let activeReads = 0;
const waitingReads: (() => void)[] = [];
async function withReadSlot<T>(job: () => Promise<T>): Promise<T> {
  if (activeReads >= CATALOG_MAX_CONCURRENT)
    await new Promise<void>((resolve) => waitingReads.push(resolve));
  activeReads += 1;
  try {
    return await job();
  } finally {
    activeReads -= 1;
    waitingReads.shift()?.();
  }
}

/** Why the whole catalog is not there: it is bigger than `CATALOG_MAX_PAGES`, a page could not be read, the pages did not add up, or it is still being read. */
export type CatalogReason = 'too-large' | 'page-failed' | 'inconsistent' | 'slow';

export interface CatalogRead {
  /** The first page's answer: the hero, the commitment, the categories and the brands. */
  head: PublicProductsResponse;
  /** Every product of the search, or null (see `reason`). */
  cards: PublicProductCard[] | null;
  reason: CatalogReason | null;
}

/** One reading of every page of a search; null when even the first page cannot be read. Pages 2 and up are not put in the 200-entry memo (50 of them would push every other read out). */
async function readCatalog(
  locale: Locale,
  base: ProductsState,
  fetcher: typeof fetch,
  attempt = 1,
): Promise<CatalogRead | null> {
  const head = await fetchPublicProducts(locale, base, fetcher);
  if (head === null) return null;
  const pages = Math.max(1, Math.ceil(head.total / head.pageSize));
  if (pages === 1) return { head, cards: head.items, reason: null };
  if (pages > CATALOG_MAX_PAGES) return { head, cards: null, reason: 'too-large' };
  const rest: PublicProductCard[][] = [];
  let changed = false;
  for (let from = 2; from <= pages; from += CATALOG_READ_BATCH) {
    const numbers = Array.from(
      { length: Math.min(CATALOG_READ_BATCH, pages - from + 1) },
      (_, index) => from + index,
    );
    const answers = await Promise.all(
      numbers.map((page) =>
        withReadSlot(() => fetchPublicProducts(locale, { ...base, page }, fetcher, false)),
      ),
    );
    for (const answer of answers) {
      if (answer === null) return { head, cards: null, reason: 'page-failed' };
      if (answer.total !== head.total) changed = true;
      rest.push(answer.items);
    }
  }
  // A product that moved from one page to another while the pages were being read is counted once.
  const seen = new Set<string>();
  const cards = [head.items, ...rest].flat().filter((card) => {
    if (seen.has(card.code)) return false;
    seen.add(card.code);
    return true;
  });
  // The catalog changed while it was read (a product published or taken down): the pages do not add up to one list. Read again once; then say so.
  if (changed || cards.length !== head.total) {
    return attempt < 2
      ? readCatalog(locale, base, fetcher, attempt + 1)
      : { head, cards: null, reason: 'inconsistent' };
  }
  return { head, cards, reason: null };
}

const readings = new Map<string, { at: number; value: CatalogRead }>();
const flights = new Map<string, Promise<CatalogRead | null>>();
/** When each reading under way began: a visitor who arrives after the wait has already passed is not made to wait again. */
const flightStarts = new Map<string, number>();

/** For tests. */
export function clearCatalogReadings(): void {
  readings.clear();
  flights.clear();
  flightStarts.clear();
}

/**
 * Every product of a search (and its sort and campaign), not only one page: the first page's answer (which also carries the hero, the
 * commitment, the categories and the brands) and all the cards, so the server can count and filter over the whole catalog
 * (`deriveCatalog`). `cards` is null, with the `reason`, when the whole catalog is not there: the caller then says which choices are not
 * available (counts, price range) and shows everything else from the API's own pages, never a part presented as the whole. Null when even
 * the first page could not be read.
 *
 * A reading costs one request per page of 20 (6 at a time), so it is shared: one in flight per search (a burst of visitors waits for the same
 * reading), remembered 60 seconds, and an older reading (up to 5 minutes) is served while a new one is read. A visitor never waits longer than
 * `CATALOG_WAIT_MS`: when the reading is slower the page is drawn without counts and the reading goes on for the next visitor.
 */
export async function fetchPublicCatalog(
  locale: Locale,
  state: ProductsState,
  fetcher: typeof fetch = fetch,
  options: { now?: () => number; waitMs?: number } = {},
): Promise<CatalogRead | null> {
  // The category, the brand, the page, the price and the page size are the caller's: the catalog read is the search as a whole.
  const base: ProductsState = {
    q: state.q,
    category: '',
    brand: '',
    sort: state.sort,
    page: 1,
    ...(state.campaign ? { campaign: state.campaign } : {}),
  };
  // A caller-supplied fetcher (tests) is read at once and never remembered, like every other public read.
  if (fetcher !== fetch) return readCatalog(locale, base, fetcher);
  const now = options.now ?? Date.now;
  const key = `${locale}|${base.q}|${base.sort}|${base.campaign ?? ''}`;
  const kept = readings.get(key);
  const age = kept ? now() - kept.at : Number.POSITIVE_INFINITY;
  if (kept && age < (kept.value.cards ? CATALOG_TTL_MS : CATALOG_FAILURE_TTL_MS)) return kept.value;
  let flight = flights.get(key);
  if (!flight && flights.size >= CATALOG_MAX_FLIGHTS) {
    const head = await fetchPublicProducts(locale, base, fetcher);
    return head === null ? null : { head, cards: null, reason: 'slow' };
  }
  if (!flight) {
    flight = readCatalog(locale, base, fetcher)
      .catch(() => null)
      .then((value) => {
        if (value) {
          readings.delete(key);
          if (readings.size >= CATALOG_MAX_READINGS) {
            const oldest = readings.keys().next().value;
            if (oldest !== undefined) readings.delete(oldest);
          }
          readings.set(key, { at: now(), value });
        }
        return value;
      })
      .finally(() => {
        flights.delete(key);
        flightStarts.delete(key);
      });
    flights.set(key, flight);
    flightStarts.set(key, now());
  }
  if (kept?.value.cards && age < CATALOG_STALE_MAX_MS) return kept.value;
  const timeout = new Promise<'slow'>((resolve) => {
    const left = (options.waitMs ?? CATALOG_WAIT_MS) - (now() - (flightStarts.get(key) ?? now()));
    const timer = setTimeout(() => resolve('slow'), Math.max(0, left));
    timer.unref?.();
  });
  const answer = await Promise.race([flight, timeout]);
  if (answer !== 'slow') return answer;
  const head = await fetchPublicProducts(locale, base, fetcher);
  return head === null ? null : { head, cards: null, reason: 'slow' };
}

/**
 * The products of one page of the chosen size, read from the API's own pages (20 each: at most four are needed for a page of 60), with
 * the API's own filters (search, category, brand, sort, campaign): what the list shows when the whole catalog is not there. The price range is
 * not applied here (the API has none): the caller must not show this as a price-filtered list.
 */
export async function fetchPublicProductsWindow(
  locale: Locale,
  state: ProductsState,
  size: number,
  fetcher: typeof fetch = fetch,
): Promise<PublicProductsResponse | null> {
  const per = PUBLIC_PRODUCTS_PAGE_SIZE;
  const from = (state.page - 1) * size;
  const first = Math.floor(from / per) + 1;
  const last = Math.ceil((from + size) / per);
  const answers = await Promise.all(
    Array.from({ length: last - first + 1 }, (_, index) =>
      fetchPublicProducts(locale, { ...state, page: first + index }, fetcher),
    ),
  );
  const head = answers[0];
  if (!head || answers.some((answer) => answer === null)) return null;
  const items = answers.flatMap((answer) => answer?.items ?? []);
  const offset = from - (first - 1) * per;
  return { ...head, items: items.slice(offset, offset + size), page: state.page, pageSize: size };
}

/** The promotion campaigns running now (Wave 4 / P6-23), or null when they could not be read: the page then simply shows none. */
export async function fetchPublicCampaigns(locale: Locale, fetcher: typeof fetch = fetch) {
  const answer = await read(`/api/v1/public/campaigns?locale=${locale}`, fetcher);
  return answer?.status === 200 ? (parsePublicCampaigns(answer.body)?.campaigns ?? null) : null;
}

/**
 * Whether online ordering is open (the Owner's master switch "Bán online"). A failed or malformed read is "closed": the pages then
 * promise nothing the shop cannot keep (no "Mua ngay" while the shop is not selling online).
 */
export async function fetchOnlineOpen(fetcher: typeof fetch = fetch): Promise<boolean> {
  const answer = await read('/api/v1/online-sales', fetcher);
  const body = answer?.status === 200 ? answer.body : null;
  return (
    typeof body === 'object' && body !== null && (body as { enabled?: unknown }).enabled === true
  );
}

/**
 * Whether the shop has any published product, for the menus (the entry is left out while it has none). It is the first
 * page of the list in its default state, so the answer is the one the list page itself uses (remembered for a minute).
 * When the catalog cannot be read this is true: an outage must not hide the entry.
 */
export async function fetchHasPublicProducts(
  locale: Locale,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const data = await fetchPublicProducts(locale, productsStateOf({}), fetcher);
  return data === null || data.total > 0;
}

/** One product: the detail, 'missing' when the API says there is no such visible product, null when it could not be read. */
export async function fetchPublicProduct(
  locale: Locale,
  code: string,
  fetcher: typeof fetch = fetch,
) {
  if (!isProductCode(code)) return 'missing' as const;
  const answer = await read(
    `/api/v1/public/products/${encodeURIComponent(code)}?locale=${locale}`,
    fetcher,
  );
  if (answer?.status === 404) return 'missing' as const;
  return answer?.status === 200 ? parseProductDetail(answer.body) : null;
}

/** The codes of every visible product and those with an approved English text, for the sitemap (both empty when they cannot be read). */
export async function fetchPublicProductCodes(
  fetcher: typeof fetch = fetch,
): Promise<{ codes: string[]; english: string[] }> {
  const answer = await read('/api/v1/public/products/codes', fetcher);
  const parsed = answer?.status === 200 ? parseProductCodes(answer.body) : null;
  return { codes: parsed?.codes ?? [], english: parsed?.english ?? [] };
}

export async function fetchPublicSlidesServer(locale: Locale, fetcher: typeof fetch = fetch) {
  const answer = await read(publicSlidesUrl(locale), fetcher);
  return answer?.status === 200 ? asPublicSlides(answer.body) : [];
}

/** Everything the home page draws, read in parallel; a part that fails is null (slides: none). */
export async function loadHomeData(
  locale: Locale,
  fetcher: typeof fetch = fetch,
): Promise<HomeData> {
  const [site, services, slides, campaigns, onlineOpen, products] = await Promise.all([
    fetchPublicSite(locale, fetcher),
    fetchPublicServices(locale, fetcher),
    fetchPublicSlidesServer(locale, fetcher),
    fetchPublicCampaigns(locale, fetcher),
    fetchOnlineOpen(fetcher),
    fetchPublicProducts(locale, productsStateOf({}), fetcher),
  ]);
  return { site, services, slides, campaigns, onlineOpen, products };
}
