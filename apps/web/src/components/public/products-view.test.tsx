import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  PublicCampaign,
  PublicProductCard,
  PublicProductDetailResponse,
  PublicProductsResponse,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { EMPTY_PRODUCTS_STATE } from '../../lib/public-products-core';
import { ProductDetailView, ProductsView } from './products-view';

function html(node: ReactElement, path = '/vi/products'): string {
  return render(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PathnameContext.Provider value={path}>{node}</PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );
}

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

const image = {
  alt: 'Hũ kem',
  width: 800,
  height: 800,
  sources: [
    { url: '/api/v1/public/media/11111111-1111-4111-8111-111111111111/md', width: 480 },
    { url: '/api/v1/public/media/11111111-1111-4111-8111-111111111111/lg', width: 800 },
  ],
};
const stock = (state: 'IN_STOCK' | 'PRE_ORDER' | 'OUT_OF_STOCK') =>
  state === 'PRE_ORDER'
    ? ({ state, leadTimeDaysMin: 3, leadTimeDaysMax: 5 } as const)
    : ({ state, leadTimeDaysMin: null, leadTimeDaysMax: null } as const);
const card = (overrides: Partial<PublicProductCard> = {}): PublicProductCard => ({
  code: 'kem-duong',
  name: 'Kem dưỡng ẩm',
  category: { code: 'da', name: 'Chăm sóc da' },
  brand: 'Hãng thử',
  image,
  price: { priceVnd: '289000', listPriceVnd: null, discountPercent: null },
  priceMaxVnd: '289000',
  isNew: false,
  featured: false,
  stock: stock('IN_STOCK'),
  ...overrides,
});
const data = (overrides: Partial<PublicProductsResponse> = {}): PublicProductsResponse => ({
  hero: null,
  commitment: null,
  categories: [],
  brands: [],
  items: [card()],
  page: 1,
  pageSize: 20,
  total: 1,
  ...overrides,
});
const site: PublicSiteResponse = {
  tagline: 'Thư Giãn Tận Tâm',
  footerBlocks: [],
  intro: null,
  facts: [],
  featuredGroups: [],
  why: null,
  accountPerks: null,
  cosmeticsFaq: null,
  address: '04 Nguyễn Quang Bích, Đà Nẵng',
  hotline: '0934 936 101',
  hotlineTel: '+84934936101',
  mapUrl: null,
  facebookUrl: null,
  messengerUrl: null,
  zaloUrl: null,
  timezone: 'Asia/Ho_Chi_Minh',
  hours: [{ weekdays: [1, 2, 3, 4, 5, 6], closed: false, opensAt: '09:00', closesAt: '21:00' }],
  heroImage: null,
  chatEnabled: false,
  pages: [],
  seoDescription: null,
  englishApproved: false,
};

test('list: no hero from the Owner means a plain title; the page has exactly one h1', () => {
  const text = html(<ProductsView locale="vi" data={data()} state={EMPTY_PRODUCTS_STATE} />);
  assert.equal(count(text, /<h1\b/g), 1);
  assert.match(text, /<h1[^>]*>Mỹ phẩm<\/h1>/);
  // 04-products PNG pair: the head is always the banner (title, sentence, picture); with no Owner hero the picture is the unbranded still-life
  // illustration of the redesign (never presented as the shop or a product), and the sentence is the page's own.
  assert.match(text, /<section class="ls-pl-hero" aria-labelledby="products-title-h1">/);
  assert.ok(text.includes('Mỹ phẩm đang bán tại Lucy Spa, kèm giá niêm yết.'));
  assert.match(
    text,
    /<div class="ls-pl-hero-picture" aria-hidden="true"><img[^>]*src="\/boutique\/skincare-720\.webp"/,
  );
  assert.ok(!text.includes('ls-prod-commitment'), 'no commitment box');
  assert.ok(!text.includes('LUCY BEAUTY SELECTION'), 'nothing is copied from the reference');
  assert.ok(!text.includes('Tư vấn phù hợp'), 'no claim the Owner did not write');
  // No heading repeats the page title (an h2 "Sản phẩm" under the h1 "Mỹ phẩm"): the list band is named instead, and the toolbar
  // keeps the anchor the pager and the campaign button go to. No back control on this top-level page (B7).
  assert.doesNotMatch(text, /<h2[^>]*>Sản phẩm<\/h2>/);
  assert.match(text, /<section class="[^"]*ls-pl-body" aria-label="Sản phẩm">/);
  assert.match(text, /<div class="ls-pl-main" id="products-list">/);
  assert.doesNotMatch(text, /ls-back/);
  // The cards are the list's headings (h2 under the one h1); no eyebrow above a name.
  assert.match(
    text,
    /<h2 class="ls-pcard-name"><a title="Kem dưỡng ẩm" href="\/vi\/products\/kem-duong">Kem dưỡng ẩm<\/a><\/h2>/,
  );
  assert.doesNotMatch(text, /ls-pcard-meta/);
});

test('list: the Owner hero and commitment box appear, in the visitor language, with one h1 (the hero headline)', () => {
  const owner = data({
    hero: { title: 'Chăm da đúng cách', text: 'Chọn lọc.', image },
    commitment: { title: 'Cam kết', items: ['Dòng một', 'Dòng hai'] },
  });
  const text = html(<ProductsView locale="vi" data={owner} state={EMPTY_PRODUCTS_STATE} />);
  assert.equal(count(text, /<h1\b/g), 1);
  assert.match(text, /<h1[^>]*>Chăm da đúng cách<\/h1>/);
  assert.ok(text.includes('Chọn lọc.'));
  assert.ok(text.includes('alt="Hũ kem"'));
  // The Owner's picture replaces the illustration.
  assert.ok(text.includes('class="ls-pl-hero-picture"') && !text.includes('/boutique/skincare'));
  assert.ok(text.includes('Cam kết') && text.includes('Dòng một') && text.includes('Dòng hai'));
  // A hero without a headline keeps the page's own h1.
  const noTitle = html(
    <ProductsView
      locale="en"
      data={data({ hero: { title: null, text: 'Words only', image: null } })}
      state={EMPTY_PRODUCTS_STATE}
    />,
    '/en/products',
  );
  assert.equal(count(noTitle, /<h1\b/g), 1);
  assert.match(noTitle, /<h1[^>]*>Cosmetics<\/h1>/);
});

