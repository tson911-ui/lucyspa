import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  PublicAccountPerks,
  PublicPageLink,
  PublicPageResponse,
  PublicProductCard,
  PublicProductsResponse,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { EMPTY_PRODUCTS_STATE } from '../../lib/public-products-core';
import { parsePublicSite } from '../../lib/public-site-core';
import { AccountPerks } from './account-perks';
import { HomeContent } from './home-content';
import { InfoPageView } from './info-view';
import { ProductsView } from './products-view';

// New (Owner, 2026-10-31, ninth pasted message): the account section is the Owner's content (since 2026-11-01 the home page's alone); the policy pages are
// drawn with every policy as tabs and say so when a page is not in the visitor's language.
function html(node: ReactElement, path = '/vi'): string {
  return render(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PathnameContext.Provider value={path}>{node}</PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );
}
const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

const PERKS = (): PublicAccountPerks => ({
  title: 'Tiện ích tài khoản Lucy Spa',
  items: [
    { id: 'p1', title: 'Quản lý lịch hẹn', body: 'Xem lịch hẹn của bạn.' },
    { id: 'p2', title: 'Cần hỗ trợ?', body: 'Chúng tôi giúp bạn. [Liên hệ](/{locale}/contact)' },
  ],
});

test('the section: the title is an h2, each row is a collapsed accordion row, a link in a text is a link of its own in the visitor language', () => {
  const vi = html(<AccountPerks locale="vi" perks={PERKS()} id="x-title" />);
  assert.match(vi, /<h2 class="ls-sl-faq-title" id="x-title">Tiện ích tài khoản Lucy Spa<\/h2>/);
  assert.equal(count(vi, /aria-expanded="false"/g), 2, 'two collapsed rows, none open at first');
  assert.match(vi, /<a href="\/vi\/contact">Liên hệ<\/a>/);
  assert.equal(count(vi, /<h3/g), 2, 'rows are h3 under the h2');
  const en = html(
    <AccountPerks
      locale="en"
      perks={{
        ...PERKS(),
        title: 'Account features',
        items: [{ id: 'p', title: 'Need help?', body: 'Ask us. [Contact](/{locale}/contact)' }],
      }}
      id="x-title"
    />,
    '/en',
  );
  assert.match(en, /<a href="\/en\/contact">Contact<\/a>/);
  assert.doesNotMatch(en, /Tiện ích|Liên hệ/);
});

test('a row whose text is not valid page markup is left out, never the section; a section with no row draws nothing', () => {
  const some = html(
    <AccountPerks
      locale="vi"
      perks={{
        ...PERKS(),
        items: [
          { id: 'bad', title: 'Hỏng', body: 'Có <script>x</script>' },
          { id: 'ok', title: 'Tốt', body: 'Nội dung tốt.' },
        ],
      }}
      id="x-title"
    />,
  );
  assert.doesNotMatch(some, /<script|Hỏng/);
  assert.match(some, /Tốt/);
  assert.equal(
    html(
      <AccountPerks
        locale="vi"
        perks={{ ...PERKS(), items: [{ id: 'bad', title: 'Hỏng', body: '# Đầu mục' }] }}
        id="x-title"
      />,
    ),
    '',
  );
});

