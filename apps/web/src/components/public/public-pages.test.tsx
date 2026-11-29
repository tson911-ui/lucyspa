import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  PublicAccountPerks,
  PublicProductCard,
  PublicProductsResponse,
  PublicServiceDetailResponse,
  PublicServicesResponse,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import type { HomeData } from '../../lib/public-site-core';
import { HomeOffer } from './campaign-views';
import { HomeContent } from './home-content';
import { WhyCards } from './home-sections';
import { HomeProductRow } from './home-product-row';
import { homeFeaturedProducts } from '../../lib/public-site-core';
import { getSiteText } from '../../i18n/site';
import { ContactWidget, contactItems } from './contact-widget';
import { PublicFooter, PublicHeader } from './site-chrome';
import { HeroBook } from './hero-book';
import { ServiceDetailView, ServicesView } from './services-view';

/** Renders inside a router at `path`: the Back button needs both the router and the current path. */
function renderToStaticMarkup(node: ReactElement, path = '/vi/services'): string {
  return render(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PathnameContext.Provider value={path}>{node}</PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );
}

const site: PublicSiteResponse = {
  tagline: 'Thư Giãn Tận Tâm – Nâng Tầm Nhan Sắc',
  footerBlocks: [],
  intro: null,
  facts: [
    { kind: 'HOURS', icon: 'clock', text: null },
    { kind: 'ADDRESS', icon: 'map-pin', text: null },
    { kind: 'HOTLINE', icon: 'phone', text: null },
  ],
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
  hours: [
    { weekdays: [1, 2, 3, 4, 5, 6], closed: false, opensAt: '09:00', closesAt: '21:00' },
    { weekdays: [7], closed: true, opensAt: null, closesAt: null },
  ],
  heroImage: null,
  chatEnabled: false,
  pages: [],
  seoDescription: null,
  englishApproved: false,
};

const unit = {
  description: null,
  priceMinVnd: '50000',
  priceMaxVnd: '50000',
  pricingUnit: 'PER_SERVICE' as const,
  estimatedMinMinutes: 30,
  estimatedMaxMinutes: 45,
  seoDescription: null,
  englishApproved: false,
  image: null,
};

const services: PublicServicesResponse = {
  groups: [
    {
      code: 'GOI',
      name: 'Gội đầu',
      image: null,
      services: [
        { ...unit, code: 'GOI_THUONG', name: 'Gội thường' },
        {
          ...unit,
          code: 'GOI_CAO_CAP',
          name: 'Gội cao cấp',
          priceMinVnd: '80000',
          priceMaxVnd: '80000',
          description: 'Nhẹ nhàng',
        },
      ],
    },
    {
      code: 'NAIL',
      name: 'Nail',
      image: null,
      services: [
        {
          ...unit,
          code: 'DINH_DA',
          name: 'Đính đá / charm',
          priceMinVnd: '5000',
          priceMaxVnd: '30000',
          pricingUnit: 'PER_NAIL',
        },
      ],
    },
  ],
};

const full: HomeData = { site, services, slides: [] };
/** The account section as the shop profile sends it for a visitor of Vietnamese: the words the migration's default holds. */
const PERKS: PublicAccountPerks = {
  title: 'Tiện ích tài khoản Lucy Spa',
  items: [
    { id: 'p1', title: 'Quản lý lịch hẹn', body: 'Xem lịch hẹn của bạn và đặt lịch mới.' },
    { id: 'p2', title: 'Theo dõi đơn hàng', body: 'Xem trạng thái đơn mua mỹ phẩm online.' },
    { id: 'p3', title: 'Hóa đơn và điểm thưởng', body: 'Xem hóa đơn và điểm tích lũy của bạn.' },
    {
      id: 'p4',
      title: 'Cần hỗ trợ?',
      body: 'Liên hệ với chúng tôi để được tư vấn. [Liên hệ hỗ trợ](/{locale}/contact)',
    },
  ],
};
const home = (data: HomeData, locale: 'vi' | 'en' = 'vi') =>
  renderToStaticMarkup(<HomeContent locale={locale} data={data} popup={false} />);

test('home: the tagline is the one h1, facts and visit read the Owner data, no made-up claims', () => {
  const html = home(full);
  assert.equal(html.match(/<h1[ >]/g)?.length, 1);
  // The tagline is plain text in the one h1 (the smoke check reads it), whole as the Owner wrote it.
  assert.match(html, /<h1[^>]*>Thư Giãn Tận Tâm – Nâng Tầm Nhan Sắc<\/h1>/);
  assert.match(html, /04 Nguyễn Quang Bích, Đà Nẵng/);
  assert.match(html, /href="tel:\+84934936101"/);
  assert.match(html, /Thứ Hai – Thứ Bảy/);
  assert.match(html, /09:00 – 21:00/);
  // Migration (Owner, 2026-10-29, the contact block): the shop band was a line of text over facts, each an icon and one line, with the address's "Chỉ đường" link inside the address's line. The contact block
  // has three columns, each a main line and a secondary line with an icon: the address is the main line (it wraps by word), its secondary line is the "Chỉ đường" link to the map (a search for the address
  // while the Owner has set no link), in a new tab and named so; the hours are the main line with the days under them; the number is the main line and dials, "Điện thoại" under it.
  assert.match(
    html,
    /data-fact="address"><p class="ls-contact-main">04 Nguyễn Quang Bích, Đà Nẵng<\/p><a class="ls-contact-sub ls-visit-fact-link" href="https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=[^"]*" target="_blank" rel="noopener noreferrer" aria-label="Chỉ đường \(mở trong tab mới\)"><svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg><span>Chỉ đường<\/span><\/a>/s,
  );
  assert.match(
    html,
    /data-fact="hours"><p class="ls-contact-main">09:00 – 21:00<\/p><p class="ls-contact-sub"><svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg><span>Thứ Hai – Thứ Bảy<\/span><\/p>/s,
  );
  assert.match(
    html,
    /data-fact="hotline"><a class="ls-contact-main ls-visit-fact-tel" href="tel:\+84934936101" translate="no">0934 936 101<\/a><p class="ls-contact-sub"><svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg><span>Điện thoại<\/span><\/p>/s,
  );
  // The old shop band's sentence, button and title are gone.
  assert.doesNotMatch(html, /Một tiệm nhỏ|Ghé Lucy Spa|ls-visit-title|ls-visit-cta|ls-visit-band/);
  // The "Ghé thăm" section is gone, and nothing is made up: the "why" section stays out until the Owner writes it.
  assert.doesNotMatch(html, /Ghé thăm/);
  assert.doesNotMatch(html, /Vì sao chọn/i);
  assert.doesNotMatch(html, /durationMinutes/);
});