test('cards: image, category, name link, price, struck list price, percent, "Mới", stock line; never a quantity', () => {
  const items = [
    card({
      code: 'giam-gia',
      name: 'Tinh chất',
      price: { priceVnd: '329000', listPriceVnd: '389000', discountPercent: 15 },
      priceMaxVnd: '329000',
      isNew: true,
    }),
    card({ code: 'het', name: 'Hết sạch', stock: stock('OUT_OF_STOCK'), image: null }),
    card({ code: 'dat-truoc', name: 'Đặt trước', stock: stock('PRE_ORDER') }),
    card({
      code: 'nhieu',
      name: 'Nhiều loại',
      price: { priceVnd: '100000', listPriceVnd: null, discountPercent: null },
      priceMaxVnd: '250000',
    }),
  ];
  const text = html(
    <ProductsView locale="vi" data={data({ items, total: 4 })} state={EMPTY_PRODUCTS_STATE} />,
  );
  assert.equal(count(text, /<article\b/g), 4);
  assert.ok(text.includes('href="/vi/products/giam-gia"'));
  assert.ok(text.includes('<del>389.000 ₫</del>') && text.includes('329.000 ₫'));
  assert.ok(text.includes('-15%'));
  assert.ok(text.includes('>Mới<'));
  // B18: the labels are neutral (Mới outline, sale ink) and sold out is the warning status with its icon.
  assert.match(text, /<span class="ls-badge ls-badge-outline">Mới<\/span>/);
  assert.match(
    text,
    /<span class="ls-badge ls-badge-warning"><svg[^>]*>.*?<\/svg>Hết hàng<\/span>/,
  );
  assert.ok(text.includes('Đặt trước, dự kiến 3–5\u00a0ngày'));
  assert.ok(text.includes('từ 100.000 ₫'), 'a range reads "from"');
  assert.match(text, /<h2[^>]*class="[^"]*ls-pcard-name[^"]*"/);
  // A product card holds no button and no second link: the name's link is the card's one target (Owner answer 2). Migration (Owner, 2026-10-24): the old assertion counted the whole page and found no
  // button at all; the page now has two choose-one triggers (the sort, the page size) outside the cards. The requirement that replaced it is the card's: no button inside any card.
  assert.equal(
    count(text.replace(/<article class="ls-pcard">.*?<\/article>/g, ''), /<button\b/g),
    2,
  );
  for (const article of text.match(/<article class="ls-pcard">.*?<\/article>/g) ?? []) {
    assert.equal(count(article, /<button\b/g), 0);
  }
  assert.equal(count(text, /<article class="ls-pcard">.*?<\/article>/g), 4);
  for (const article of text.match(/<article class="ls-pcard">.*?<\/article>/g) ?? []) {
    assert.equal(count(article, /<a\b/g), 1);
  }
  // No stock quantity anywhere. The one number of products is the result count of the list (04-products PNG pair), named as such.
  assert.ok(!/còn \d+|tồn|quantity/i.test(text), 'no quantity anywhere');
  assert.match(text, /<p class="ls-pl-count" role="status">4 sản phẩm<\/p>/);
  // Said by the top bar (a desktop) and by the pager's summary (the phone's line of the PNG), and nowhere else.
  assert.equal(count(text, /\d+ sản phẩm/g), 2, 'the count is said by the bar and the pager only');
  // The first row of a card is the brand's name (04-products PNG pair); the labels share it.
  assert.match(
    text,
    /<span class="ls-pcard-brand" translate="no">Hãng thử<\/span><span class="ls-pcard-badges">/,
  );
  // A card without a picture shows a quiet placeholder icon, not a made-up photo.
  assert.ok(text.includes('<svg'));
});

// Old (07-2026 chip rows): category chips with a check, a second row of sub-categories, the phone's sheet. Replaced by the 04-products PNG pair
// (DESIGN.md 18): a desktop sidebar of links (the category tree and the brands) and, below 1024 px, the search and three selects. The business rule
// is the same: only the catalog's own filters, the chosen one marked, a sub-category under its parent, brands only when there are several.
test('filters: the sidebar lists the category tree and the brands as links with the chosen one marked; brands only when there are several', () => {
  const rich = data({
    categories: [
      { code: 'da', name: 'Chăm sóc da', parentCode: null, image: null },
      { code: 'rua', name: 'Sữa rửa mặt', parentCode: 'da', image: null },
      { code: 'mat-na', name: 'Mặt nạ', parentCode: null, image: null },
    ],
    brands: [{ code: 'b1', name: 'Hãng một', logo: null, onHome: false, homeSortOrder: 0 }],
  });
  const text = html(
    <ProductsView
      locale="vi"
      data={rich}
      state={{ ...EMPTY_PRODUCTS_STATE, category: 'rua', page: 3 }}
    />,
  );
  const side = text.slice(text.indexOf('<aside class="ls-pl-side"'), text.indexOf('</aside>'));
  assert.match(side, /aria-label="Lọc sản phẩm"/);
  assert.ok(side.includes('href="/vi/products?category=rua"'), 'the chosen filter, back at page 1');
  assert.match(
    side,
    /<a[^>]*aria-current="true"[^>]*><span class="ls-pl-label">Sữa rửa mặt<\/span><\/a>/,
  );
  // The sub-category sits under its parent and is indented; the parent is not announced as current.
  assert.match(
    side,
    /<li><a[^>]*><span class="ls-pl-label">Chăm sóc da<\/span><\/a><\/li><li class="ls-pl-option-child"><a[^>]*aria-current="true"/,
  );
  assert.equal(
    count(side, /aria-current="true"/g),
    1,
    'only the chosen category (one brand has no list)',
  );
  // Without the counts of the whole catalog (it could not be read) the sidebar has no price range and no counts: never a part as the whole.
  assert.doesNotMatch(side, /Khoảng giá|Dưới 500/);
  // There are no chip rows any more.
  assert.doesNotMatch(text, /ls-pills|ls-prod-chips|ls-prod-filter-button/);
  assert.ok(!text.includes('id="pl-brands"'), 'one brand is nothing to filter by');
  const many = html(
    <ProductsView
      locale="vi"
      data={{
        ...rich,
        brands: [
          ...rich.brands,
          { code: 'b2', name: 'Hãng hai', logo: null, onHome: false, homeSortOrder: 0 },
        ],
      }}
      state={EMPTY_PRODUCTS_STATE}
    />,
  );
  assert.ok(many.includes('id="pl-brands"') && many.includes('href="/vi/products?brand=b2"'));
  // Several brands: a brand control in the small-screen controls. Migration (Owner, 2026-10-24, the approved filter style for the whole customer site): the old assertion pinned a native
  // <select> with its <option>s. The requirement that replaced it: a choose-one control (a disclosure button named after the control; its rows exist only while the panel is open).
  assert.match(
    many,
    /<button type="button" class="ls-ps-trigger" aria-haspopup="dialog" aria-expanded="false" aria-label="Thương hiệu">/,
  );
  assert.doesNotMatch(many, /<select aria-label="Thương hiệu"/);
  const none = html(<ProductsView locale="vi" data={data()} state={EMPTY_PRODUCTS_STATE} />);
  assert.ok(
    !none.includes('ls-pl-side') && !none.includes('Danh mục'),
    'nothing to filter by: no sidebar, no category select',
  );
});

test('states: nothing published, nothing matches (with a way out), and a list that could not be read', () => {
  const empty = html(
    <ProductsView locale="vi" data={data({ items: [], total: 0 })} state={EMPTY_PRODUCTS_STATE} />,
  );
  assert.ok(empty.includes('Mỹ phẩm sắp có tại Lucy Spa.'));
  assert.ok(empty.includes('href="/vi/services"') && empty.includes('Xem dịch vụ'));
  assert.ok(!empty.includes('ls-prod-grid'));
  const noMatch = html(
    <ProductsView
      locale="vi"
      data={data({
        items: [],
        total: 0,
        categories: [{ code: 'da', name: 'Chăm sóc da', parentCode: null, image: null }],
      })}
      state={{ ...EMPTY_PRODUCTS_STATE, q: 'zzz', category: 'da' }}
    />,
  );
  assert.ok(noMatch.includes('Không có sản phẩm phù hợp'));
  assert.ok(noMatch.includes('href="/vi/products"') && noMatch.includes('Xóa bộ lọc'));
  const failed = html(<ProductsView locale="vi" data={null} state={EMPTY_PRODUCTS_STATE} />);
  assert.equal(count(failed, /<h1\b/g), 1);
  assert.ok(failed.includes('Mỹ phẩm'));
  assert.ok(failed.toLowerCase().includes('thử lại') || failed.includes('ls-page-notice'));
});