// Migration (Owner, 2026-11-01, second message): the account section has no place any more (the home page's alone, the cosmetics list has its own questions and banner); the old assertions pinned HOME / COSMETICS / BOTH and `perksForPage`. The requirement that replaced them: the home page draws the section whatever an old stored place said, the cosmetics list never draws it, and a `placement` key is not read.
test('an old stored place is not read: the section parsed from the API has none, whatever it said', () => {
  for (const placement of ['HOME', 'COSMETICS', 'BOTH', 'FOOTER', undefined]) {
    const parsed = parsePublicSite({
      ...baseSite(null),
      accountPerks: { ...PERKS(), placement },
    });
    assert.equal(parsed?.accountPerks?.title, 'Tiện ích tài khoản Lucy Spa');
    assert.equal('placement' in (parsed?.accountPerks ?? {}), false);
  }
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

// Migration (Owner, 2026-11-01, second message): the account section has no place any more (the home page's alone, the cosmetics list has its own questions and banner); the old assertions pinned HOME / COSMETICS / BOTH and `perksForPage`. The requirement that replaced them: the home page draws the section whatever an old stored place said, the cosmetics list never draws it, and a `placement` key is not read.
test('the cosmetics list never draws the account section: not with results, not with none or a filter, not when the questions are on', () => {
  const faq = {
    title: 'Câu hỏi thường gặp',
    items: [{ id: 'q1', title: 'Giao hàng?', body: 'Xem chính sách.' }],
  };
  for (const props of [
    { data: catalog(), state: EMPTY_PRODUCTS_STATE },
    {
      data: catalog({ items: [], total: 0, commitment: null }),
      state: { ...EMPTY_PRODUCTS_STATE, q: 'không có' },
    },
  ]) {
    const text = html(<ProductsView locale="vi" faq={faq} {...props} />, '/vi/products');
    assert.doesNotMatch(text, /products-perks-title|home-perks-title|Tiện ích tài khoản/);
    assert.match(text, /id="products-faq-title"/);
  }
  // a section the API still sends is not a prop of the list: the page passes it nowhere
  assert.doesNotMatch(
    html(
      <ProductsView locale="vi" data={catalog()} state={EMPTY_PRODUCTS_STATE} />,
      '/vi/products',
    ),
    /ls-hm-perks|products-perks-title/,
  );
});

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

test('the home page: the section follows the products and is the only place it is drawn', () => {
  const draw = (accountPerks: PublicAccountPerks | null) =>
    html(
      <HomeContent
        locale="vi"
        data={{ site: baseSite(accountPerks), services: null, slides: [], products: catalog() }}
        popup={false}
      />,
    );
  const home = draw(PERKS());
  assert.equal(count(home, /id="home-perks-title"/g), 1);
  assert.ok(home.indexOf('home-products-title') < home.indexOf('home-perks-title'));
  assert.ok(home.indexOf('home-perks-title') < home.indexOf('home-explore-title'));
  assert.doesNotMatch(draw(null), /home-perks-title|ls-hm-perks/);
});

// ---- the policy page as tabs

const link = (
  slug: string,
  title: string,
  role: PublicPageLink['role'],
  language: 'vi' | 'en' = 'vi',
): PublicPageLink => ({
  slug,
  title,
  role,
  language,
});
const POLICIES: PublicPageLink[] = [
  link('chinh-sach-bao-mat', 'Chính sách bảo mật thông tin cá nhân', 'PRIVACY'),
  link('chinh-sach-giao-hang', 'Chính sách giao hàng', 'POLICY'),
  link('dieu-khoan-su-dung', 'Điều khoản sử dụng', 'TERMS'),
];
const page = (patch: Partial<PublicPageResponse> = {}): PublicPageResponse => ({
  slug: 'chinh-sach-giao-hang',
  role: 'POLICY',
  title: 'Chính sách giao hàng',
  body: '## Một\n\nNội dung một.\n\n## Hai\n\nNội dung hai.',
  language: 'vi',
  seoTitle: null,
  seoDescription: null,
  updatedAt: '2026-10-14T03:00:00.000Z',
  ...patch,
});

test("a policy page is drawn with every policy as tabs: pages' own addresses, the one being read marked, the order of the shop profile, the text and its table of contents beside", () => {
  const text = html(
    <InfoPageView locale="vi" page={page()} policies={POLICIES} />,
    '/vi/chinh-sach-giao-hang',
  );
  assert.match(text, /<nav class="ls-pol-tabs" aria-label="Chính sách">/);
  const tabs = text.slice(
    text.indexOf('ls-pol-tabs'),
    text.indexOf('</nav>', text.indexOf('ls-pol-tabs')),
  );
  assert.deepEqual(
    [...tabs.matchAll(/href="([^"]+)"/g)].map((m) => m[1]),
    ['/vi/chinh-sach-bao-mat', '/vi/chinh-sach-giao-hang', '/vi/dieu-khoan-su-dung'],
  );
  assert.equal(count(tabs, /aria-current="page"/g), 1);
  assert.match(tabs, /aria-current="page"[^>]*>Chính sách giao hàng<\/a>/);
  // the server's markup carries the small script that puts the current tab inside the row's own visible part before the first paint (row scroll only: no page scroll, no focus)
  const script = text.slice(text.indexOf('<script', text.indexOf('ls-pol-tabs')));
  assert.match(
    script,
    /^<script>\(function\(\)\{var s=document\.currentScript,u=s&&s\.previousElementSibling/,
  );
  assert.match(script, /scrollLeft=/);
  assert.doesNotMatch(
    script.slice(0, script.indexOf('</script>')),
    /scrollIntoView|focus\(|scrollTo\(|smooth/,
  );
  assert.equal(count(text, /<h1[ >]/g), 1);
  assert.match(text, /data-tabs="true"/);
  // the table of contents is in the same side column as the tabs, before the text
  assert.ok(text.indexOf('ls-info-side') < text.indexOf('ls-info-toc'));
  assert.ok(text.indexOf('ls-info-toc') < text.indexOf('ls-info-article'));
  // an English visitor gets the English path of every tab
  const en = html(
    <InfoPageView
      locale="en"
      page={page({ language: 'en', title: 'Delivery policy' })}
      policies={POLICIES.map((p) => ({ ...p, language: 'en' as const }))}
    />,
    '/en/chinh-sach-giao-hang',
  );
  assert.match(en, /href="\/en\/chinh-sach-bao-mat"/);
  assert.match(en, /aria-label="Policies"/);
  assert.doesNotMatch(en, /ls-info-main/, 'no notice: the page is in English');
});

test('a page that is not a policy, or not in the list, has no tabs; without the list the page is alone', () => {
  const about = html(
    <InfoPageView
      locale="vi"
      page={page({ slug: 'gioi-thieu', role: 'INFO' })}
      policies={POLICIES}
    />,
  );
  assert.doesNotMatch(about, /ls-pol-tabs|data-tabs/);
  assert.doesNotMatch(html(<InfoPageView locale="vi" page={page()} />), /ls-pol-tabs|data-tabs/);
  assert.doesNotMatch(
    html(<InfoPageView locale="vi" page={page()} policies={[]} />),
    /ls-pol-tabs|data-tabs/,
  );
});

test('Vietnamese text for an English visitor is said, not hidden: a notice, lang on the text, the path, the contents and the tabs', () => {
  const text = html(
    <InfoPageView
      locale="en"
      page={page({ language: 'vi' })}
      policies={POLICIES.map((p) => ({ ...p, language: 'vi' as const }))}
    />,
    '/en/chinh-sach-giao-hang',
  );
  assert.match(text, /This page is not available in English yet, so it is shown in Vietnamese\./);
  assert.match(text, /<article class="ls-info-article" lang="vi">/);
  assert.match(text, /<span lang="vi">Chính sách giao hàng<\/span>/, 'the path above the title');
  assert.match(text, /<ol lang="vi"><li><a href="#/, 'the table of contents list');
  assert.equal(
    count(text, /class="ls-pol-tab"[^>]*lang="vi"|lang="vi"[^>]*class="ls-pol-tab"/g) >= 3,
    true,
    'every tab',
  );
  // the page frame itself stays English
  assert.match(text, /aria-label="Policies"/);
  assert.match(text, /On this page/);
});