test('home: an introduction set in Shop info replaces the built-in sentence; empty falls back to it, per language', () => {
  const builtIn = /Chọn dịch vụ, chọn giờ còn trống và giữ chỗ trực tuyến trong vài phút\./;
  assert.match(home(full), builtIn);
  assert.match(home({ ...full, site: null }), builtIn);
  assert.match(
    home(full, 'en'),
    /Choose your services, pick a free time and book online in minutes\./,
  );
  const own = home({ ...full, site: { ...site, intro: 'Mở cửa mỗi ngày, đặt lịch dễ dàng.' } });
  // Migration (Owner, 2026-10-26, motion system): the sentence rises with the title as the page is drawn (`ls-enter`, one stagger step after it). Old: the bare class pair. New: the same words, the entrance class and its step.
  assert.match(
    own,
    /<p class="ls-lead ls-hero-sub ls-enter" style="--ls-enter-index:1">Mở cửa mỗi ngày, đặt lịch dễ dàng\.<\/p>/,
  );
  assert.doesNotMatch(own, builtIn);
  // A Vietnamese sentence is never shown to an English visitor: the API sends null for that language.
  assert.match(
    home({ ...full, site: { ...site, intro: null } }, 'en'),
    /Choose your services, pick a free time/,
  );
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4, D3): the old assertions pinned a home page with the group links of the discovery tiles and NO row of services or prices (Owner decision C, 2026-10-20).
// The requirement that replaced them: the approved v2 home draws a row of three services (the first service of each group, in the Owner's order) with name, time and price, under a neutral heading
// (services have no "featured" flag, so none is called a favourite); the group names stay as the hero chips. The price LIST and the counts are still not drawn.
test('home (v2): a row of services with name, time and price, each one link to its page; the price list and the group counts are not drawn', () => {
  const html = home(full);
  assert.match(html, /Gội đầu/);
  assert.doesNotMatch(html, /\d dịch vụ/);
  assert.doesNotMatch(html, /Bảng giá dịch vụ|ls-home-top/);
  assert.match(html, /<h2 class="ls-row-title" id="home-services-title">Một số dịch vụ<\/h2>/);
  assert.match(html, /href="\/vi\/services\/GOI_THUONG"/);
  assert.match(html, /href="\/vi\/services\/DINH_DA"/);
  assert.doesNotMatch(
    html,
    /href="\/vi\/services\/GOI_CAO_CAP"/,
    'one service for each group, not the whole list',
  );
  assert.match(html, /<span class="ls-visually-hidden">Giá: <\/span>50\.000 ₫/);
  assert.match(html, /30–45 phút/);
  assert.doesNotMatch(html, /được yêu thích/, 'no claim without evidence');
  assert.match(html, /href="\/vi\/services"[^>]*>Xem tất cả/);
});

test('home: a part that could not be read leaves the rest rendering, with no notice for the parts the home no longer draws', () => {
  const noServices = home({ ...full, services: null });
  // The price list (and its load notice) is not on the home page any more; the shop band and the two panels still render.
  assert.doesNotMatch(noServices, /Không tải được danh mục dịch vụ/);
  assert.match(noServices, /ls-contact-block/);
  assert.equal(noServices.match(/class="ls-hero-panel"/g)?.length, 2);
  const noSite = home({ ...full, site: null });
  assert.doesNotMatch(noSite, /ls-contact-block/);
  // Without a tagline the hero heading is a short line of its own, never the brand name alone (C41).
  assert.match(noSite, /<h1[^>]*>Khoảnh khắc dành riêng cho bạn<\/h1>/);
  assert.match(noSite, /Gội đầu/);
  // No group at all: no discovery tiles, and the two panels are still there.
  const noGroups = home({ ...full, services: { groups: [] } });
  assert.doesNotMatch(noGroups, /class="ls-tile"/);
  assert.equal(noGroups.match(/class="ls-hero-panel"/g)?.length, 2);
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4, D2 and D5): the old assertions pinned two carousels (aria-roledescription="carousel"), a services line "Gội đầu · Nail" under the heading, the
// button "Khám phá mỹ phẩm" and the shop band's illustration. The requirement that replaced them: two equal cards without any carousel; each has a heading (a short one on a phone), the chips of its real
// groups (toggle buttons, aria-pressed), and the same primary link ("Xem dịch vụ", "Xem mỹ phẩm"); the first picture shows and changes only through a chip; no illustration stands in for the shop.
test('home hero pair (v2): two equal cards, each with its heading, its chips and the same primary link; no carousel; the Owner hero photo is not drawn in the pair', () => {
  const id = '0f6e0a52-2f0c-4a1b-9c55-1f4e2d6a7b8c';
  const withImage = home({
    ...full,
    products: catalog,
    site: {
      ...site,
      heroImage: {
        alt: 'Quầy lễ tân',
        width: 800,
        height: 500,
        sources: [
          { url: `/api/v1/public/media/${id}/md`, width: 960 },
          { url: `/api/v1/public/media/${id}/lg`, width: 1920 },
        ],
      },
    },
  });
  // One h1 (the tagline); the two card headings are h2 and never change with the pictures.
  assert.equal(withImage.match(/<h1[ >]/g)?.length, 1);
  assert.match(
    withImage,
    /<section class="ls-hero-panel" data-panel="services" aria-labelledby="hero-services-title">/,
  );
  assert.match(
    withImage,
    /<section class="ls-hero-panel" data-panel="products" aria-labelledby="hero-cosmetics-title">/,
  );
  // Migration (Owner, 2026-10-26, the 01-home PNG): the old assertions pinned the short heading of a phone, a row of chips of the groups and "Xem mỹ phẩm". New: the heading, one line under it
  // and one compact link ("Xem dịch vụ", "Khám phá mỹ phẩm"); no chip; a card with more than one picture has previous / next buttons and a dot each (a carousel the visitor drives, no autoplay, no
  // pause button), a card with one picture has none of them.
  assert.match(
    withImage,
    /<h2 class="ls-hero-title" id="hero-services-title">Dịch vụ tại Lucy Spa<\/h2><p class="ls-hero-line"><span class="ls-nowrap">Gội đầu<\/span> · <span class="ls-nowrap">Chăm sóc da<\/span> · <span class="ls-nowrap">Nail<\/span> · <span class="ls-nowrap">Massage<\/span><\/p>/,
  );
  assert.match(
    withImage,
    /<h2 class="ls-hero-title" id="hero-cosmetics-title">Mỹ phẩm dành cho bạn<\/h2><p class="ls-hero-line">Khám phá sản phẩm phù hợp với bạn<\/p>/,
  );
  // Both links are the same primary button (equal emphasis), to the services list and to the catalog.
  assert.equal(
    withImage.match(/ls-btn ls-btn-primary ls-btn-md ls-hero-cta ls-cta-sheen/g)?.length,
    2,
  );
  assert.match(withImage, /href="\/vi\/services"[^>]*>Xem dịch vụ/);
  assert.match(withImage, /href="\/vi\/products"[^>]*>Khám phá mỹ phẩm/);
  assert.doesNotMatch(withImage, /ls-hero-chip|ls-hero-title-(wide|narrow)/);
  // The services card has two pictures (Gội đầu, Nail): a named carousel, previous and next, two dots (the first current), a polite status that is empty until the visitor acts.
  assert.match(
    withImage,
    /<div class="ls-hero-media" role="group" aria-roledescription="carousel" aria-label="Ảnh dịch vụ tại Lucy Spa">/,
  );
  assert.match(withImage, /class="ls-hero-nav" data-side="previous" aria-label="Ảnh trước"/);
  assert.match(withImage, /class="ls-hero-nav" data-side="next" aria-label="Ảnh sau"/);
  assert.match(withImage, /<p class="ls-visually-hidden" role="status"><\/p>/);
  // Migration (Owner, 2026-10-26, third round): the dots and the pause / play button are taken off the pictures (the pictures still run by themselves); a card with ONE picture (the catalog has
  // one top-level category here) has no carousel and no controls (nothing runs). The shown picture is marked `data-layer="on"` with its z-index (the old `data-on` flag is gone).
  assert.doesNotMatch(withImage, /ls-hero-dot|ls-hero-pause|ls-fade|data-on=/);
  assert.equal(withImage.match(/ls-hero-nav"/g)?.length, 2, 'only the services card has controls');
  assert.equal(withImage.match(/aria-roledescription="carousel"/g)?.length, 1);
  // The first picture of each card shows (the illustrations that fit the groups, no Owner photo yet); the others are not drawn (no layer).
  assert.match(
    withImage,
    /<img class="ls-hero-img" data-layer="on" style="z-index:7" src="\/boutique\/hairwash-720\.webp"/,
  );
  assert.match(withImage, /<img class="ls-hero-img" src="\/boutique\/nails-720\.webp"/);
  assert.match(
    withImage,
    /<img class="ls-hero-img" data-layer="on" style="z-index:7" src="\/boutique\/skincare-720\.webp"/,
  );
  // The shop's single hero photo (Admin > Website) is not drawn in the hero pair.
  // Migration (Owner, 2026-10-29, the contact block): the shop band showed that photo (the Owner's real photo only) as the first cell of its row. The contact block is three columns of text and has no picture:
  // the photo is drawn nowhere on the home page now (the setting, the data and the admin screen are untouched).
  assert.doesNotMatch(withImage, /ls-home-hero/);
  assert.doesNotMatch(withImage, /ls-visit-photo|alt="Quầy lễ tân"/);
  // With no picture for a card it is the flat frame: no caption posing as a photo credit, nothing made up.
  const flat = home({ ...full, services: null });
  assert.equal(
    flat.match(/<div class="ls-slot ls-hero-slot" data-empty="true" aria-hidden="true">/g)?.length,
    2,
  );
  const pair = flat.slice(0, flat.indexOf('ls-contact-block'));
  assert.doesNotMatch(pair, /<img/);
  assert.equal(pair.match(/data-empty="true" aria-hidden="true"><\/div>/g)?.length, 2);
  // v2: an illustration is never presented as the shop, and the contact block draws no picture at all.
  assert.doesNotMatch(flat, /skincare-1200/);
  assert.doesNotMatch(flat, /ls-visit-photo/);
  assert.doesNotMatch(flat, /ls-btn-on-photo|Ảnh của tiệm/);
});

test('home: the Owner slider is not drawn on the home page in the 01-home layout (Owner decision C, 2026-10-20)', () => {
  const slides = [
    {
      id: 's1',
      title: 'Ưu đãi tháng này',
      subtitle: null,
      linkLabel: 'Xem dịch vụ',
      linkUrl: '/vi/services',
      image: {
        alt: 'Ưu đãi',
        width: 1920,
        height: 800,
        sources: [{ url: '/api/v1/public/media/s1/lg', width: 1920 }],
      },
      mobileImage: null,
    },
  ];
  // The slides stay in the page data and in Admin; the layout of the 01-home PNG pair has no such band, so none is drawn, with or without slides.
  const html = home({ ...full, slides });
  assert.doesNotMatch(html, /ls-band-offers|Ưu đãi tháng này|ls-slider/);
  assert.doesNotMatch(home(full), /ls-band-offers/);
});

test('footer: Facebook and Zalo icons sit with the contact lines, each only when its link is set', () => {
  const links = {
    facebookUrl: 'https://www.facebook.com/lucyspa.danang',
    zaloUrl: 'https://zalo.me/0934936101',
  };
  const both = renderToStaticMarkup(
    <PublicFooter locale="vi" site={{ ...site, ...links }} year={2026} />,
  );
  assert.match(
    both,
    /<a class="ls-footer-icon" data-network="facebook" href="https:\/\/www\.facebook\.com\/lucyspa\.danang" target="_blank" rel="noopener noreferrer" aria-label="Facebook \(mở trong tab mới\)">/,
  );
  assert.match(
    both,
    /<a class="ls-footer-icon" data-network="zalo" href="https:\/\/zalo\.me\/0934936101" target="_blank" rel="noopener noreferrer" aria-label="Zalo \(mở trong tab mới\)">/,
  );
  const onlyZalo = renderToStaticMarkup(
    <PublicFooter locale="en" site={{ ...site, zaloUrl: links.zaloUrl }} year={2026} />,
  );
  assert.match(onlyZalo, /data-network="zalo"[^>]*aria-label="Zalo \(opens in a new tab\)"/);
  assert.doesNotMatch(onlyZalo, /data-network="facebook"/);
  // None set (the default): no icons and no empty group.
  const none = renderToStaticMarkup(<PublicFooter locale="vi" site={site} year={2026} />);
  assert.doesNotMatch(none, /ls-footer-icon/);
});

test('contact button: Zalo, Messenger and phone in that order; an empty link is left out; none without the profile', () => {
  const vi = getSiteText('vi').contactFab;
  const labels = (data: Parameters<typeof contactItems>[0]) =>
    contactItems(data, vi).map((item) => `${item.key}:${item.label}`);
  assert.deepEqual(
    labels({
      zaloUrl: 'https://zalo.me/09',
      messengerUrl: 'https://m.me/lucy',
      hotlineTel: '+84934936101',
    }),
    ['zalo:Nhắn Zalo', 'messenger:Nhắn Messenger', 'call:Gọi Lucy Spa'],
  );
  assert.deepEqual(
    labels({ zaloUrl: null, messengerUrl: 'https://m.me/lucy', hotlineTel: '+84934936101' }),
    ['messenger:Nhắn Messenger', 'call:Gọi Lucy Spa'],
  );
  assert.deepEqual(labels({ zaloUrl: null, messengerUrl: null, hotlineTel: '+84934936101' }), [
    'call:Gọi Lucy Spa',
  ]);
  assert.deepEqual(labels(null), []);
  const call = contactItems(
    { zaloUrl: null, messengerUrl: null, hotlineTel: '+84934936101' },
    vi,
  )[0];
  assert.equal(call?.href, 'tel:+84934936101');
  // English wording.
  assert.equal(getSiteText('en').contactFab.zalo, 'Message on Zalo');
  assert.equal(getSiteText('en').contactFab.call, 'Call Lucy Spa');
  // No profile: no widget at all.
  assert.equal(renderToStaticMarkup(<ContactWidget locale="vi" site={null} />), '');
  const html = renderToStaticMarkup(<ContactWidget locale="vi" site={site} />);
  assert.match(html, /aria-label="Liên hệ"/);
  assert.match(html, /Gọi Lucy Spa/);
});

// Old assertions: a contact column (address, phone, hours) and a "Liên kết" column with "Đăng nhập / Đăng ký" in the footer. The 01-home PNG pair's footer is
// Dịch vụ / Mỹ phẩm / Thông tin with the brand block (DESIGN.md 18.4); the address, phone and hours live in the home shop band and the contact page, and signing in
// is the header's account icon. The tagline, the social icons and the "Liên hệ" link are what these assertions now protect.
test('footer: the brand block carries the shop tagline and the social icons, "Thông tin" links to the contact page, and the profile is optional', () => {
  const html = renderToStaticMarkup(<PublicFooter locale="vi" site={site} year={2026} />);
  assert.match(html, /<h2 class="ls-site-footer-title">Thông tin<\/h2>/);
  assert.match(html, /href="\/vi\/contact">Liên hệ/);
  // The footer no longer repeats the contact lines or a sign-in link.
  assert.doesNotMatch(html, /04 Nguyễn Quang Bích|Đăng nhập \/ Đăng ký|Liên kết/);
  assert.match(html, /© 2026 Lucy Spa\. Tất cả quyền được bảo lưu\./);
  // The brand block holds the logo with its wordmark text and the shop's own tagline (Shop info), with no blocks seeded; without a profile only the logo.
  // Migration (Owner, 2026-10-31): the footer's words are "LUCY SPA" (the L drawing is gone).
  assert.match(
    html,
    /<span class="ls-logo-text" aria-hidden="true" translate="no">LUCY SPA<\/span>/,
  );
  assert.match(html, /<p class="ls-footer-tagline">Thư Giãn Tận Tâm – Nâng Tầm Nhan Sắc<\/p>/);
  assert.doesNotMatch(
    renderToStaticMarkup(<PublicFooter locale="vi" site={null} year={2026} />),
    /ls-footer-tagline/,
  );
  assert.doesNotMatch(html, /ls-site-footer-blocks/);
  const bare = renderToStaticMarkup(<PublicFooter locale="vi" site={null} year={2026} />);
  // Without the profile the contact page link stays (it needs no data).
  assert.match(bare, /href="\/vi\/contact">Liên hệ<\/a>/);
});

const mediaId = '8f6f2a4e-5b0c-4a53-9f4e-2f9a4a1c7d90';
const blockId = (n: number) => `8f6f2a4e-5b0c-4a53-9f4e-2f9a4a1c7d${String(n).padStart(2, '0')}`;
const blocks: PublicSiteResponse['footerBlocks'] = [
  {
    id: blockId(1),
    type: 'SOCIAL',
    links: [
      { network: 'facebook', url: 'https://facebook.com/lucyspa' },
      { network: 'zalo', url: 'https://zalo.me/0934936101' },
    ],
  },
  {
    id: blockId(2),
    type: 'APP',
    googlePlayUrl: 'https://play.google.com/store/apps/details?id=vn.lucyspa',
    appStoreUrl: 'https://apps.apple.com/vn/app/lucy-spa/id1',
  },
  { id: blockId(3), type: 'TEXT', text: 'Mở cửa mỗi ngày.\nĐặt lịch trước để không phải chờ.' },
  {
    id: blockId(4),
    type: 'LINKS',
    title: 'Khám phá',
    items: [
      { label: 'Dịch vụ', url: '/vi/services' },
      { label: 'Fanpage', url: 'https://facebook.com/lucyspa' },
    ],
  },
  {
    id: blockId(5),
    type: 'IMAGE',
    image: {
      alt: 'Chứng nhận',
      width: 800,
      height: 600,
      sources: [{ url: `/api/v1/public/media/${mediaId}/md`, width: 640 }],
    },
    linkUrl: '/vi/services',
  },
  { id: blockId(6), type: 'SLOGAN', text: 'Thư Giãn Tận Tâm' },
];

// Owner, 2026-10-22: the header shows the wordmark alone, centred on the bar; the L mark stays in the footer (and the favicon).
// Migration (Owner, 2026-10-29): the header's word was "LUCY SPA"; it is "LUCY" (the text is "Lucy", drawn in capitals by the stylesheet). Only the header's word changes: the link is still named "Lucy Spa" and the footer keeps its "Lucy Spa".
test('header: the wordmark "LUCY" stands alone (no L mark), named "Lucy Spa" by the link, in both languages; the footer shows "LUCY SPA" without the L', () => {
  for (const locale of ['vi', 'en'] as const) {
    const header = renderToStaticMarkup(<PublicHeader locale={locale} decor={null} />);
    const brand = /<div class="ls-site-brand">(.*?)<\/div>/s.exec(header)?.[1] ?? '';
    assert.match(
      brand,
      /<span class="ls-logo-text" aria-hidden="true" translate="no">Lucy<\/span>/,
    );
    assert.doesNotMatch(brand, />Lucy Spa<\/span>/);
    assert.match(brand, /aria-label="Lucy Spa[,"]/);
    // The first-paint script of the surface sits beside the link, inside the brand cell, and draws nothing.
    assert.match(
      brand,
      /<script>\(function\(\)\{try\{var h=document\.querySelector\('\.ls-site-header'\)/,
    );
    // Migration (Owner, 2026-10-31, ninth pasted message): no L drawing anywhere on the customer site, so the header no longer defines the 0 x 0 sprite for the footer and the footer draws no mark.
    assert.doesNotMatch(brand, /ls-logo-mark|<use|<svg|lucy-logo-paths/);
    assert.match(brand, new RegExp(`aria-label="${getSiteText(locale).header.brand}"`));
    const footer = renderToStaticMarkup(<PublicFooter locale={locale} site={site} year={2026} />);
    assert.doesNotMatch(footer, /ls-logo-mark|<use|lucy-logo-paths/);
    assert.match(
      footer,
      /<span class="ls-logo-text" aria-hidden="true" translate="no">LUCY SPA<\/span>/,
    );
  }
});

test('footer: the Owner blocks are drawn under the logo in order, with safe, named links', () => {
  const html = renderToStaticMarkup(
    <PublicFooter locale="vi" site={{ ...site, footerBlocks: blocks }} year={2026} />,
  );
  const order = [
    'ls-social"',
    'ls-store-badges',
    'ls-footer-text',
    'ls-footer-links"',
    'ls-footer-picture',
    'Thư Giãn Tận Tâm',
  ].map((marker) =>
    // The footer's own tagline under the logo has the same words as the slogan block: the block is the LAST one.
    marker === 'Thư Giãn Tận Tâm' ? html.lastIndexOf(marker) : html.indexOf(marker),
  );
  assert.ok(
    order.every((at) => at > 0),
    'every block is drawn',
  );
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
    'in the Owner order',
  );
  // The blocks sit in the brand column, before the contact column.
  assert.ok(order.every((at) => at < html.indexOf('Liên hệ')));
  // Social: round buttons that leave the site in a new tab, named for the network and the new tab.
  assert.match(
    html,
    /<a class="ls-social-btn" href="https:\/\/facebook.com\/lucyspa" target="_blank" rel="noopener noreferrer" aria-label="Facebook \(mở trong tab mới\)"/,
  );
  // The official Vietnamese badges, each with the official wording as its name.
  assert.match(html, /aria-label="Tải trên Google Play \(mở trong tab mới\)"/);
  assert.match(html, /aria-label="Tải về trên App Store \(mở trong tab mới\)"/);
  assert.match(html, /src="\/badges\/google-play-vi\.png"/);
  assert.match(html, /src="\/badges\/app-store-vi\.svg"/);
  // Text keeps its lines; a site link stays in the tab, an address opens a new one.
  assert.match(html, /<p class="ls-footer-text">Mở cửa mỗi ngày\.\nĐặt lịch trước/);
  assert.match(html, /<a href="\/vi\/services">Dịch vụ<\/a>/);
  assert.match(
    html,
    /<a href="https:\/\/facebook.com\/lucyspa" target="_blank" rel="noopener noreferrer" aria-label="Fanpage \(mở trong tab mới\)">Fanpage<\/a>/,
  );
  // The picture is a link to a site path (same tab); the link carries the name and the picture's alt is empty.
  assert.match(html, /<a aria-label="Chứng nhận" href="\/vi\/services"><img[^>]*alt=""/);
  assert.match(html, /srcSet="[^"]*\/md 640w"/);
  // Below the fold: no picture of the footer is preloaded or fetched before it is needed.
  assert.doesNotMatch(html, /rel="preload"/);
  assert.equal(html.match(/loading="lazy"/g)?.length, 3, 'two badges and the picture');
  // The slogan block is the shop's slogan as text.
  assert.match(html, /<p class="ls-footer-text">Thư Giãn Tận Tâm<\/p>/);
});

test('footer: the English footer uses the English badges and wording, and a hidden or empty block adds nothing', () => {
  const html = renderToStaticMarkup(
    <PublicFooter
      locale="en"
      site={{
        ...site,
        footerBlocks: [
          blocks[1] as PublicSiteResponse['footerBlocks'][number],
          {
            id: blockId(7),
            type: 'APP',
            googlePlayUrl: 'https://play.google.com/x',
            appStoreUrl: null,
          },
        ],
      }}
      year={2026}
    />,
  );
  assert.match(html, /aria-label="Get it on Google Play \(opens in a new tab\)"/);
  assert.match(html, /aria-label="Download on the App Store \(opens in a new tab\)"/);
  assert.match(html, /src="\/badges\/google-play-en\.png"/);
  assert.match(html, /src="\/badges\/app-store-en\.svg"/);
  // A badge is drawn only for the link that is set.
  assert.equal(html.match(/class="ls-store-badge"/g)?.length, 3);
  assert.equal(html.match(/src="\/badges\/app-store-en\.svg"/g)?.length, 1);
});

// Migration (Owner, 2026-10-24: the services demo is the standard, DESIGN.md 18.5.1).
// Old requirement (the 2026-10-23 build): a chip carried the number of its services; a card showed the price with the estimated time, a quiet "Đặt lịch" link and the arrow; a tile was a white
// caption with the name and an arrow.
// New requirement (the demo): a chip is its words only (no count); a card is the picture, the name, the sentence when there is one, the price and the arrow (no time and no booking link: both are on
// the service page, which the whole card opens); a tile is a link named by its group with the words on the picture. Whatever is not named here is unchanged.
// Earlier migration (Owner, 2026-10-23: the services demo and picture set; DESIGN.md 18.5.1).
// Old requirement (02-services PNG pair): one block for each group with a banner and a price table whose rows had the name, the time, the price, a quiet "Chi tiết" link and the filled
// "Đặt lịch" button; the h1 was "Danh sách dịch vụ" and the count was one visible status line.
// New requirement: "Tất cả" opens with one tile for each group and shows the first three services of every group as cards (picture, the name's link over the card, price, time, a quiet "Đặt lịch" and
// the arrow) with a link to the whole group; a group's chip shows that group's hero and all of its cards. The business rules are the old ones: "Tất cả" shows every group, a group's chip shows only
// that group, the chosen chip is marked (aria-current), the search is kept, the booking link carries the service, and the empty and error states keep the head.
test('services list: the filter links, the group tiles, a sample of each group on "Tất cả", a chosen group alone with its hero; cards with the name, price, time and booking link', () => {
  const all = renderToStaticMarkup(<ServicesView locale="vi" data={services} group="" />);
  assert.equal(all.match(/<h1[ >]/g)?.length, 1);
  assert.match(
    all,
    // Migration (Owner, 2026-10-26, motion system): the title carries the entrance class (index 1: the small label comes first).
    /<h1 class="ls-sl-h1 ls-enter" id="services-title" style="--ls-enter-index:1">Một khoảng nghỉ, dành riêng cho bạn\.<\/h1>/,
  );
  // The list is a top-level destination (the area home): no Back (DESIGN.md, C40/B7).
  assert.doesNotMatch(all, /ls-back/);
  // The chosen chip is filled and named by aria-current; "Tất cả" comes first and shows every group.
  assert.match(
    all,
    /<a aria-current="true" href="\/vi\/services"><span class="ls-chip-label">Tất cả<\/span><\/a><a href="\/vi\/services\?group=GOI"><span class="ls-chip-label">Gội đầu<\/span><\/a>/,
  );
  assert.doesNotMatch(all, /ls-chip-count/, 'no count on a tab');
  assert.equal(all.match(/<section class="ls-sl-group"/g)?.length, 2, 'every group');
  // One tile for each group, a link to that group's page (the same address as its chip); no hero on "Tất cả".
  assert.equal(all.match(/class="ls-sl-tile"/g)?.length, 2);
  assert.match(
    all,
    /<a class="ls-sl-tile" aria-label="Nail" data-group="NAIL"[^>]*href="\/vi\/services\?group=NAIL"/,
  );
  assert.doesNotMatch(all, /ls-sl-hero/);
  // The count is not said for a sample (it would say less than the chips); it is a status that stays empty and is drawn only for a search or a group's page.
  assert.match(all, /<p class="ls-sl-total" role="status" data-quiet="true"><\/p>/);
  // Each group's title line: its name (the h2 the section is named by) and the link to the whole group, named after the group.
  assert.match(all, /<h2 class="ls-sl-group-name" id="group-GOI">Gội đầu<\/h2>/);
  assert.match(
    all,
    /<a class="ls-sl-more" aria-label="Xem tất cả dịch vụ: Gội đầu" href="\/vi\/services\?group=GOI"/,
  );
  // A card is a list item: the name's link covers the card, then the price (named for a reader) and the arrow; no time and no booking link on the card.
  assert.match(
    all,
    /<h3 class="ls-sc-title"><a class="ls-sc-link" href="\/vi\/services\/GOI_THUONG">Gội thường<\/a><\/h3>/,
  );
  assert.doesNotMatch(all, /ls-sc-book|ls-sc-time|Dự kiến: /);
  assert.match(all, /<span class="ls-visually-hidden">Giá: <\/span>50\.000 ₫/);
  assert.match(
    all,
    /<p class="ls-sc-desc">Nhẹ nhàng<\/p>/,
    'the Owner description, when there is one',
  );
  // A per-nail price reads "from" on a card.
  assert.match(all, /từ 5\.000 ₫\/ngón/);
  // There is no table any more.
  assert.doesNotMatch(all, /ls-sl-row|ls-sl-details|ls-sl-banner|ls-sl-bar|ls-sl-thead/);
  // One surface rule (Owner, 2026-10-18): every section sits on the page, no band carries its own color.
  assert.doesNotMatch(all, /ls-band--(base|alt)/);
  assert.match(all, /role="search"/);

  // A group's page: only that group, its hero (the h2), all its cards, no tiles.
  const nail = renderToStaticMarkup(<ServicesView locale="vi" data={services} group="NAIL" />);
  assert.match(nail, /Đính đá/);
  assert.doesNotMatch(nail, /Gội thường/);
  assert.equal(nail.match(/<section class="ls-sl-group"/g)?.length, 1, 'a chosen group alone');
  assert.match(nail, /class="ls-sl-hero" data-group="NAIL"/);
  assert.match(nail, /<h2 class="ls-sl-group-name" id="group-NAIL">Nail<\/h2>/);
  assert.doesNotMatch(nail, /ls-sl-tiles|ls-sl-more/);
  assert.match(
    nail,
    /<a aria-current="true" href="\/vi\/services\?group=NAIL"><span class="ls-chip-label">Nail<\/span><\/a>/,
  );
  assert.match(
    renderToStaticMarkup(<ServicesView locale="vi" data={null} group="" />),
    /Không tải được danh mục dịch vụ/,
  );
  assert.match(
    renderToStaticMarkup(<ServicesView locale="en" data={{ groups: [] }} group="" />),
    /There are no services to show yet/,
  );
  // The empty and error states keep the head and the page's one h1, and draw no chips, cards or tiles.
  for (const data of [null, { groups: [] }]) {
    const state = renderToStaticMarkup(<ServicesView locale="vi" data={data} group="" />);
    assert.equal(state.match(/<h1[ >]/g)?.length, 1);
    assert.doesNotMatch(state, /ls-sl-chips|ls-sl-group|ls-sc-card|ls-sl-tiles|ls-sl-strip/);
  }
  // The Owner's sentence of a group (the one written for the home card) is the title line's and the tile's sentence; none, none.
  const tagged = renderToStaticMarkup(
    <ServicesView
      locale="vi"
      data={services}
      group=""
      site={{
        featuredGroups: [{ code: 'GOI', description: 'Nhẹ nhàng, thư giãn.' }],
      }}
    />,
  );
  assert.match(tagged, /<p class="ls-sl-group-tag">Nhẹ nhàng, thư giãn\.<\/p>/);
  // Migration (Owner, 2026-10-24, the four tiles share their rows): the old assertion pinned the sentence as the tag's only child. The requirement that replaced it: the tag holds the real words in a
  // span of its own plus an invisible aria-hidden twin of every sentence of the four (so every tile's sentence area is as tall as the tallest needs); a tile with no sentence of its own still
  // gets the (empty) area, so its name stands on the same line as the others'.
  const twin = '<span class="ls-sl-tile-reserve" aria-hidden="true">Nhẹ nhàng, thư giãn.</span>';
  assert.ok(
    tagged.includes(`<span class="ls-sl-tile-tag"><span>Nhẹ nhàng, thư giãn.</span>${twin}</span>`),
  );
  assert.equal(
    tagged.match(/<span class="ls-sl-tile-tag">/g)?.length,
    2,
    'every tile has the area',
  );
  assert.ok(
    tagged.includes(`<span class="ls-sl-tile-tag"><span></span>${twin}</span>`),
    'a tile with no sentence keeps the empty area',
  );
  // The name and its arrow are one row, followed by an invisible twin of every name of the four; the twins are hidden from readers (aria-hidden) and from sight.
  assert.ok(
    tagged.includes(
      '<span class="ls-sl-tile-name"><span class="ls-sl-tile-row"><span>Gội đầu</span><svg',
    ),
  );
  assert.ok(
    tagged.includes('<span class="ls-sl-tile-reserve" aria-hidden="true">Nail</span></span>'),
  );
  assert.doesNotMatch(all, /ls-sl-group-tag|ls-sl-tile-tag/);
});

// New (Owner, 2026-10-24): the demo's sentence slots (tile line, group sentences, card description) are built; the Owner's own words win, and a draft stands in only in the Vietnamese review build:
// never on a live site (no switch) and never on the English page (the drafts are Vietnamese).
test('services list: a draft fills an empty sentence slot only with the review switch on and only in Vietnamese; the Owner words and descriptions win', () => {
  const drafts = {
    groups: [
      {
        ...services.groups[0]!,
        code: 'GOI_DAU',
        name: 'Gội đầu',
        services: [{ ...unit, code: 'GOI_THUONG', name: 'Gội thường', description: null }],
      },
    ],
  };
  const off = renderToStaticMarkup(<ServicesView locale="vi" data={drafts} group="" />);
  assert.doesNotMatch(
    off,
    /Gói gội đầu cơ bản|Các gói gội đầu tại Lucy Spa|ls-sc-desc|ls-sl-tile-tag|ls-sl-group-tag/,
  );
  const on = renderToStaticMarkup(<ServicesView locale="vi" data={drafts} group="" proposals />);
  assert.match(on, /<p class="ls-sc-desc">Gói gội đầu cơ bản\.<\/p>/);
  // Migration (2026-10-24, shared rows): the draft sentence now sits in a span inside the tag, followed by the invisible twin of every sentence.
  assert.match(
    on,
    /<span class="ls-sl-tile-tag"><span>Các gói gội đầu tại Lucy Spa\.<\/span><span class="ls-sl-tile-reserve" aria-hidden="true">Các gói gội đầu tại Lucy Spa\.<\/span><\/span>/,
  );
  assert.match(
    on,
    /<p class="ls-sl-group-tag">Chọn gói gội đầu theo thời gian và nhu cầu của bạn\.<\/p>/,
  );
  const hero = renderToStaticMarkup(
    <ServicesView locale="vi" data={drafts} group="GOI_DAU" proposals />,
  );
  assert.match(
    hero,
    /<p class="ls-sl-group-tag">Các gói gội đầu tại Lucy Spa\. Xem thời gian dự kiến/,
  );
  const en = renderToStaticMarkup(<ServicesView locale="en" data={drafts} group="" proposals />);
  assert.doesNotMatch(
    en,
    /Gói gội đầu cơ bản|Các gói gội đầu tại Lucy Spa|ls-sc-desc|ls-sl-tile-tag|ls-sl-group-tag/,
  );
  // The Owner's description of a service wins over the draft.
  const own = {
    groups: [
      {
        ...drafts.groups[0]!,
        services: [
          { ...unit, code: 'GOI_THUONG', name: 'Gội thường', description: 'Lời của Chủ tiệm' },
        ],
      },
    ],
  };
  const owned = renderToStaticMarkup(<ServicesView locale="vi" data={own} group="" proposals />);
  assert.match(owned, /<p class="ls-sc-desc">Lời của Chủ tiệm<\/p>/);
  assert.doesNotMatch(owned, /Gói gội đầu cơ bản/);
});

// Migration (Owner, 2026-10-24).
// Old requirement: the head-wash group's page ended with an extra block (the scalp-massage and herbs pictures, a white card with the booking button), no questions were drawn, and every picture of
// the list carried the label "Ảnh minh họa".
// New requirement: the extra block is gone (no picture, no white card, no gap); a group's page reads hero, cards, questions, strip; no picture of the list carries a label.
test('services list: "Tất cả" shows a group of up to four whole and the first three of a longer one, its page shows all of them, numbered for the head wash; no extra block under the head wash and no label over a picture', () => {
  const four = {
    groups: [
      {
        ...services.groups[0]!,
        code: 'GOI_DAU',
        services: ['A', 'B', 'C', 'D'].map((letter) => ({
          ...unit,
          code: `S_${letter}`,
          name: `Dịch vụ ${letter}`,
        })),
      },
    ],
  };
  const all = renderToStaticMarkup(<ServicesView locale="vi" data={four} group="" />);
  // Migration (Owner, 2026-10-24): a group of up to four is shown whole on "Tất cả" (the demo draws its four head-wash packages four across); a longer one shows its first three.
  assert.equal(all.match(/class="ls-sc-card"/g)?.length, 4);
  const five = {
    groups: [
      {
        ...four.groups[0]!,
        services: [...four.groups[0]!.services, { ...unit, code: 'S_E', name: 'Dịch vụ E' }],
      },
    ],
  };
  const longer = renderToStaticMarkup(<ServicesView locale="vi" data={five} group="" />);
  assert.equal(longer.match(/class="ls-sc-card"/g)?.length, 3);
  assert.doesNotMatch(longer, /Dịch vụ D/);
  // The head-wash and skin-care pages number their cards (the demo does); "Tất cả" does not.
  assert.doesNotMatch(all, /ls-sc-num/);
  const group = renderToStaticMarkup(<ServicesView locale="vi" data={four} group="GOI_DAU" />);
  assert.equal(group.match(/class="ls-sc-card"/g)?.length, 4);
  assert.match(group, /<ul class="ls-sl-grid" data-count="4">/);
  assert.match(group, /<p class="ls-sc-num" aria-hidden="true">04<\/p>/);
  // The head-wash group has nothing after its cards but the questions and the strip: no extra block, no scalp-massage or herbs picture, no white booking card.
  assert.doesNotMatch(group, /ls-sl-editorial|ls-sl-ed-|editorial-scalp|editorial-herbal/);
  for (const html of [all, group]) {
    assert.doesNotMatch(html, /ls-illus-tag|Ảnh minh họa/, 'no label over a picture');
  }
  const order = ['ls-sl-hero', 'ls-sl-grid', 'ls-sl-faq', 'ls-sl-strip-band'].map((marker) =>
    group.indexOf(marker),
  );
  assert.ok(order.every((at) => at > 0));
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
    'hero, cards, questions, strip',
  );
  // The strip at the foot: the booking words and the link into the booking flow.
  assert.match(group, /<section[^>]*aria-labelledby="services-strip-title"/);
  assert.match(group, /\/boutique\/services\/footer-strip\.webp/);
});

// New (Owner, 2026-10-24): a set of questions under the cards of "Tất cả" and of each group, never one set for all. Answers read the catalog (each service's own time and price), the shop profile and
// the Owner's published policy (quoted, with a link); the drafts that have no source are not drawn on a live site.
const group4 = (
  code: string,
  name: string,
  list: [string, string, number, number, string, boolean?][],
) => ({
  ...services.groups[0]!,
  code,
  name,
  services: list.map(([serviceCode, serviceName, min, max, price, perNail]) => ({
    ...unit,
    code: serviceCode,
    name: serviceName,
    estimatedMinMinutes: min,
    estimatedMaxMinutes: max,
    priceMinVnd: price,
    priceMaxVnd: price,
    pricingUnit: perNail ? ('PER_NAIL' as const) : ('PER_SERVICE' as const),
  })),
});
const catalog4: PublicServicesResponse = {
  groups: [
    group4('GOI_DAU', 'Gội đầu', [
      ['GOI_THUONG', 'Gội thường', 30, 45, '40000'],
      ['GOI_CAO_CAP', 'Gội cặp (dầu cao cấp)', 30, 45, '55000'],
      ['GOI_DUONG_SINH', 'Gội dưỡng sinh', 60, 80, '120000'],
    ]),
    group4('CHAM_SOC_DA_MAT', 'Chăm sóc da mặt', [
      ['RUA_MAT', 'Rửa mặt sạch sâu', 15, 20, '15000'],
    ]),
    group4('NAIL', 'Nail', [['DINH_DA_CHARM', 'Đính đá/charm', 15, 20, '5000', true]]),
    group4('MASSAGE', 'Massage', [
      ['MASSAGE_CHAN_30', 'Massage chân 30 phút', 30, 30, '80000'],
      ['MASSAGE_CHAN_60', 'Massage chân 60 phút', 60, 60, '150000'],
    ]),
  ],
};
const faqSite = {
  featuredGroups: [],
  hours: [{ weekdays: [1, 2, 3, 4, 5, 6, 7], closed: false, opensAt: '09:00', closesAt: '21:00' }],
  address: '04 Nguyễn Quang Bích, Đà Nẵng',
  hotline: '0934 936 101',
};
const faqOf = (group: string, extra: { locale?: 'vi' | 'en'; proposals?: boolean } = {}) =>
  renderToStaticMarkup(
    <ServicesView
      locale={extra.locale ?? 'vi'}
      data={catalog4}
      group={group}
      site={faqSite}
      proposals={extra.proposals ?? false}
    />,
  );
const questionsOf = (html: string) =>
  [
    ...(/class="ls-sl-faq".*?<\/section>/s.exec(html)?.[0] ?? '').matchAll(
      /<span class="ls-accordion-title">(.*?)<\/span>/g,
    ),
  ].map((match) => match[1]);

test('services FAQ: a set for "Tất cả" and a different set for each group, in the kit accordion with the aria it needs, closed panels out of the focus order', () => {
  const all = faqOf('');
  assert.match(all, /<h2 class="ls-sl-faq-title" id="services-faq-title">Câu hỏi thường gặp<\/h2>/);
  const sets = ['', 'GOI_DAU', 'CHAM_SOC_DA_MAT', 'NAIL', 'MASSAGE'].map((group) =>
    questionsOf(faqOf(group)).join('|'),
  );
  assert.equal(new Set(sets).size, 5, 'five different sets');
  assert.ok(
    sets.every((set) => set.split('|').length >= 3),
    'at least three questions each',
  );
  // The accordion: a button in a heading per row, aria-expanded false, aria-controls its panel, the panel inert while closed.
  assert.equal(all.match(/aria-expanded="false"/g)?.length, questionsOf(all).length);
  assert.match(all, /class="ls-accordion-trigger"[^>]*aria-controls="[^"]+"/);
  assert.match(all, /<div id="[^"]+" role="region"[^>]*data-animated="true"[^>]*inert=""/);
  // Headings stay in order: h1, the group's h2, the cards' h3, the questions' h2 and h3.
  assert.match(all, /<h3 class="ls-accordion-heading">/);
});

test('services FAQ: the answers read the catalog (each service its own time and price), the shop and the policy; the drafts with no source stay off a live site', () => {
  const hair = faqOf('GOI_DAU');
  // The time of each service is its own, never one time for the group.
  assert.match(hair, /<li>Gội thường: 30–45 phút<\/li>/);
  assert.match(hair, /<li>Gội dưỡng sinh: 60–80 phút<\/li>/);
  assert.match(hair, /<li>Gội dưỡng sinh: 120\.000 ₫<\/li>/);
  // Migration (Owner, 2026-10-24): the price note ("Thời gian là dự kiến; giá cuối cùng được chốt tại tiệm.") used to close every answer, so an answer about time carried a note about prices.
  // New requirement: neither the time nor the price answer of a group without per-nail prices carries it.
  assert.doesNotMatch(hair, /Thời gian là dự kiến; giá cuối cùng được chốt tại tiệm\./);
  assert.doesNotMatch(faqOf(''), /Thời gian là dự kiến; giá cuối cùng được chốt tại tiệm\./);
  // The pair of premium shampoo and conditioner is not two guests (the Owner's sentence), only when that service exists.
  assert.match(
    hair,
    /Gội cặp là gội bằng cặp dầu gội và dầu xả cao cấp, không phải gội cho hai người\./,
  );
  assert.doesNotMatch(faqOf('MASSAGE'), /Gội cặp/);
  // Massage 30 and 60 minutes are two services with two times.
  assert.match(
    faqOf('MASSAGE'),
    /<li>Massage chân 30 phút: 30 phút<\/li><li>Massage chân 60 phút: 60 phút<\/li>/,
  );
  // A per-nail group explains the unit with the Owner's own sentence, and only for the services priced by the nail (Owner, 2026-10-24: it is not said of a whole list).
  assert.match(
    faqOf('NAIL'),
    /<p>Đính đá\/charm: Tính theo số ngón; số ngón và giá cuối cùng được chốt tại tiệm\.<\/p>/,
  );
  assert.doesNotMatch(faqOf('GOI_DAU'), /Tính theo số ngón/);
  // "Tất cả": opening hours and address from the shop profile, a range by group from the catalog.
  const all = faqOf('');
  assert.match(all, /<li>Mỗi ngày: 09:00 – 21:00<\/li>/);
  assert.match(all, /Địa chỉ: 04 Nguyễn Quang Bích, Đà Nẵng/);
  assert.match(all, /<li>Gội đầu: 30–80 phút<\/li>/);
  // A policy answer quotes the Owner's page and links to it; the hotline is the shop's.
  assert.match(all, /hotline 0934 936 101, Facebook hoặc đến trực tiếp/);
  assert.match(
    all,
    /<a class="ls-sl-faq-link" href="\/vi\/chinh-sach-dat-lich">Xem chính sách đặt lịch<\/a>/,
  );
  // The drafts: none on a live site, all of them when the local review switch is on.
  const live = questionsOf(faqOf(''));
  const review = questionsOf(faqOf('', { proposals: true }));
  assert.ok(!live.includes('Nên chọn dịch vụ nào?'));
  assert.ok(review.includes('Nên chọn dịch vụ nào?'));
  assert.equal(review.length, live.length + 1);
  for (const group of ['GOI_DAU', 'CHAM_SOC_DA_MAT', 'NAIL', 'MASSAGE']) {
    assert.ok(
      questionsOf(faqOf(group, { proposals: true })).length > questionsOf(faqOf(group)).length,
      `${group} has a draft`,
    );
  }
});

test('services FAQ: English gets only the answers that read the catalog and the shop (the English policy pages are not written yet)', () => {
  const en = faqOf('', { locale: 'en', proposals: true });
  const questions = questionsOf(en);
  assert.ok(questions.includes('How long does each service take?'));
  assert.ok(questions.includes('When is Lucy Spa open?'));
  assert.doesNotMatch(en, /ls-sl-faq-link|chinh-sach/);
  assert.doesNotMatch(en, /Tôi/);
});

const photo = {
  alt: 'Ảnh dịch vụ',
  width: 800,
  height: 600,
  sources: [
    { url: '/api/v1/public/media/0f6e0a52-2f0c-4a1b-9c55-1f4e2d6a7b8c/md', width: 640 },
    { url: '/api/v1/public/media/0f6e0a52-2f0c-4a1b-9c55-1f4e2d6a7b8c/lg', width: 1280 },
  ],
};

// Old: the photo slot `ls-svd-slot`, the optional bands each in its own band with check marks, the booking band and the phone bar. Replaced by the
// 03-service-detail PNG pair: the description and the optional blocks (what is included, the steps, the FAQ) side by side in one info band, each drawn
// only when the Owner wrote it; no booking band and no phone bar (the PNG has neither: its one "Đặt lịch" is in the hero).
test('service detail (C11b): the Owner’s photo replaces the placeholder, and each optional block appears only with content', () => {
  const base: PublicServiceDetailResponse = {
    service: { ...services.groups[0]!.services[0]!, image: photo },
    content: { included: [], steps: [], faq: [] },
    group: { code: 'GOI', name: 'Gội đầu' },
    related: [],
  };
  const bare = renderToStaticMarkup(<ServiceDetailView locale="vi" detail={base} />);
  assert.match(bare, /<img[^>]*class="ls-slot-img"[^>]*alt="Ảnh dịch vụ"/);
  assert.match(bare, /srcSet="[^"]*\/md 640w, [^"]*\/lg 1280w"/);
  assert.doesNotMatch(bare, /Ảnh của tiệm/);
  assert.doesNotMatch(
    bare,
    /Dịch vụ bao gồm|Các bước thực hiện|Câu hỏi thường gặp|Thông tin dịch vụ/,
  );
  assert.doesNotMatch(bare, /ls-sd-info/);

  const full = renderToStaticMarkup(
    <ServiceDetailView
      locale="vi"
      detail={{
        ...base,
        service: { ...base.service, image: null, description: 'Gội và massage nhẹ.' },
        content: {
          included: ['Gội đầu thảo dược', 'Massage cổ vai'],
          steps: ['Rửa tóc', 'Xả sạch'],
          faq: [{ question: 'Có đau không?', answer: 'Không đau.' }],
        },
      }}
    />,
  );
  // Migration (2026-10-23): the detail page draws the same picture as the card of that service. Old: with no Owner photo, the group's generic illustration (hairwash-720).
  // New: the bundled illustration of the exact service code (GOI_THUONG), so the photo that travels from the list lands on the same picture.
  assert.match(
    full,
    /<img[^>]*class="ls-slot-img"[^>]*srcSet="\/boutique\/services\/GOI_THUONG-768\.webp 768w, \/boutique\/services\/GOI_THUONG\.webp 1536w"/,
  );
  assert.doesNotMatch(full, /Ảnh của tiệm/);
  assert.match(
    full,
    /<h2[^>]*id="info-title"[^>]*>Thông tin dịch vụ<\/h2><p class="ls-sd-desc">Gội và massage nhẹ\.<\/p>/,
  );
  assert.match(full, /<h2[^>]*id="included-title"[^>]*>Dịch vụ bao gồm<\/h2>/);
  assert.match(
    full,
    /<ul class="ls-sd-list"><li>Gội đầu thảo dược<\/li><li>Massage cổ vai<\/li><\/ul>/,
  );
  assert.match(full, /<h2[^>]*id="steps-title"[^>]*>Các bước thực hiện<\/h2>/);
  assert.match(full, /<ol class="ls-sd-steps"><li>Rửa tóc<\/li><li>Xả sạch<\/li><\/ol>/);
  assert.match(full, /<h2[^>]*id="faq-title"[^>]*>Câu hỏi thường gặp<\/h2>/);
  assert.match(full, /aria-expanded="false"[^>]*>.*Có đau không\?/s);
  // No alternating bands (Owner, 2026-10-18).
  assert.doesNotMatch(full, /ls-band--(base|alt)/);
  // Only one language's content reaches the page: an English visitor gets the English headings.
  assert.match(
    renderToStaticMarkup(
      <ServiceDetailView
        locale="en"
        detail={{ ...base, content: { included: ['Towel'], steps: [], faq: [] } }}
      />,
    ),
    /What is included/,
  );
});

// Migration (Owner, 2026-10-23: the services demo and picture set; DESIGN.md 18.5.1).
// Old requirement (C11b, the 02 PNG pair): a row had a small square photo only when the Owner chose one; a group's banner took the Owner's photo of the group, else the unbranded illustration of that care, else no picture.
// New requirement: every card has a picture: the Owner's photo of the service always wins; with none, the bundled illustration of that EXACT service code (no label over it: Owner, 2026-10-24); with none, the stand-in of the group's
// kind of care; with none, no picture. A name that only looks like a mapped one never gets the mapped picture. A group's tile and hero follow the same order by group code.
test('service pictures: the Owner’s photo wins, then the picture of the exact code, then the stand-in of the care, then none', () => {
  const withPhoto = renderToStaticMarkup(
    <ServicesView
      locale="vi"
      data={{
        groups: [
          {
            ...services.groups[0]!,
            code: 'GOI_DAU',
            image: photo,
            services: [{ ...services.groups[0]!.services[0]!, image: photo }],
          },
        ],
      }}
      group=""
    />,
  );
  // The group's tile and the card's picture are both the Owner's pictures (both alt are empty: the group's name and the service's name are beside them), and neither carries the illustration label.
  assert.equal(
    withPhoto.match(/<img[^>]*src="\/api\/v1\/public\/media\/[^"]*\/md"[^>]*alt=""/g)?.length,
    2,
  );
  assert.doesNotMatch(withPhoto, /ls-illus-tag/);
  assert.doesNotMatch(withPhoto, /\/boutique\/services\/(GOI_THUONG|group-GOI_DAU)/);
  // The bundled pictures: the exact service code and the exact group code.
  const bundled = renderToStaticMarkup(
    <ServicesView
      locale="vi"
      data={{
        groups: [
          {
            ...services.groups[0]!,
            code: 'GOI_DAU',
            services: [
              services.groups[0]!.services[0]!,
              { ...unit, code: 'MASSAGE_CHAN_30', name: 'Massage chân 30 phút' },
              // The name of a mapped service on a code that is not mapped: no picture of that name is borrowed.
              { ...unit, code: 'KHAC_01', name: 'Massage chân 60 phút' },
            ],
          },
        ],
      }}
      group=""
    />,
  );
  assert.match(bundled, /src="\/boutique\/services\/GOI_THUONG-768\.webp"/);
  assert.match(bundled, /src="\/boutique\/services\/MASSAGE_CHAN_30\.webp"/);
  assert.doesNotMatch(bundled, /MASSAGE_CHAN_60/);
  assert.match(bundled, /src="\/boutique\/services\/group-GOI_DAU-1086\.webp"/);
  assert.match(bundled, /data-focus="left"/, 'the head-wash panorama is cropped to keep the guest');
  assert.doesNotMatch(bundled, /ls-illus-tag|Ảnh minh họa/, 'no label over a picture of the list');
  // A group no picture fits has no picture: the tile and the card draw no frame.
  const odd = renderToStaticMarkup(
    <ServicesView
      locale="vi"
      data={{
        groups: [
          {
            ...services.groups[0]!,
            code: 'KHAC',
            name: 'Dịch vụ khác',
            services: [{ ...unit, code: 'KHAC_01', name: 'Dịch vụ lạ' }],
          },
        ],
      }}
      group=""
    />,
  );
  assert.match(
    odd,
    /class="ls-sl-tile" aria-label="Dịch vụ khác" data-group="KHAC" data-picture="false" href="\/vi\/services\?group=KHAC"/,
  );
  assert.match(odd, /class="ls-sc-card" data-picture="false"/);
  assert.doesNotMatch(odd, /ls-sl-tile-photo|ls-sc-photo/);
});

// Old: an icon-only back chevron, the price and the time as values with their icon, a text link "Tất cả dịch vụ", the related services as a scroll row of
// outline-booking cards, a booking band and a phone bar with the price. Replaced by the 03 PNG pair: a breadcrumb, two labelled facts, the one filled
// "Đặt lịch" with the price note under it, and the related services as a grid of at most four cards with a link to the group's list.
test('service detail: facts, the per-nail note, the booking link and the group neighbours', () => {
  const detail: PublicServiceDetailResponse = {
    service: services.groups[1]!.services[0]!,
    content: { included: [], steps: [], faq: [] },
    group: { code: 'NAIL', name: 'Nail' },
    related: [{ ...unit, code: 'SON_GEL', name: 'Sơn gel' }],
  };
  const html = renderToStaticMarkup(
    <ServiceDetailView locale="vi" detail={detail} />,
    '/vi/services/DINH_DA',
  );
  assert.match(html, /<h1 class="ls-sd-title" id="service-title">Đính đá \/ charm<\/h1>/);
  // One way back: the path above the page (a named nav; the page is the last entry and not a link), and no icon-only chevron as well.
  const trail = /<nav class="ls-trail" aria-label="Đường dẫn">(.*?)<\/nav>/.exec(html)?.[1] ?? '';
  assert.match(trail, /<a href="\/vi">Trang chủ<\/a>/);
  assert.match(trail, /<a href="\/vi\/services">Dịch vụ<\/a>/);
  assert.match(trail, /<li aria-current="page"><span>Đính đá \/ charm<\/span><\/li>/);
  assert.doesNotMatch(html, /ls-back|Quay lại Dịch vụ/);
  // The time and the price are two labelled facts: the label is a term, the value its definition (the label is shown on a desktop, spoken on a phone).
  assert.match(html, /<dt>Thời gian thực hiện<\/dt><dd>30–45 phút<\/dd>/);
  assert.match(html, /<dt>Giá dịch vụ<\/dt><dd>5\.000 ₫ – 30\.000 ₫\/ngón<\/dd>/);
  assert.match(html, /Tính theo số ngón/);
  // Without a session provider the visitor counts as read and not a member: the booking entry leads to sign-in with the service in `next` (the shared `BookingLink`).
  assert.match(html, /href="\/vi\/account\/login\?next=%2Fvi%2Fbooking%3Fservice%3DDINH_DA"/);
  assert.match(html, /Sơn gel/);
  // The page's one filled button is the hero's; the related services are cards that carry no button of their own (the whole card opens the service).
  assert.equal(html.match(/ls-btn-primary/g)?.length, 1);
  assert.equal(html.match(/data-book-cta=/g)?.length, 1);
  assert.doesNotMatch(html, /ls-svc-bar|ls-action-bar|id="cta-title"|ls-svd-cta/);
  // The row carries its card count (sixteenth message: a row of fewer than four is centred from 1024 px); here the group has one neighbour.
  assert.match(html, /<ul class="ls-sd-rel-grid" data-count="1">/);
  assert.match(html, /<a class="ls-sd-all" href="\/vi\/services\?group=NAIL">Xem tất cả dịch vụ/);
  // The path (not a list of cards) answers "where am I"; no FAQ, steps or "what is included" block while the Owner wrote none.
  assert.doesNotMatch(html, /FAQ|Câu hỏi|Bao gồm|Các bước|Thông tin dịch vụ/i);
  assert.doesNotMatch(html, /ls-band--(base|alt)/);
  const plain = renderToStaticMarkup(
    <ServiceDetailView
      locale="vi"
      detail={{ ...detail, service: services.groups[0]!.services[0]! }}
    />,
  );
  assert.match(plain, /Thời gian là dự kiến/);
  assert.match(
    renderToStaticMarkup(<ServiceDetailView locale="vi" detail={null} />),
    /Không tải được danh mục dịch vụ/,
  );
  // At most four related services are drawn; the rest of the group is one link away.
  const many = renderToStaticMarkup(
    <ServiceDetailView
      locale="vi"
      detail={{
        ...detail,
        related: Array.from({ length: 6 }, (_, index) => ({
          ...unit,
          code: `S${index}`,
          name: `Dịch vụ ${index}`,
        })),
      }}
    />,
  );
  assert.equal(many.match(/class="ls-sd-rel"/g)?.length, 4);
});

// Migration (Owner, 2026-11-02): the old requirement was a "Đặt lịch" call to action in the shared header, the same on every page. The requirement that replaced it: the header has no such button (the end group is the language, the account and the cart); the
// entry stands under the sentence of the home's hero and of the services page's head, the standard filled pill, through the one booking entry, and leads to the stand-alone booking page.
test('hero booking button: a filled burgundy pill through BookingLink to the stand-alone booking page (sign-in first for a visitor who is not a member)', () => {
  // Rendered with no session provider (the admin's season preview): a visitor who is not signed in goes straight to sign-in and back to booking (Owner 2026-10-28, no member-area skeleton on the way).
  const vi = renderToStaticMarkup(<HeroBook locale="vi" index={2} />);
  assert.match(vi, /data-hero-book=""/);
  assert.match(
    vi,
    /<a [^>]*href="\/vi\/account\/login\?next=%2Fvi%2Fbooking"[^>]*>Đặt lịch ngay<\/a>/,
  );
  assert.match(vi, /class="ls-btn ls-btn-primary[^"]*ls-cta-sheen/);
  assert.match(
    renderToStaticMarkup(<HeroBook locale="en" index={3} />),
    /href="\/en\/account\/login\?next=%2Fen%2Fbooking"[^>]*>Book now</,
  );
});

// Migration (Owner, 2026-10-29, the contact block): the old requirement was the Owner's own order of the facts, custom lines drawn among them, and no band when the whole strip is off. The requirement that replaced
// it: the block is three columns in a FIXED order, address, hours, phone, drawn from the shop profile and only for the items the Owner kept on in the facts; a custom line has no place in the design and is not drawn
// here (it stays on the contact page); a block with none of the three is not drawn at all.
test('home contact block: address, hours, phone in that order, only the items kept on, custom lines left to the contact page, nothing when none', () => {
  const custom = { kind: 'CUSTOM' as const, icon: 'sparkles' as const, text: 'Thông tin bổ sung' };
  const html = home({
    ...full,
    site: {
      ...site,
      mapUrl: 'https://maps.example.com/lucy',
      facts: [
        custom,
        { kind: 'HOTLINE', icon: 'phone', text: null },
        { kind: 'HOURS', icon: 'clock', text: null },
        { kind: 'ADDRESS', icon: 'map-pin', text: null },
      ],
    },
  });
  // The block's order, not the admin list's: the address, then the hours, then the number; the custom line is not drawn; the address opens the Owner's map link.
  const address = html.indexOf('04 Nguyễn Quang Bích, Đà Nẵng');
  const hours = html.indexOf('09:00 – 21:00');
  const phone = html.indexOf('href="tel:+84934936101"');
  assert.ok(address > 0 && address < hours && hours < phone, 'address, hours, phone');
  assert.doesNotMatch(html, /Thông tin bổ sung/);
  assert.match(
    html,
    /<a class="ls-contact-sub ls-visit-fact-link" href="https:\/\/maps\.example\.com\/lucy" target="_blank" rel="noopener noreferrer"/,
  );
  // One list of three items in one block; the icons are decoration (hidden from assistive technology); the block is not a button and not a link as a whole.
  assert.equal(html.match(/<ul class="ls-contact-list">/g)?.length, 1);
  assert.equal(html.match(/class="ls-contact-item"/g)?.length, 3);
  const block = /<div class="ls-contact-block">(.*?)<\/ul><\/div>/s.exec(html)?.[1] ?? '';
  assert.equal(block.match(/<svg[^>]*aria-hidden="true"/g)?.length, 3);
  assert.doesNotMatch(block, /<button|role="button"/);
  assert.equal(block.match(/<a /g)?.length, 2, 'only the map link and the number are links');
  // A hidden item is not drawn: no hours kept, no hours column.
  const noHours = home({
    ...full,
    site: {
      ...site,
      facts: [
        { kind: 'HOTLINE', icon: 'phone', text: null },
        { kind: 'ADDRESS', icon: 'map-pin', text: null },
      ],
    },
  });
  assert.doesNotMatch(noHours, /09:00 – 21:00/);
  assert.equal(noHours.match(/class="ls-contact-item"/g)?.length, 2);
  // Only a custom line kept, or the whole strip off: no block at all.
  assert.doesNotMatch(
    home({ ...full, site: { ...site, facts: [custom] } }),
    /ls-contact-block|Thông tin bổ sung/,
  );
  assert.doesNotMatch(home({ ...full, site: { ...site, facts: [] } }), /ls-contact-block/);
});

// New (Owner, 2026-10-29): the order of the home page's related part is the pair of cards, the contact block, the services row, the brand strip, the featured products; nothing duplicated, and the old foot band is gone.
test('home order: the pair, the contact block, "Một số dịch vụ", the brand strip, the products; the contact block is drawn once and nothing follows the products', () => {
  const logo = (name: string) => ({
    alt: name,
    width: 400,
    height: 120,
    sources: [{ url: `/api/v1/public/media/${name}/md`, width: 640 }],
  });
  const brands = ['a', 'b', 'c'].map((code, order) => ({
    code,
    name: code.toUpperCase(),
    logo: logo(code),
    onHome: true,
    homeSortOrder: order,
  }));
  // Migration (Owner, 2026-10-31): the account section is the Owner's content (shop profile), so this fixture carries it (the four rows of the migration's default, on the home page).
  const html = home({
    ...full,
    site: { ...site, accountPerks: PERKS },
    products: { ...catalog, brands },
  });
  const at = (needle: string) => html.indexOf(needle);
  assert.equal(html.match(/ls-contact-block/g)?.length, 1, 'moved, not copied');
  assert.ok(at('ls-hero-pair') > 0);
  assert.ok(at('ls-hero-pair') < at('ls-contact-block'), 'the contact block is under the pair');
  assert.ok(at('ls-contact-block') < at('home-services-title'), 'and before the services row');
  assert.ok(
    at('home-services-title') < at('ls-band-brands'),
    'the brand strip follows the services',
  );
  assert.ok(at('ls-band-brands') < at('home-products-title'), 'and comes before the products');
  assert.doesNotMatch(html, /ls-band-facts|ls-visit-band|ls-visit-title/);
  // The strip is a plain block of the page's main, never inside the container that holds the content, and carries no title: its logos link to the brand's list.
  assert.match(html, /<div class="ls-band-brands"><div[^>]*><div class="ls-brand-band">/);
  assert.doesNotMatch(html, /ls-brand-eyebrow|Thương hiệu mỹ phẩm tại Lucy Spa|brand-band-title/);
  assert.match(html, /href="\/vi\/products\?brand=a"/);
  // The contact block's band comes before the services row. Migration (Owner, 2026-10-30, sixth pasted message): the account section "Tiện ích tài khoản Lucy Spa" is now the last band (it keeps the page's gap above the footer); old: the products row was.
  assert.ok(at('ls-band-contact') < at('home-services-title'));
  // Migration (Owner, 2026-11-01, second message): the closing section is `ls-band-close` (the services list's rhythm), no longer `ls-band-row-end` (the rows' band gap that had added up to 125 px).
  assert.ok(html.lastIndexOf('ls-band-contact') < html.lastIndexOf('ls-band-close'));
  assert.equal(html.match(/ls-band-close/g)?.length, 1);
  assert.doesNotMatch(html, /ls-band-row-end/);
  assert.ok(
    at('home-products-title') < at('home-perks-title'),
    'the account section follows the products',
  );
  assert.equal(html.match(/id="home-perks-title"/g)?.length, 1, 'moved, not copied');
  assert.match(html, /Tiện ích tài khoản Lucy Spa/);
  assert.match(html, /href="\/vi\/contact"/);
  assert.equal(
    html.match(/aria-expanded="false"/g)?.length,
    4,
    'four collapsed rows, none open at first',
  );
  assert.doesNotMatch(html, /Khi đăng nhập, bạn có thể/);
});

test('home service groups: the Owner choice and order; none chosen lists every group', () => {
  const chosen = home({
    ...full,
    site: {
      ...site,
      featuredGroups: [
        { code: 'NAIL', description: 'Móng gọn gàng, sơn gel bền màu' },
        { code: 'GONE', description: 'Không còn' },
        { code: 'GOI', description: null },
      ],
    },
  });
  // The Owner's order shows in the hero pictures and in the row of services; the group descriptions belonged to the price list, which the home page no longer draws.
  // Migration (2026-10-22, v2, then 2026-10-26): the old assertions read the hero line ("Nail · Gội đầu"), the discovery tiles and then the chips; the same order is now read from the card's pictures
  // (the first picture is the first group's) and its two pictures (third round: the dots are gone, so the pictures themselves are counted).
  const stack = chosen.slice(chosen.indexOf('<div class="ls-hero-stack">'));
  assert.match(
    stack,
    /^<div class="ls-hero-stack"><img class="ls-hero-img" data-layer="on" style="z-index:7" src="\/boutique\/nails-720\.webp"/,
    'the first picture is the first group of the Owner order',
  );
  assert.ok(chosen.indexOf('services/DINH_DA') < chosen.indexOf('services/GOI_THUONG'));
  assert.doesNotMatch(chosen, /Không còn|Móng gọn gàng|ls-home-top/);
  assert.equal(
    stack.slice(0, stack.indexOf('ls-hero-body')).match(/class="ls-hero-img"/g)?.length,
    2,
  );
  const all = home(full);
  assert.equal(all.match(/class="ls-hero-img"/g)?.length, 2, 'no catalog: only the services card');
  assert.doesNotMatch(all, /Bảng giá dịch vụ/);
});

// Old assertions (home offer ribbon and "why" section drawn on the home page, below the services) pinned the previous home layout. The 01-home PNG pair has
// neither block and no business rule needs them on the home page (Owner directive 2026-10-20, DESIGN.md 18.5): the new assertions say the home does not draw
// them, and the component assertions (badge, headline, dates, the CTA words, one card, nothing without a campaign) now run on the components themselves.
const campaign = {
  slug: 'ngay-hoi-thu',
  name: 'Ngày hội mùa thu',
  badge: 'Ưu đãi',
  headline: 'Giảm 20% mỹ phẩm chăm sóc da',
  message: 'Chỉ trong vài ngày.',
  ctaLabel: 'Mua ngay',
  bannerUrl: null,
  endsAt: '2026-10-31T16:59:59.000Z',
};

test('home: the running-offer ribbon is not drawn on the home page; the component still draws the most recent campaign', () => {
  // The home page: a running campaign changes nothing on it (the campaign lives on the cosmetics page and in the popup).
  assert.doesNotMatch(
    home({ ...full, campaigns: [campaign], onlineOpen: true }),
    /ls-offer|Ngày hội mùa thu|Giảm 20%/,
  );
  // The component (kept for the pages that need it): badge, headline, message, end date, the secondary button, one ribbon.
  const html = renderToStaticMarkup(
    <HomeOffer
      locale="vi"
      campaigns={[campaign, { ...campaign, slug: 'cu', name: 'Cũ' }]}
      onlineOpen
    />,
  );
  assert.match(html, /<span class="ls-offer-badge">Ưu đãi<\/span>/);
  assert.match(html, /<h2 class="ls-offer-title">Giảm 20% mỹ phẩm chăm sóc da<\/h2>/);
  assert.match(html, /Chỉ trong vài ngày\./);
  assert.match(html, /Đến hết ngày 31\/10\/2026/);
  assert.match(
    html,
    /<a class="ls-btn ls-btn-secondary ls-btn-lg" href="\/vi\/products\?campaign=ngay-hoi-thu">Mua ngay<\/a>/,
  );
  // While "Bán online" is off the button never promises a purchase: it says "Xem ưu đãi" and leads to the same page.
  const off = renderToStaticMarkup(
    <HomeOffer locale="vi" campaigns={[campaign]} onlineOpen={false} />,
  );
  assert.doesNotMatch(off, /Mua ngay/);
  assert.match(
    off,
    /<a class="ls-btn ls-btn-secondary ls-btn-lg" href="\/vi\/products\?campaign=ngay-hoi-thu">Xem ưu đãi<\/a>/,
  );
  assert.equal(html.match(/class="ls-offer-card"/g)?.length, 1);
  for (const none of [[], null]) {
    assert.doesNotMatch(
      renderToStaticMarkup(<HomeOffer locale="vi" campaigns={none} onlineOpen />),
      /ls-offer/,
    );
  }
});

test('home: the "why choose us" section is not drawn on the home page; its cards still render in the visitor language', () => {
  const why = {
    title: 'Điều khách yêu mến',
    cards: [
      { icon: 'leaf' as const, heading: 'Dụng cụ sạch', description: 'Mỗi khách một bộ.' },
      { icon: 'heart' as const, heading: 'Tận tâm', description: 'Lắng nghe nhu cầu.' },
    ],
  };
  // Written by the Owner in Shop info (data and Admin untouched), but the PNG home has no such block: nothing of it is on the page.
  assert.doesNotMatch(
    home({ ...full, site: { ...site, why } }),
    /why-title|Điều khách yêu mến|ls-home-why/,
  );
  const cards = renderToStaticMarkup(<WhyCards why={why} />);
  assert.match(cards, /<h3[^>]*>Dụng cụ sạch<\/h3>/);
  assert.equal(cards.match(/class="ls-home-why-card"/g)?.length, 2);
});

const card = (code: string, patch: Partial<PublicProductCard> = {}): PublicProductCard => ({
  code,
  name: `Sản phẩm ${code}`,
  category: { code: 'skin', name: 'Chăm sóc da' },
  brand: null,
  image: null,
  price: { priceVnd: '300000', listPriceVnd: null, discountPercent: null },
  priceMaxVnd: '300000',
  isNew: false,
  featured: false,
  stock: { state: 'IN_STOCK', leadTimeDaysMin: null, leadTimeDaysMax: null },
  ...patch,
});

const catalog: PublicProductsResponse = {
  hero: null,
  commitment: null,
  categories: [
    { code: 'skin', name: 'Chăm sóc da', parentCode: null, image: null },
    { code: 'skin-face', name: 'Mặt', parentCode: 'skin', image: null },
  ],
  brands: [],
  items: [
    card('a', { featured: true, isNew: true }),
    card('b'),
    card('c', {
      featured: true,
      price: { priceVnd: '240000', listPriceVnd: '300000', discountPercent: 20 },
    }),
  ],
  page: 1,
  pageSize: 20,
  total: 3,
};

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4, D3): the old assertion pinned that the home page does not draw the featured-products row (Owner decision C, 2026-10-20). The requirement that replaced it:
// the v2 home draws a row of three product cards, the Owner's featured ones first, headed "Sản phẩm nổi bật" ONLY when the Owner has marked at least one (the flag is the evidence); the scrolling row
// component (`HomeProductRow` of home-product-row.tsx) is still not used on the home page.
test('home (v2): a row of three product cards, the featured ones first; the heading says "nổi bật" only with an Owner flag', () => {
  const html = home({ ...full, products: catalog });
  assert.equal(homeFeaturedProducts(catalog).length, 2);
  assert.match(html, /<h2 class="ls-row-title" id="home-products-title">Sản phẩm nổi bật<\/h2>/);
  assert.equal(html.match(/class="ls-pcard"/g)?.length, 3);
  assert.ok(html.indexOf('href="/vi/products/a"') < html.indexOf('href="/vi/products/b"'));
  assert.ok(
    html.indexOf('href="/vi/products/c"') < html.indexOf('href="/vi/products/b"'),
    'featured first',
  );
  assert.doesNotMatch(html, /ls-pcard-lazy|ls-skel-name|ls-snap-track/);
});

test('home product row cards: only the Owner-marked products, labelled Mới and the sale percent once, never "Bán chạy"', () => {
  const cards = homeFeaturedProducts(catalog);
  assert.equal(cards.length, 2);
  const html = renderToStaticMarkup(
    <HomeProductRow locale="vi" cards={cards} label="Sản phẩm nổi bật" />,
  );
  assert.equal(html.match(/class="ls-pcard"/g)?.length, 2);
  assert.match(html, /href="\/vi\/products\/a"/);
  assert.doesNotMatch(html, /href="\/vi\/products\/b"/);
  // The labels come from real data: Mới (outline) from `isNew`, the percent (ink) from the promotion; the percent is drawn once.
  assert.match(html, /ls-badge-outline[^>]*>Mới</);
  assert.equal(html.match(/-20%|-20 %/g)?.length, 1);
  assert.match(html, /ls-badge-ink/);
  assert.doesNotMatch(html, /Bán chạy/);
  // The row is a labelled, focusable scroller with two arrow buttons (shown from 1024 px by the stylesheet).
  assert.match(html, /<ul class="ls-snap-track" aria-label="Sản phẩm nổi bật" tabindex="0">/);
  assert.match(html, /aria-label="Sản phẩm trước"/);
  assert.match(html, /aria-label="Sản phẩm tiếp theo"/);
});

// Migration (2026-10-22, v2): the old assertion said no row at all unless a product is marked. The requirement that replaced it: the row exists whenever the catalog has products, with the neutral heading
// "Một số mỹ phẩm" when none is marked; it is not drawn when the catalog is empty or could not be read.
test('home product row: a neutral heading when nothing is marked; no band when the catalog is empty or could not be read', () => {
  const none = { ...catalog, items: catalog.items.map((item) => ({ ...item, featured: false })) };
  const unmarked = home({ ...full, products: none });
  assert.match(unmarked, /<h2 class="ls-row-title" id="home-products-title">Một số mỹ phẩm<\/h2>/);
  assert.doesNotMatch(unmarked, /Sản phẩm nổi bật/);
  for (const products of [{ ...catalog, items: [] }, null]) {
    assert.doesNotMatch(home({ ...full, products }), /home-products-title/);
  }
  assert.doesNotMatch(home(full), /home-products-title/);
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4, D3): the old assertions pinned the discovery pair (a round tile for each group and a square tile for each top-level category, linking to the group or
// the category). The requirement that replaced them: the groups and top-level categories are the HERO CHIPS (a sub-category is reached through its parent, so only the parent has a chip; no counts),
// and with no groups and no products the cards have no chips at all.
// Migration (Owner, 2026-10-26, the 01-home PNG): the chips are retired. Each service group that has a picture and each top-level category is still one PICTURE of its card (a dot each, previous and next
// to move), a sub-category has none (it is reached through its parent), no counts; a card with one picture has no controls and with no groups and no products the cards have no carousel at all.
// Third round (Owner, 2026-10-26): the dots are gone; the two arrows of a carousel are what is counted.
test('home pictures (v2): a picture for each service group that has one and each top-level category, previous and next on a card with several, no chips, no dots, no counts, no sub-category', () => {
  const twoCategories: PublicProductsResponse = {
    ...catalog,
    categories: [
      ...catalog.categories,
      { code: 'serum', name: 'Serum', parentCode: null, image: null },
    ],
  };
  const html = home({ ...full, products: twoCategories });
  assert.match(html, /aria-label="Ảnh dịch vụ tại Lucy Spa"/);
  assert.match(html, /aria-label="Ảnh mỹ phẩm"/);
  assert.doesNotMatch(html, /Một chút thư giãn|Chăm sóc tại nhà|ls-discover|ls-hero-chip/);
  assert.equal(
    html.match(/class="ls-hero-nav"/g)?.length,
    4,
    'two pictures in each card: two arrows each',
  );
  assert.doesNotMatch(html, /ls-hero-dot|ls-hero-pause/);
  // A sub-category is reached through its parent: only the parent has a picture.
  assert.doesNotMatch(html, /alt="Mặt"/);
  assert.doesNotMatch(html, /\d+ (?:dịch vụ|sản phẩm)/);
  // Without products the services pictures alone fill the services card; with neither there is no carousel.
  const servicesOnly = home(full);
  assert.equal(servicesOnly.match(/class="ls-hero-nav"/g)?.length, 2);
  assert.doesNotMatch(servicesOnly, /aria-label="Ảnh mỹ phẩm"/);
  assert.doesNotMatch(
    home({ ...full, services: null, products: null }),
    /ls-hero-nav|aria-roledescription/,
  );
});

test('home: no reviews band (Owner decision Q5) and no band carries a color of its own', () => {
  const html = home({ ...full, products: catalog });
  assert.doesNotMatch(html, /Đánh giá|reviews/i);
  assert.ok([...html.matchAll(/<section class="ls-band ls-band-page/g)].length >= 3);
  // One surface rule (Owner, 2026-10-18): the bands are all on the page grey, none alternates.
  assert.doesNotMatch(html, /ls-band--(base|alt)/);
});