const detail = (overrides: Partial<PublicProductDetailResponse['product']> = {}) =>
  ({
    product: {
      code: 'kem-duong',
      name: 'Kem dưỡng ẩm',
      description: 'Dưỡng ẩm cho da.\nDùng mỗi tối.',
      sections: [],
      seoTitle: null,
      seoDescription: null,
      englishApproved: false,
      category: { code: 'da', name: 'Chăm sóc da' },
      brand: 'Hãng thử',
      images: [image, { ...image, alt: 'Mặt bên' }],
      variants: [
        {
          id: 'v1',
          sellOnline: true,
          label: '30 ml',
          price: { priceVnd: '80000', listPriceVnd: '100000', discountPercent: 20 },
          stock: stock('IN_STOCK'),
        },
        {
          id: 'v2',
          sellOnline: true,
          label: '50 ml',
          price: { priceVnd: '150000', listPriceVnd: null, discountPercent: null },
          stock: stock('PRE_ORDER'),
        },
      ],
      priceMaxVnd: '150000',
      isNew: true,
      featured: false,
      stock: stock('IN_STOCK'),
      ...overrides,
    },
    commitment: { title: 'Cam kết', items: ['Một dòng'] },
    related: [card({ code: 'khac', name: 'Sản phẩm khác' })],
  }) satisfies PublicProductDetailResponse;

// Old: one back chevron named for the list, no breadcrumb, an in-shop text block with the address and phone. Replaced by the 05-product-detail PNG
// pair: a breadcrumb (home, list, category, the product) and no in-shop block (a product bought in the shop has the call and the directions as the
// purchase block's own buttons). The business rules are the same: price per variant with its own stock, related products, the Owner's commitment.
test('detail: one h1, a breadcrumb, gallery, price per variant with its own stock, related; no buy button in the server markup', () => {
  const text = html(
    <ProductDetailView locale="vi" detail={detail()} site={site} />,
    '/vi/products/kem-duong',
  );
  assert.equal(count(text, /<h1\b/g), 1);
  assert.match(text, /<h1 class="ls-pdp-title">Kem dưỡng ẩm<\/h1>/);
  assert.equal(count(text, /class="ls-prod-thumb"/g), 2);
  assert.ok(
    text.includes('80.000 ₫') && text.includes('<del>100.000 ₫</del>') && text.includes('-20%'),
  );
  // The variants are one segmented control (no price box per variant); the price above follows the choice.
  assert.equal(count(text, /role="radio"/g), 2, 'a picker only when there are several variants');
  assert.match(
    text,
    /<div role="radiogroup" aria-label="Loại" class="ls-segmented ls-prod-variants"/,
  );
  // One way back: the path above the page (a named nav; the last entry is the page and is not a link), and no icon-only chevron as well.
  const trail = /<nav class="ls-trail" aria-label="Đường dẫn">(.*?)<\/nav>/.exec(text)?.[1] ?? '';
  assert.match(trail, /<a href="\/vi">Trang chủ<\/a>/);
  assert.match(trail, /<a href="\/vi\/products">Mỹ phẩm<\/a>/);
  assert.match(trail, /<a href="\/vi\/products\?category=da">Chăm sóc da<\/a>/);
  assert.match(trail, /<li aria-current="page"><span>Kem dưỡng ẩm<\/span><\/li>/);
  assert.doesNotMatch(text, /aria-label="Quay lại Mỹ phẩm"/);
  // The brand is the small line above the name; the price and the availability are two labelled facts.
  assert.match(text, /<p class="ls-pdp-brand" translate="no">Hãng thử<\/p><h1/);
  assert.match(text, /<p class="ls-pdp-fact-label">Giá sản phẩm<\/p>/);
  // The availability line belongs to the chosen variant and is drawn in every state, from the variant's own stock state (the pre-order one is a choice in the picker).
  // Old: an in-stock variant said nothing (`doesNotMatch(/class="ls-prod-stock"/)`). Requirement (Owner, 2026-10-22): the status is real data and is always said.
  // New: "Còn hàng" as a success pill with its icon and words, never a quantity; the short line under the name is absent because this product has no approved short text.
  assert.match(
    text,
    /<p class="ls-prod-stock" data-state="IN_STOCK"><span class="ls-badge ls-badge-success">.*?Còn hàng<\/span><\/p>/,
  );
  assert.doesNotMatch(text, /ls-pdp-lede/);
  // Old: a variant was one line, `>50 ml<`. Requirement (v2, DESIGN.md 18.0.3): the box carries the name over its price, both in the option's name.
  assert.match(
    text,
    /role="radio" aria-checked="false"[^>]*><span class="ls-segment-label">50 ml<\/span> <span class="ls-segment-detail">150\.000 ₫<\/span><\/button>/,
  );
  // The facts under the buy row hold only what the catalog gives: the brand, the chosen variant's own label (under the variants' heading,
  // not "Dung tích": the read has no size field) and the product code, which is the address of the page.
  assert.match(
    text,
    /<dl class="ls-pdp-specs"><div class="ls-pdp-spec"><dt>Thương hiệu<\/dt><dd translate="no">Hãng thử<\/dd><\/div><div class="ls-pdp-spec"><dt>Loại<\/dt><dd>30 ml<\/dd><\/div><div class="ls-pdp-spec"><dt>Mã sản phẩm<\/dt><dd translate="no">kem-duong<\/dd><\/div><\/dl>/,
  );
  // The tabs carry the gliding underline (a mark, placed in the browser; no state in the server markup).
  assert.match(text, /<span class="ls-tab-indicator" aria-hidden="true"><\/span>/);
  assert.ok(text.includes('Dưỡng ẩm cho da.'));
  assert.ok(text.includes('Sản phẩm cùng danh mục') && text.includes('href="/vi/products/khac"'));
  assert.ok(text.includes('Cam kết') && text.includes('Một dòng'));
  // The old in-shop text block (address, phone, hours) is not drawn.
  assert.ok(!text.includes('ls-prod-store') && !text.includes('Mua trực tiếp tại cửa hàng'));
  assert.ok(!text.includes('04 Nguyễn Quang Bích'));
  // The server markup has no cart, no buy button and no form: the purchase block is a client island that reads the shop and the session.
  assert.ok(!/Mua ngay|Thêm vào giỏ|Add to cart|Buy now|name="quantity"/i.test(text));
  assert.ok(!/<form\b/.test(text));
});

