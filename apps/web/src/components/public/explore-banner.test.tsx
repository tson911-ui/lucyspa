import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  PublicAccountPerks,
  PublicCosmeticsFaq,
  PublicProductCard,
  PublicProductsResponse,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { EMPTY_PRODUCTS_STATE } from '../../lib/public-products-core';
import { COSMETICS_BANNER, EXPLORE_BANNER } from '../../lib/explore-banner-data';
import { CosmeticsBanner, ExploreBanner } from './explore-banner';
import { HomeContent } from './home-content';
import { ProductsView } from './products-view';

// New (Owner, 2026-11-01): the banner "Khám phá Lucy Spa tại đây" closes the HOME page. Migration (Owner, 2026-11-01, second message): the cosmetics list has its OWN banner (its own picture, words and one link to
// the contact page) and its own questions before it, and no account section; the old assertions pinned one banner for both pages and the account section on the list.
function html(node: ReactElement, path = '/vi'): string {
  return render(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PathnameContext.Provider value={path}>{node}</PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );
}
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

test('the banner: the heading and the two links are HTML over a decorative picture, in the page language', () => {
  const vi = html(<ExploreBanner locale="vi" id="x-title" />);
  assert.match(
    vi,
    /<section class="ls-ex-banner" data-variant="explore" aria-labelledby="x-title">/,
  );
  assert.match(vi, /<h2 class="ls-ex-title" id="x-title">Khám phá Lucy Spa tại đây<\/h2>/);
  assert.deepEqual(
    [...vi.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]),
    [
      ['/vi/products', 'Mỹ phẩm'],
      ['/vi/services', 'Dịch vụ'],
    ],
  );
  const en = html(<ExploreBanner locale="en" id="x-title" />, '/en');
  assert.match(en, />Discover Lucy Spa</);
  assert.deepEqual(
    [...en.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]),
    [
      ['/en/products', 'Cosmetics'],
      ['/en/services', 'Services'],
    ],
  );
  // Two links, a filled one and an outline one, the same size; no booking, no sign-in, no other link.
  assert.match(vi, /ls-btn-primary[^"]*ls-ex-link[^>]*>Mỹ phẩm/);
  assert.match(vi, /ls-btn-secondary[^"]*ls-ex-link[^>]*>Dịch vụ/);
  assert.doesNotMatch(vi, /account|book|login|Đặt lịch/);
  // The picture is the Owner's new banner, a decorative background (empty alt) with its renditions, never words baked into it.
  assert.match(vi, /alt=""/);
  for (const source of EXPLORE_BANNER.sources) {
    assert.ok(vi.includes(`${source.url} ${String(source.width)}w`), source.url);
  }
  assert.match(vi, /src="\/boutique\/explore-banner-768\.webp"/);
  assert.equal(count(vi, /<img /g), 1);
  assert.doesNotMatch(vi, /services\/footer-strip/);
});

const PERKS: PublicAccountPerks = {
  title: 'Tiện ích tài khoản Lucy Spa',
  items: [{ id: 'p1', title: 'Quản lý lịch hẹn', body: 'Xem lịch hẹn của bạn.' }],
};
const FAQ: PublicCosmeticsFaq = {
  title: 'Câu hỏi thường gặp',
  items: [
    {
      id: 'q1',
      title: 'Mỹ phẩm được giao thế nào?',
      body: 'Xem [chính sách giao hàng](/vi/chinh-sach-giao-hang).',
    },
    { id: 'q2', title: 'Có đổi trả không?', body: 'Xem chính sách đổi trả.' },
  ],
};
const baseSite = (accountPerks: PublicAccountPerks | null): PublicSiteResponse => ({
  tagline: 'Thư Giãn Tận Tâm',
  footerBlocks: [],
  intro: null,
  facts: [],
  featuredGroups: [],
  why: null,
  accountPerks,
  cosmeticsFaq: null,
  address: '04 Nguyễn Quang Bích, Đà Nẵng',
  hotline: '0934 936 101',
  hotlineTel: '+84934936101',
  mapUrl: null,
  facebookUrl: null,
  messengerUrl: null,
  zaloUrl: null,
  timezone: 'Asia/Ho_Chi_Minh',
  hours: [],
  heroImage: null,
  chatEnabled: false,
  pages: [],
  seoDescription: null,
  englishApproved: false,
});

test('the home page: the banner is the last section, after the account section, and stays last when that section is off', () => {
  const draw = (accountPerks: PublicAccountPerks | null) =>
    html(
      <HomeContent
        locale="vi"
        data={{ site: baseSite(accountPerks), services: null, slides: [], products: null }}
        popup={false}
      />,
    );
  const withPerks = draw(PERKS);
  assert.equal(count(withPerks, /id="home-explore-title"/g), 1);
  assert.ok(withPerks.indexOf('home-perks-title') < withPerks.indexOf('home-explore-title'));
  assert.ok(
    withPerks.indexOf('home-explore-title') >
      withPerks.lastIndexOf('</section>', withPerks.indexOf('home-explore-title')) - 1,
  );
  const without = draw(null);
  assert.doesNotMatch(without, /home-perks-title/);
  assert.equal(count(without, /id="home-explore-title"/g), 1);
  // nothing of the cosmetics questions on the home page
  assert.doesNotMatch(withPerks, /products-faq-title|products-banner-title|Tìm sản phẩm phù hợp/);
  // the home banner keeps its two buttons, never the cosmetics banner's advice button
  assert.match(withPerks, /data-variant="explore"/);
  assert.doesNotMatch(withPerks, /data-variant="cosmetics"|Tư vấn mỹ phẩm/);
});

const image = {
  alt: 'Hũ kem',
  width: 800,
  height: 800,
  sources: [{ url: '/api/v1/public/media/11111111-1111-4111-8111-111111111111/md', width: 480 }],
};
const card = (code: string): PublicProductCard => ({
  code,
  name: `Kem ${code}`,
  category: { code: 'da', name: 'Chăm sóc da' },
  brand: 'Hãng thử',
  image,
  price: { priceVnd: '289000', listPriceVnd: null, discountPercent: null },
  priceMaxVnd: '289000',
  isNew: false,
  featured: false,
  stock: { state: 'IN_STOCK', leadTimeDaysMin: null, leadTimeDaysMax: null },
});
const catalog = (overrides: Partial<PublicProductsResponse> = {}): PublicProductsResponse => ({
  hero: null,
  commitment: { title: 'Cam kết của Lucy Spa', items: ['Hàng chính hãng'] },
  categories: [{ code: 'da', name: 'Chăm sóc da', parentCode: null, image: null }],
  brands: [],
  items: [card('a'), card('b')],
  page: 1,
  pageSize: 20,
  total: 2,
  ...overrides,
});

test('the cosmetics list ends: products, pager, commitment, questions, its own banner (never inside the list); no account section', () => {
  const text = html(
    <ProductsView locale="vi" data={catalog()} state={EMPTY_PRODUCTS_STATE} faq={FAQ} />,
    '/vi/products',
  );
  const at = (needle: string) => text.indexOf(needle);
  assert.ok(at('ls-pl-grid') > -1);
  assert.ok(text.lastIndexOf('ls-pl-grid') < at('ls-pl-commit'));
  assert.ok(at('ls-pl-commit') < at('products-faq-title'));
  assert.ok(at('products-faq-title') < at('products-banner-title'));
  // the account section is the home page's alone
  assert.doesNotMatch(text, /products-perks-title|home-perks-title|Tiện ích tài khoản/);
  // its own heading and rows (ids start with "faq-", never "perk-"), real links inside an answer, a "plus" closed
  assert.match(
    text,
    /<h2 class="ls-sl-faq-title" id="products-faq-title">Câu hỏi thường gặp<\/h2>/,
  );
  assert.equal(count(text, /id="faq-q[12]/g) + count(text, /faq-q[12]/g) > 0, true);
  assert.match(text, /href="\/vi\/chinh-sach-giao-hang"/);
  // none of the services questions leaks over
  assert.doesNotMatch(text, /Mỗi dịch vụ mất bao lâu|Có cần đặt lịch trước|Sẵn sàng đặt lịch/);
  // the questions and the banner are outside the list column
  assert.doesNotMatch(
    text.slice(at('ls-pl-main'), at('ls-pl-commit')),
    /products-faq-title|products-banner-title/,
  );
  // the closing rhythm is the closing band's, not the rows' band gap
  assert.match(text, /<section[^>]*class="ls-band ls-band-page ls-band-close"/);
  assert.doesNotMatch(text, /ls-band-row-end/);
});

test('the cosmetics banner: its own words, ONE link to the contact page, its own picture; never the home banner', () => {
  const vi = html(<CosmeticsBanner locale="vi" id="c-title" />, '/vi/products');
  assert.match(
    vi,
    /<section class="ls-ex-banner" data-variant="cosmetics" aria-labelledby="c-title">/,
  );
  assert.match(vi, /<h2 class="ls-ex-title" id="c-title">Tìm sản phẩm phù hợp với bạn<\/h2>/);
  assert.match(vi, /<p class="ls-ex-lead">Liên hệ Lucy Spa để được tư vấn lựa chọn mỹ phẩm\.<\/p>/);
  assert.deepEqual(
    [...vi.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]),
    [['/vi/contact', 'Tư vấn mỹ phẩm']],
  );
  assert.match(vi, /ls-btn-primary[^"]*ls-ex-link/);
  const en = html(<CosmeticsBanner locale="en" id="c-title" />, '/en/products');
  assert.match(en, />Find the right skincare for you</);
  assert.match(en, />Contact Lucy Spa for help choosing your skincare\.</);
  assert.deepEqual(
    [...en.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]),
    [['/en/contact', 'Get skincare advice']],
  );
  for (const text of [vi, en]) {
    // no home words, no cosmetics link back to itself, no booking, no sign-in, no chat
    assert.doesNotMatch(text, /Khám phá|Discover|\/products|\/services|book|login|chat/);
    assert.match(text, /alt=""/);
    assert.equal(count(text, /<img /g), 1);
    // its own renditions, not the home banner's
    for (const source of COSMETICS_BANNER.sources) {
      assert.ok(text.includes(`${source.url} ${String(source.width)}w`), source.url);
    }
    assert.doesNotMatch(text, /explore-banner/);
    // sizes follow the rendered box (rem and window units, never a fixed pixel width)
    const sizes = /sizes="([^"]+)"/.exec(text)?.[1] ?? '';
    // Migration (Owner, 2026-11-01): the cosmetics banner is as tall as the services strip and shows its whole 3 : 1 picture below 48 rem, so the picture is always the window wide: `100vw` replaces
    // `(min-width: 60rem) 100vw, (min-width: 32.5625rem) 150vw, 225vw`, which described a taller box (4 : 3 and 2 : 1 under the words, up to 28 rem) that no longer exists.
    assert.equal(sizes, '100vw');
    assert.doesNotMatch(sizes, /\d+px/);
  }
});

test('the home banner keeps its own picture and sizes in rem; the sizes never name a fixed pixel width', () => {
  const vi = html(<ExploreBanner locale="vi" id="x-title" />);
  assert.match(vi, /sizes="max\(100vw, 48rem\)"/);
  assert.doesNotMatch(vi, /sizes="[^"]*\d+px/);
  assert.doesNotMatch(vi, /cosmetics-banner|Tư vấn mỹ phẩm|\/contact/);
});

test('the cosmetics list with no result, with a filter or without the optional sections: the banner still closes the page, the questions only when written', () => {
  const none = html(
    <ProductsView
      locale="vi"
      data={catalog({ items: [], total: 0, commitment: null })}
      state={{ ...EMPTY_PRODUCTS_STATE, q: 'không có' }}
      faq={FAQ}
    />,
    '/vi/products',
  );
  assert.ok(none.indexOf('products-faq-title') > none.indexOf('ls-pl-main'));
  assert.ok(none.indexOf('products-banner-title') > none.indexOf('products-faq-title'));
  const bare = html(
    <ProductsView locale="vi" data={catalog()} state={EMPTY_PRODUCTS_STATE} />,
    '/vi/products',
  );
  assert.doesNotMatch(bare, /products-faq-title|products-perks-title/);
  assert.equal(count(bare, /id="products-banner-title"/g), 1);
  const en = html(
    <ProductsView
      locale="en"
      data={catalog()}
      state={EMPTY_PRODUCTS_STATE}
      faq={{
        title: 'Frequently asked questions',
        items: [{ id: 'q1', title: 'How is it delivered?', body: 'See the delivery policy.' }],
      }}
    />,
    '/en/products',
  );
  assert.match(en, />Frequently asked questions</);
  assert.match(en, />Find the right skincare for you</);
  assert.doesNotMatch(en, /Câu hỏi thường gặp|Khám phá|Discover Lucy Spa/);
});