// Old: the related products were a scroll row (a snap track). Replaced by the 05 PNG pair: horizontal cards in a grid (four across from 1280 px) and a
// link "Xem tất cả" to the category. The gallery arrows (named, the first disabled at the start) and the absence of arrows with one picture stay.
test('detail (C12): no alternating bands, the gallery has arrows with names, the related products are a grid of row cards with a link to all', () => {
  const text = html(
    <ProductDetailView locale="vi" detail={detail()} site={site} />,
    '/vi/products/kem-duong',
  );
  assert.doesNotMatch(text, /ls-band--(base|alt)/);
  // Two pictures: the arrows are named, the first is disabled at the start, the second is not.
  assert.match(text, /<button[^>]*data-side="start"[^>]*aria-label="Ảnh trước"[^>]*disabled=""/);
  assert.match(text, /<button[^>]*data-side="end"[^>]*aria-label="Ảnh tiếp theo"(?![^>]*disabled)/);
  // Migration (Owner, 2026-10-26, motion system): the related products are a reveal group, so each item carries `data-reveal-item` (the group wrapper takes no part in the layout). Old requirement: the grid's
  // first child is a plain `li`. New requirement: the same grid of row cards, each in an `li` that the group may reveal.
  assert.match(
    text,
    /<ul class="ls-pdp-rel-grid"><li data-reveal-item=""><article class="ls-pcard" data-layout="row">/,
  );
  assert.doesNotMatch(text, /ls-snap-track/);
  assert.match(text, /<a class="ls-pdp-all" href="\/vi\/products\?category=da">Xem tất cả/);
  // One picture: no arrows, no row of small pictures.
  const one = html(
    <ProductDetailView locale="vi" detail={detail({ images: [image] })} site={site} />,
    '/vi/products/kem-duong',
  );
  assert.doesNotMatch(one, /data-side=|ls-prod-thumbs/);
  // Nothing to say about the product, the shop or a commitment: those bands are not drawn.
  const bare = html(
    <ProductDetailView
      locale="vi"
      detail={{ ...detail({ description: null, sections: [] }), commitment: null, related: [] }}
      site={null}
    />,
    '/vi/products/kem-duong',
  );
  assert.doesNotMatch(bare, /ls-band--(base|alt)|ls-pdp-about|ls-pdp-related|ls-pdp-commit/);
});

// New (05-product-detail PNG pair): the description and the sections the shop wrote are tabs from 768 px and an accordion with the first row open
// below it, both drawn by the kit; the stylesheet shows one of them. The business rule is the old one: only what the shop wrote is drawn.
test('detail: the description and the sections are tabs and an accordion (the first open); none, no band', () => {
  const text = html(
    <ProductDetailView
      locale="vi"
      detail={detail({ sections: [{ key: 'usage', text: 'Thoa mỗi tối.' }] })}
      site={null}
    />,
    '/vi/products/kem-duong',
  );
  assert.match(text, /<div class="ls-pdp-tabs"><div class="ls-tabs"/);
  assert.equal(count(text, /role="tab"/g), 2);
  assert.match(text, /role="tab"[^>]*aria-selected="true"[^>]*>Mô tả sản phẩm</);
  assert.match(text, /<div class="ls-pdp-acc">/);
  assert.match(
    text,
    /aria-expanded="true"[^>]*><span class="ls-accordion-title">Mô tả sản phẩm<\/span>/,
  );
  assert.match(
    text,
    /aria-expanded="false"[^>]*><span class="ls-accordion-title">Cách dùng<\/span>/,
  );
  const none = html(
    <ProductDetailView
      locale="vi"
      detail={detail({ description: null, sections: [] })}
      site={null}
    />,
  );
  assert.doesNotMatch(none, /ls-pdp-about|role="tab"/);
});

// Old: category chips from 640 px with the brand as a select and a second row of sub-categories. Replaced by the 04 PNG pair: below 1024 px the
// search and three selects (brand, category, sort); the sort is also in the desktop's top bar. Every control builds an address, so a filtered list
// can be shared; the chosen option is selected.
test('list (04 PNG): the small-screen controls are the search and three selects that carry the whole state', () => {
  const rich = data({
    categories: [
      { code: 'da', name: 'Chăm sóc da', parentCode: null, image: null },
      { code: 'rua', name: 'Sữa rửa mặt', parentCode: 'da', image: null },
    ],
    brands: [
      { code: 'b1', name: 'Hãng một', logo: null, onHome: false, homeSortOrder: 0 },
      { code: 'b2', name: 'Hãng hai', logo: null, onHome: false, homeSortOrder: 0 },
    ],
  });
  const start = html(<ProductsView locale="vi" data={rich} state={EMPTY_PRODUCTS_STATE} />);
  const tools = /<div class="ls-pl-tools">(.*?)<div class="ls-pl-bar">/.exec(start)?.[1] ?? '';
  assert.match(tools, /role="search" aria-label="Tìm mỹ phẩm"/);
  // Migration (Owner, 2026-10-24, the approved filter style for the whole customer site): the old assertions pinned three native <select>s with their <option>s and the chosen option `selected`.
  // The requirement that replaced them: three choose-one controls in the filter style, each a disclosure button that shows its own name until something is chosen (the sort always shows its
  // order); the rows are real radios drawn only while the panel is open (pinned in ui/pill-select.test.tsx and by the browser checks); what is applied is also said by removable chips.
  const trigger = (name: string, text: string, extra = '') =>
    new RegExp(
      `<button type="button" class="ls-ps-trigger" aria-haspopup="dialog" aria-expanded="false" aria-label="${name}"${extra}><span class="ls-ps-value">${text}</span>`,
    );
  assert.match(tools, trigger('Thương hiệu', 'Thương hiệu'));
  assert.match(tools, trigger('Danh mục', 'Danh mục'));
  assert.match(tools, trigger('Sắp xếp: Nổi bật', 'Nổi bật'));
  assert.doesNotMatch(
    tools,
    /<select|<option|ls-ps-chips/,
    'no native select, no chips while nothing is applied',
  );
  // A sub-category is a row one step in inside the category panel (drawn while it is open; its `indent` is pinned in ui/pill-select.test.tsx).
  const chosen = html(
    <ProductsView
      locale="vi"
      data={rich}
      state={{ ...EMPTY_PRODUCTS_STATE, category: 'da', brand: 'b2' }}
    />,
  );
  const chosenTools =
    /<div class="ls-pl-tools">(.*?)<div class="ls-pl-bar">/.exec(chosen)?.[1] ?? '';
  assert.match(chosenTools, trigger('Thương hiệu: Hãng hai', 'Hãng hai', ' data-selected="true"'));
  assert.match(
    chosenTools,
    trigger('Danh mục: Chăm sóc da', 'Chăm sóc da', ' data-selected="true"'),
  );
  assert.match(
    chosenTools,
    /<button type="button" class="ls-ps-chip" aria-label="Bỏ lọc Thương hiệu: Hãng hai"><span>Hãng hai<\/span>/,
  );
  assert.match(chosenTools, /<button type="button" class="ls-ps-clear">Xóa bộ lọc<\/button>/);
  // A sidebar link carries the whole state, so the list can be shared.
  assert.match(
    chosen,
    /<a aria-current="true" href="\/vi\/products\?category=da&amp;brand=b2"[^>]*><span class="ls-pl-label">Chăm sóc da<\/span><\/a>/,
  );
  // The desktop's top bar has the count and the sort; "clear filters" shows only while a filter or a search is on.
  assert.match(chosen, /<p class="ls-pl-count" role="status">1 sản phẩm<\/p>/);
  assert.match(chosen, /<a class="ls-pl-reset" href="\/vi\/products"[^>]*>Xóa bộ lọc<\/a>/);
  assert.ok(!start.includes('ls-pl-reset'));
  // Nothing to filter by: no category or brand select (the search and the sort stay).
  const bare = html(<ProductsView locale="vi" data={data()} state={EMPTY_PRODUCTS_STATE} />);
  assert.doesNotMatch(bare, /aria-label="Danh mục"|aria-label="Thương hiệu"/);
  assert.match(bare, /aria-label="Sắp xếp: Nổi bật"/);
});

// New (Owner round 3, 2026-10-22): the short line under the name comes only from the shop-approved search description; every stock state is said, from the variant's own state.
// Migrated (Owner, 2026-10-24, third order): round 3 also drew the AI-illustration label ("Ảnh minh họa" / "Illustration") on a picture under /boutique/. Requirement that replaced it:
// no label over any customer picture. New: the same product pictures draw no label, in both languages.
test('detail (round 3): short line only from the approved description, no label over any picture, every stock state said', () => {
  const plain = html(
    <ProductDetailView locale="vi" detail={detail()} site={site} />,
    '/vi/products/kem-duong',
  );
  assert.ok(!plain.includes('ls-pdp-lede') && !plain.includes('ls-illus-tag'));
  const approved = detail({
    seoDescription: 'Một câu ngắn do cửa hàng duyệt.',
    images: [
      {
        alt: '',
        width: 1200,
        height: 900,
        sources: [
          { url: '/boutique/cream-720.webp', width: 720 },
          { url: '/boutique/cream-1200.webp', width: 1200 },
        ],
      },
    ],
  });
  const withLede = html(
    <ProductDetailView locale="vi" detail={approved} site={site} />,
    '/vi/products/kem-duong',
  );
  assert.match(
    withLede,
    /<h1 class="ls-pdp-title">Kem dưỡng ẩm<\/h1><p class="ls-pdp-lede">Một câu ngắn do cửa hàng duyệt\.<\/p>/,
  );
  assert.doesNotMatch(withLede, /ls-illus-tag|Ảnh minh họa/);
  const english = html(
    <ProductDetailView locale="en" detail={approved} site={site} />,
    '/en/products/kem-duong',
  );
  assert.doesNotMatch(english, /ls-illus-tag|>Illustration</);
  // Pre-order and sold-out variants are said in the same slot; an in-stock one is a pill.
  const states = html(
    <ProductDetailView
      locale="vi"
      detail={detail({ variants: detail().product.variants.slice(1) })}
      site={site}
    />,
    '/vi/products/kem-duong',
  );
  assert.match(states, /<p class="ls-prod-stock" data-state="PRE_ORDER">.*?Đặt trước/);
});

// New (Owner, 2026-10-24, the approved filter style for the whole customer site): more than five variants do not fit one segmented row, and used to get a native select (C46); they get the
// customer's choose-one control now (a form value: the box of the form's own shape, closes on choice), named after the variants' label, showing the variant in use. Not reachable with the scratch
// data in a browser (no product has more than five variants), so this is the check.
test('detail: above five variants the picker is the choose-one control, not a native select', () => {
  const base = detail();
  const variants = Array.from({ length: 6 }, (_, index) => ({
    id: `v${String(index)}`,
    sellOnline: true,
    label: `Loại ${String(index + 1)}`,
    price: { priceVnd: String(50000 + index * 1000), listPriceVnd: null, discountPercent: null },
    stock: stock('IN_STOCK'),
  }));
  const text = html(
    <ProductDetailView
      locale="vi"
      detail={{ ...base, product: { ...base.product, variants }, related: [], commitment: null }}
      site={null}
    />,
    '/vi/products/kem-duong',
  );
  assert.doesNotMatch(text, /<select/);
  assert.equal(count(text, /role="radio"/g), 0, 'not the segmented row');
  assert.match(
    text,
    /<button type="button" id="[^"]*" class="ls-ps-trigger" aria-haspopup="dialog" aria-expanded="false" aria-label="[^"]*: Loại 1"[^>]*><span class="ls-ps-value">Loại 1<\/span>/,
  );
  assert.match(text, /<span class="ls-ps ls-ps-field" data-open="false">/);
});

test('detail: one variant has no picker; no picture shows a placeholder; no shop profile means no store block', () => {
  const single = detail({
    images: [],
    variants: [
      {
        id: 'v1',
        sellOnline: true,
        label: null,
        price: { priceVnd: '60000', listPriceVnd: null, discountPercent: null },
        stock: stock('OUT_OF_STOCK'),
      },
    ],
    priceMaxVnd: '60000',
    isNew: false,
  });
  const text = html(
    <ProductDetailView
      locale="vi"
      detail={{ ...single, related: [], commitment: null }}
      site={null}
    />,
    '/vi/products/kem-duong',
  );
  assert.equal(count(text, /role="radio"/g), 0);
  assert.equal(count(text, /class="ls-prod-thumb"/g), 0);
  // The flat placeholder has the frame of a picture and keeps the card's photo name, so the card still travels into it.
  assert.match(text, /<div class="ls-prod-slide" data-empty="true" aria-hidden="true">/);
  // Sold out is said once in the availability line, with the warning icon; no disabled button stands in the buy slot.
  assert.match(
    text,
    /<p class="ls-prod-stock" data-state="OUT_OF_STOCK"><svg[^>]*>.*?<\/svg>Hết hàng<\/p>/,
  );
  assert.doesNotMatch(text, /disabled=""[^>]*>Hết hàng/);
  assert.ok(text.includes('Hết hàng'));
  // The facts list draws only what exists: this variant has no label, so only the brand and the code remain (never an invented size).
  assert.match(
    text,
    /<dl class="ls-pdp-specs"><div class="ls-pdp-spec"><dt>Thương hiệu<\/dt>.*?<\/div><div class="ls-pdp-spec"><dt>Mã sản phẩm<\/dt>.*?<\/div><\/dl>/,
  );
  assert.ok(!text.includes('<dt>Loại</dt>'));
  const unbranded = html(
    <ProductDetailView
      locale="vi"
      detail={{ ...single, product: { ...single.product, brand: null }, related: [] }}
      site={null}
    />,
    '/vi/products/kem-duong',
  );
  assert.ok(!unbranded.includes('<dt>Thương hiệu</dt>'), 'no brand, no row');
  assert.ok(unbranded.includes('<dt>Mã sản phẩm</dt>'));
  // A sold-out variant in a picker says so under its name, where a variant on sale says its price.
  const picker = detail();
  const soldOutPicker = html(
    <ProductDetailView
      locale="vi"
      detail={{
        ...picker,
        product: {
          ...picker.product,
          variants: [
            picker.product.variants[0]!,
            { ...picker.product.variants[1]!, stock: stock('OUT_OF_STOCK') },
          ],
        },
      }}
      site={null}
    />,
    '/vi/products/kem-duong',
  );
  assert.match(
    soldOutPicker,
    /<span class="ls-segment-label">50 ml<\/span> <span class="ls-segment-detail">Hết hàng<\/span>/,
  );
  assert.ok(!text.includes('Mua trực tiếp tại cửa hàng'));
  assert.ok(!text.includes('Sản phẩm cùng danh mục'));
  assert.ok(text.includes('<svg'), 'a quiet placeholder, never a made-up photo');
  const failed = html(<ProductDetailView locale="vi" detail={null} site={site} />);
  assert.equal(count(failed, /<h1\b/g), 1);
});

// Old: the English page also drew the English in-shop block and the "Back to Cosmetics" chevron; both are gone (see the Vietnamese detail test).
test('the English page uses English wording: the path, the labels, the pre-order line', () => {
  const text = html(
    <ProductDetailView locale="en" detail={detail()} site={site} />,
    '/en/products/kem-duong',
  );
  assert.match(text, /<nav class="ls-trail" aria-label="Breadcrumb">/);
  assert.match(text, /<a href="\/en">Home<\/a>/);
  assert.match(text, /<a href="\/en\/products">Cosmetics<\/a>/);
  assert.ok(text.includes('Price') && text.includes('Product description'));
  assert.ok(!text.includes('Buy in the shop') && !text.includes('Back to Cosmetics'));
  const preOrder = detail({ variants: [detail().product.variants[1]!] });
  assert.ok(
    html(
      <ProductDetailView locale="en" detail={preOrder} site={site} />,
      '/en/products/x',
    ).includes('Pre-order, expected 3–5\u00a0days'),
  );
  assert.ok(text.includes('href="/en/products/khac"'));
});

const campaign = (overrides: Partial<PublicCampaign> = {}): PublicCampaign => ({
  slug: 'ngay-hoi-lam-dep',
  name: 'Ngày hội làm đẹp',
  badge: '-25%',
  headline: 'Ngày hội làm đẹp 10.10',
  message: 'Giảm đến 25% cho chăm sóc da',
  ctaLabel: 'Mua ngay',
  bannerUrl: '/api/v1/public/media/22222222-2222-4222-8222-222222222222/lg',
  endsAt: '2026-10-31T16:59:59.000Z',
  ...overrides,
});
const onSale = (badge: string | null = '-25%') =>
  card({
    price: {
      priceVnd: '216750',
      listPriceVnd: '289000',
      discountPercent: 25,
      campaign: { slug: 'ngay-hoi-lam-dep', name: 'Ngày hội làm đẹp', badge },
    },
  });

test('campaigns: the plain list shows a slim strip for each running campaign, two at most, each linking to its sale view', () => {
  const three = [
    campaign(),
    campaign({
      slug: 'tet-sale',
      name: 'Tết',
      badge: null,
      headline: null,
      bannerUrl: null,
      ctaLabel: null,
    }),
    campaign({ slug: 'thu-ba', name: 'Thứ ba' }),
  ];
  const text = html(
    <ProductsView locale="vi" data={data()} state={EMPTY_PRODUCTS_STATE} campaigns={three} />,
  );
  assert.equal(count(text, /class="ls-camp-line"/g), 2);
  assert.ok(text.includes('href="/vi/products?campaign=ngay-hoi-lam-dep"'));
  assert.ok(text.includes('href="/vi/products?campaign=tet-sale"'));
  assert.ok(!text.includes('thu-ba'));
  assert.ok(text.includes('Xem ưu đãi'), 'a campaign without a button label gets the default');
  // A quiet line: no tinted box, no badge above the words; the link names its campaign for assistive technology.
  assert.doesNotMatch(text.slice(text.indexOf('ls-camp-strips')), /ls-badge/);
  assert.match(text, /aria-label="Xem ưu đãi: Tết"/);
  assert.equal(count(text, /<h1\b/g), 1);
  // Nothing is drawn when there is no news of campaigns (not read, or none running).
  for (const none of [null, []]) {
    const plain = html(
      <ProductsView locale="vi" data={data()} state={EMPTY_PRODUCTS_STATE} campaigns={none} />,
    );
    assert.equal(count(plain, /ls-camp-strip/g), 0);
  }
});

test('campaigns: a sale view opens with the banner, headline, message and button of its campaign and keeps the list', () => {
  const text = html(
    <ProductsView
      locale="vi"
      data={data({ items: [onSale()], total: 41 })}
      state={{ ...EMPTY_PRODUCTS_STATE, campaign: 'ngay-hoi-lam-dep', sort: 'newest', page: 2 }}
      campaigns={[campaign()]}
      onlineOpen
    />,
  );
  assert.equal(count(text, /<h1\b/g), 1);
  assert.match(text, /<h1[^>]*>Ngày hội làm đẹp 10\.10<\/h1>/);
  assert.ok(text.includes('Giảm đến 25% cho chăm sóc da'));
  assert.ok(text.includes('Mua ngay') && text.includes('href="#products-list"'));
  // While "Bán online" is off (or unknown) the button never promises a purchase: it only leads to the list.
  const closed = html(
    <ProductsView
      locale="vi"
      data={data({ items: [onSale()], total: 41 })}
      state={{ ...EMPTY_PRODUCTS_STATE, campaign: 'ngay-hoi-lam-dep' }}
      campaigns={[campaign()]}
    />,
  );
  assert.ok(!closed.includes('Mua ngay'));
  assert.ok(closed.includes('Xem sản phẩm') && closed.includes('href="#products-list"'));
  assert.ok(text.includes('Đến hết ngày 31/10/2026'));
  assert.ok(text.includes('/api/v1/public/media/22222222-2222-4222-8222-222222222222/lg'));
  assert.equal(count(text, /class="ls-camp-line"/g), 0, 'no strips inside the sale view itself');
  // The pager keeps the campaign and the sort (it builds the address from the whole state: public-products-core productsHref).
  assert.ok(text.includes('href="/vi/products"'), 'a way back to every product');
  // A campaign with no picture and no words still has an h1 (its name) and no broken image.
  const bare = html(
    <ProductsView
      locale="vi"
      data={data()}
      state={{ ...EMPTY_PRODUCTS_STATE, campaign: 'ngay-hoi-lam-dep' }}
      campaigns={[
        campaign({ headline: null, message: null, bannerUrl: null, badge: null, ctaLabel: null }),
      ]}
    />,
  );
  assert.match(bare, /<h1[^>]*>Ngày hội làm đẹp<\/h1>/);
  assert.equal(count(bare, /ls-prod-hero-picture/g), 0);
  assert.ok(bare.includes('Xem sản phẩm'));
});

test('campaigns: an unknown or ended campaign says the offer has ended, with one way on to all cosmetics', () => {
  const text = html(
    <ProductsView
      locale="vi"
      data={data({ items: [], total: 0 })}
      state={{ ...EMPTY_PRODUCTS_STATE, campaign: 'da-het-han' }}
      campaigns={[campaign()]}
    />,
  );
  assert.equal(count(text, /<h1\b/g), 1);
  assert.match(text, /<h1[^>]*>Mỹ phẩm<\/h1>/, 'the plain title');
  assert.equal(count(text, /ls-camp-/g), 0);
  // The empty state: icon, heading, one sentence, one action (secondary: the list page is not a detail page).
  assert.match(text, /<p class="ls-empty-title">Ưu đãi này đã kết thúc<\/p>/);
  assert.ok(text.includes('Chương trình khuyến mãi này đã hết hạn hoặc không còn áp dụng.'));
  assert.match(
    text,
    /<a class="ls-btn ls-btn-secondary ls-btn-md" href="\/vi\/products">Xem tất cả mỹ phẩm<\/a>/,
  );
  assert.ok(!text.includes('ls-prod-grid') && !text.includes('Xóa bộ lọc'));
  // The campaigns could not be read at all: the normal page (nothing proves the offer ended).
  const failed = html(
    <ProductsView
      locale="vi"
      data={data({ items: [], total: 0 })}
      state={{ ...EMPTY_PRODUCTS_STATE, campaign: 'ngay-hoi-lam-dep' }}
      campaigns={null}
    />,
  );
  assert.equal(count(failed, /<h1\b/g), 1);
  assert.equal(count(failed, /ls-camp-/g), 0);
});

test('campaigns: a card shows the sale block (no link inside the card link); the product page links to the campaign sale view', () => {
  const list = html(
    <ProductsView locale="vi" data={data({ items: [onSale()] })} state={EMPTY_PRODUCTS_STATE} />,
  );
  assert.ok(list.includes('-25%'));
  assert.ok(list.includes('<del>289.000 ₫</del>'));
  // The card is one link (Owner answer 2): the campaign line, a second link, lives on the product page only.
  assert.equal(count(list, /class="ls-prod-campaign"/g), 0);
  assert.ok(!list.includes('href="/vi/products?campaign=ngay-hoi-lam-dep"'));
  // The percent is the brand-coloured text of the price block (never a badge on the picture); a plain price has no campaign line.
  const percent = html(
    <ProductsView
      locale="vi"
      data={data({ items: [onSale(null)] })}
      state={EMPTY_PRODUCTS_STATE}
    />,
  );
  assert.ok(percent.includes('-25%'));
  const words = html(
    <ProductsView
      locale="vi"
      data={data({ items: [onSale('Giảm sâu')] })}
      state={EMPTY_PRODUCTS_STATE}
    />,
  );
  assert.ok(words.includes('-25%'), "the campaign's badge words no longer replace the percent");
  assert.ok(!words.includes('ls-prod-badges'), 'no badge on the picture');
  assert.equal(
    count(
      html(<ProductsView locale="vi" data={data()} state={EMPTY_PRODUCTS_STATE} />),
      /ls-prod-campaign/g,
    ),
    0,
  );
  const one = detail();
  const page = html(
    <ProductDetailView
      locale="en"
      detail={{
        ...one,
        product: {
          ...one.product,
          variants: [{ ...one.product.variants[0]!, price: onSale().price }],
        },
      }}
      site={null}
    />,
    '/en/products/kem-duong',
  );
  assert.ok(page.includes('-25%'));
  assert.ok(page.includes('Promotion: '));
  assert.ok(page.includes('href="/en/products?campaign=ngay-hoi-lam-dep"'));
});

test('sale price block: struck list price with the percent, the sale price large, the saving; a countdown only with an end date; nothing extra without a sale', () => {
  const sale = card({
    code: 'dang-giam',
    name: 'Nước hoa hồng',
    price: { priceVnd: '580000', listPriceVnd: '750000', discountPercent: 23 },
    priceMaxVnd: '580000',
  });
  const plain = card({ code: 'khong-giam', name: 'Kem dưỡng' });
  const list = html(
    <ProductsView
      locale="vi"
      data={data({ items: [sale, plain], total: 2 })}
      state={EMPTY_PRODUCTS_STATE}
    />,
  );
  assert.ok(list.includes('<del>750.000 ₫</del>'));
  // The percent is one label over the picture (ink), not repeated in the price block.
  assert.equal(count(list, /ls-badge-ink">-23%</g), 1);
  assert.ok(!list.includes('class="ls-sale-pct"'));
  assert.ok(list.includes('class="ls-sale-now"><strong>580.000 ₫</strong>'));
  assert.ok(list.includes('Tiết kiệm <span class="ls-nowrap">170.000 ₫</span>'));
  assert.equal(count(list, /class="ls-sale"/g), 1, 'only the product on sale has the block');
  assert.ok(!list.includes('ls-sale-count'), 'no end date, no countdown');
  assert.ok(
    !list.includes('ls-prod-badges') || !/ls-prod-badges[^>]*>[^<]*<[^>]*>-23%/.test(list),
    'no discount badge on the picture',
  );
  // The page: same block, larger; with an end date the countdown line is there (the digits tick in the browser).
  const ends = new Date(Date.now() + 3 * 86_400_000).toISOString();
  const page = html(
    <ProductDetailView
      locale="vi"
      detail={detail({
        variants: [
          {
            id: 'v1',
            sellOnline: true,
            label: null,
            price: {
              priceVnd: '580000',
              listPriceVnd: '750000',
              discountPercent: 23,
              saleEndsAt: ends,
            },
            stock: stock('IN_STOCK'),
          },
        ],
      })}
      site={site}
    />,
    '/vi/products/kem-duong',
  );
  assert.ok(page.includes('data-size="page"'));
  assert.ok(page.includes('Tiết kiệm <span class="ls-nowrap">170.000 ₫</span>'));
  assert.ok(page.includes('ls-sale-count'));
  const block = /<div class="ls-sale"[\s\S]*?<\/div>/.exec(page)?.[0] ?? '';
  assert.ok(
    block.includes('ls-sale-now') && !block.includes('ls-badge'),
    'no badge in the price block',
  );
});

test('detail: the four description sections come in their fixed order with their own headings; none, no block', () => {
  const page = html(
    <ProductDetailView
      locale="vi"
      detail={detail({
        sections: [
          { key: 'benefits', text: 'Dưỡng ẩm cả ngày.' },
          { key: 'usage', text: 'Thoa mỗi tối.' },
          { key: 'suitableFor', text: 'Da khô.' },
        ],
      })}
      site={null}
    />,
  );
  const order = ['Công dụng', 'Cách dùng', 'Phù hợp với ai'].map((title) => page.indexOf(title));
  assert.ok(order.every((at) => at > 0));
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
  );
  assert.ok(!page.includes('Thành phần'), 'an empty section is not shown');
  // The sections are an accordion: each title is a button inside an h3, its text a hidden region until opened.
  assert.match(
    page,
    /<h2 class="ls-accordion-heading"><button[^>]*aria-expanded="false"[^>]*><span class="ls-accordion-title">Công dụng<\/span>/,
  );
  assert.ok(page.includes('Dưỡng ẩm cả ngày.'));
  assert.ok(
    !html(<ProductDetailView locale="vi" detail={detail()} site={null} />).includes(
      'ls-prod-sections',
    ),
  );
  const english = html(
    <ProductDetailView
      locale="en"
      detail={detail({ sections: [{ key: 'ingredients', text: 'Glycerin.' }] })}
      site={null}
    />,
  );
  assert.match(english, /<span class="ls-accordion-title">Ingredients<\/span>/);
});

test('list (04 PNG, Owner review of Step 2): counts, price ranges and a page size from the whole catalog; a choice that shows nothing is not a link', () => {
  const rich = data({
    categories: [
      { code: 'da', name: 'Chăm sóc da', parentCode: null, image: null },
      { code: 'rua', name: 'Sữa rửa mặt', parentCode: 'da', image: null },
    ],
    brands: [
      { code: 'b1', name: 'Hãng một', logo: null, onHome: false, homeSortOrder: 0 },
      { code: 'b2', name: 'Hãng hai', logo: null, onHome: false, homeSortOrder: 0 },
    ],
    items: [card()],
    total: 45,
  });
  const facets = {
    all: 45,
    categories: { da: 45, rua: 0 },
    brands: { b1: 30, b2: 15 },
    prices: { lt500: 12, '500-1000': 0, '1000-2000': 21, gte2000: 12 },
    anyBrand: 45,
    anyPrice: 45,
  } as const;
  const text = html(
    <ProductsView
      locale="vi"
      data={rich}
      state={{ ...EMPTY_PRODUCTS_STATE, brand: 'b1', price: 'lt500' }}
      facets={facets}
    />,
  );
  const side = text.slice(text.indexOf('<aside class="ls-pl-side"'), text.indexOf('</aside>'));
  // Counts at the end of the rows, in the shop's number format.
  assert.match(
    side,
    /<span class="ls-pl-label">Tất cả mỹ phẩm<\/span><span class="ls-pl-n">45<\/span>/,
  );
  assert.match(side, /<span class="ls-pl-label">Hãng một<\/span><span class="ls-pl-n">30<\/span>/);
  // The price ranges: the title, every range with its count, the chosen one marked with a check box.
  assert.match(side, /<h2 class="ls-pl-block-title" id="pl-prices">Khoảng giá<\/h2>/);
  assert.match(
    side,
    /<a aria-current="true" href="\/vi\/products\?brand=b1"[^>]*><span class="ls-pl-box" aria-hidden="true"><svg[^>]*>.*?<\/svg><\/span><span class="ls-pl-label">Dưới 500\.000\u00a0₫<\/span><span class="ls-pl-n">12<\/span><\/a>/,
    'clicking the chosen range clears it and keeps the brand',
  );
  assert.ok(side.includes('href="/vi/products?brand=b1&amp;price=1000-2000"'));
  // A range or a category that would show nothing is plain text (never a link to an empty list).
  assert.match(
    side,
    /<span class="ls-pl-off" aria-disabled="true">.*?500\.000\u00a0₫ – 1\.000\.000\u00a0₫.*?<\/span>/,
  );
  assert.ok(!side.includes('category=rua'), 'a category with no product is not a link');
  // The chosen brand clears itself; the reset clears every choice including the price.
  assert.ok(side.includes('href="/vi/products?price=lt500"'));
  assert.match(side, /<a class="ls-pl-reset" href="\/vi\/products"[^>]*>Xóa bộ lọc<\/a>/);
  // A phone has the price as a fourth select, so a price in the address always has its control.
  // Migration (2026-10-24): the price and the page size were native selects whose chosen <option> was pinned; they are choose-one controls in the filter style now (the price a disclosure
  // button that names its range, the page size a button that shows the size in use; their rows are drawn while the panel is open, see ui/pill-select.test.tsx).
  assert.match(
    text,
    /<button type="button" class="ls-ps-trigger" aria-haspopup="dialog" aria-expanded="false" aria-label="Khoảng giá: Dưới 500\.000\u00a0₫" data-selected="true">/,
  );
  // The pager says what is shown and offers 20, 40 and 60 to a page (the whole catalog is cut by the server).
  assert.match(text, /Hiển thị 1–20 của 45 sản phẩm/);
  assert.match(
    text,
    /<span class="ls-ps ls-ps-filter ls-pagination-size" data-open="false"><button type="button" class="ls-ps-trigger" aria-haspopup="dialog" aria-expanded="false" aria-label="Số sản phẩm mỗi trang: 20 sản phẩm\/trang"><span class="ls-ps-value">20 sản phẩm\/trang<\/span>/,
  );
  assert.doesNotMatch(text, /<select/, 'no native select on the customer list');
  // Without the counts of the whole catalog there is no price range and no count (the page size stays: the API's pages can be cut to it).
  const plain = html(
    <ProductsView locale="vi" data={{ ...rich, total: 45 }} state={EMPTY_PRODUCTS_STATE} />,
  );
  assert.doesNotMatch(plain, /Khoảng giá|class="ls-pl-n"/);
  assert.match(plain, /Số sản phẩm mỗi trang/);
});

test('list (C23): the whole catalog is not there: the notice says what is unavailable, a chosen price range blocks the list and can be cleared', () => {
  const rich = data({
    brands: [
      { code: 'b1', name: 'Hãng một', logo: null, onHome: false, homeSortOrder: 0 },
      { code: 'b2', name: 'Hãng hai', logo: null, onHome: false, homeSortOrder: 0 },
    ],
    items: [card()],
    total: 45,
  });
  // No price chosen: the list is the API's own (every other choice works); the notice and the price block say what is unavailable.
  const open = html(
    <ProductsView
      locale="vi"
      data={rich}
      state={{ ...EMPTY_PRODUCTS_STATE, brand: 'b1' }}
      limited={{ reason: 'page-failed', priceBlocked: false }}
    />,
  );
  assert.match(
    open,
    /<div class="ls-notice ls-notice-warning" role="status">.*?số đếm và lọc theo khoảng giá tạm thời chưa dùng được/,
  );
  assert.match(open, /Lọc theo khoảng giá tạm thời chưa dùng được\./);
  assert.ok(open.includes('<article'), 'the products are still listed');
  assert.doesNotMatch(open, /class="ls-pl-n"|<option value="lt500"/);
  // A price chosen: nothing is listed as if it were filtered; the way out keeps every other choice.
  const blocked = html(
    <ProductsView
      locale="vi"
      data={{ ...rich, items: [], total: 0 }}
      state={{ ...EMPTY_PRODUCTS_STATE, brand: 'b1', price: '500-1000' }}
      limited={{ reason: 'page-failed', priceBlocked: true }}
    />,
  );
  assert.doesNotMatch(blocked, /<article/);
  assert.match(blocked, /Chưa lọc được theo khoảng giá/);
  assert.match(blocked, /khoảng giá 500\.000\u00a0₫ – 1\.000\.000\u00a0₫ cho toàn bộ sản phẩm/);
  assert.ok(blocked.includes('href="/vi/products?brand=b1"'), 'clear price: the brand is kept');
  assert.ok(
    blocked.includes('href="/vi/products?brand=b1&amp;price=500-1000"'),
    'try again: the same address',
  );
  assert.match(blocked, /Bỏ lọc giá: 500\.000\u00a0₫ – 1\.000\.000\u00a0₫/);
  assert.doesNotMatch(blocked, /\d+ sản phẩm<\/p>/, 'no count of products that are not shown');
});

test('the cosmetics search compares a new text with the last one ASKED FOR, so a clear pressed while a search is still being read is not dropped (2026-11-02)', async () => {
  // Pinned in the source: the behaviour needs a browser (a held answer); it was reproduced there (clear 350 ms after typing with the answer held 1.5 s ended on "abc" and ?q=abc).
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('products-controls.tsx', import.meta.url), 'utf8');
  assert.match(source, /const requested = useRef\(state\.q\);/);
  assert.match(source, /if \(q === requested\.current\) return;\s+requested\.current = q;/);
  assert.doesNotMatch(
    source,
    /if \(q !== state\.q\) go\(/,
    'the committed text is not the only thing compared',
  );
  // A late answer must not hand the old text back to the box: the box is given what was asked for, and the address is adopted only when
  // no read of ours is running and it is not what we asked for (Back, Forward, a reset).
  assert.match(source, /const \[value, setValue\] = useState\(state\.q\);/);
  assert.match(source, /if \(reading \|\| state\.q === requested\.current\) return;/);
  assert.match(source, /<SearchInput\s+value=\{value\}/);
  assert.doesNotMatch(source, /<SearchInput\s+value=\{state\.q\}/);
});
