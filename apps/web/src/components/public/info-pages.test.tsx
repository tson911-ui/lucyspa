import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PublicPageResponse, PublicSiteResponse } from '@lucy-spa/contracts';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { ContactView, mapEmbedUrl } from './contact-view';
import { InfoPageView } from './info-view';
import { PublicFooter } from './site-chrome';

function renderToStaticMarkup(node: ReactElement, path = '/vi/chinh-sach-doi-tra'): string {
  return render(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PathnameContext.Provider value={path}>{node}</PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );
}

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
  messengerUrl: 'https://m.me/lucyspa',
  zaloUrl: 'https://zalo.me/0934936101',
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

const BODY = [
  'Phần mở đầu của chính sách.',
  '',
  '## Điều kiện đổi trả',
  '',
  'Giữ **hóa đơn** và sản phẩm *chưa mở*. Xem [dịch vụ](/{locale}/services), [Zalo](https://zalo.me/0934936101) hoặc [gọi](tel:+84934936101).',
  '',
  '### Ngoại lệ',
  '',
  '- Quà tặng',
  '- Hàng giảm giá',
  '',
  '## Hoàn tiền',
  '',
  '1. Mang hóa đơn',
  '2. Chờ 3 ngày',
  '',
  'Giá < 100.000 đ & "đặc biệt" vẫn là chữ.',
].join('\n');

const page = (patch: Partial<PublicPageResponse> = {}): PublicPageResponse => ({
  slug: 'chinh-sach-doi-tra',
  role: 'POLICY',
  title: 'Chính sách đổi trả',
  body: BODY,
  language: 'vi',
  seoTitle: null,
  seoDescription: null,
  updatedAt: '2026-10-14T03:00:00.000Z',
  ...patch,
});

test('an information page: one h1, the text before the first heading, h2 sections, h3, lists, and a table of contents', () => {
  const html = renderToStaticMarkup(<InfoPageView locale="vi" page={page()} />);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(html, /<h1[^>]*>Chính sách đổi trả<\/h1>/);
  // The two ## headings and the phone's "Trong trang này" disclosure (hidden from 1024 px, where the side table of contents shows).
  assert.equal(
    html.match(/<h2\b/g)?.length,
    3,
    'the two ## headings and the phone table of contents',
  );
  assert.match(html, /<div class="ls-info-toc-phone">/);
  // B17: the title band holds the h1 and one sentence (here the day the text last changed).
  assert.match(
    html,
    /<h1 class="ls-h1-display">Chính sách đổi trả<\/h1><p class="ls-lead">Cập nhật ngày 14\/10\/2026\.<\/p>/,
  );
  assert.match(html, /<section id="dieu-kien-doi-tra"/);
  assert.match(html, /<section id="hoan-tien"/);
  assert.match(html, /<h3 id="ngoai-le">Ngoại lệ<\/h3>/);
  assert.match(html, /<ul><li>Quà tặng<\/li><li>Hàng giảm giá<\/li><\/ul>/);
  assert.match(html, /<ol><li>Mang hóa đơn<\/li><li>Chờ 3 ngày<\/li><\/ol>/);
  assert.ok(html.indexOf('Phần mở đầu') < html.indexOf('Điều kiện đổi trả'));
  assert.match(html, /<strong>hóa đơn<\/strong>/);
  assert.match(html, /<em>chưa mở<\/em>/);
  // Two sections: the table of contents, in the visitor's language, linking to each.
  assert.match(html, /<nav aria-label="Trong trang này" class="ls-info-toc">/);
  assert.match(html, /href="#dieu-kien-doi-tra"/);
  assert.match(html, /href="#hoan-tien"/);
  assert.doesNotMatch(html, /lang="/, 'the page is in its own language');
});

test('a table in the text: a real table with column headings, the first cell a row heading, each value naming its column for a phone', () => {
  const html = renderToStaticMarkup(
    <InfoPageView
      locale="vi"
      page={page({
        body: [
          'Mở đầu.',
          '',
          '| Hạng | Điểm | Ưu đãi |',
          '| --- | --- | --- |',
          '| Silver | Từ 500 | Giảm **3%** |',
          '| Gold | Từ 1.000 | Giảm 4% |',
        ].join('\n'),
      })}
    />,
  );
  assert.match(html, /<div class="ls-info-table-wrap"><table class="ls-info-table">/);
  assert.match(
    html,
    /<thead><tr><th scope="col">Hạng<\/th><th scope="col">Điểm<\/th><th scope="col">Ưu đãi<\/th><\/tr><\/thead>/,
  );
  assert.match(
    html,
    /<tr><th scope="row">Silver<\/th><td data-label="Điểm">Từ 500<\/td><td data-label="Ưu đãi">Giảm <strong>3%<\/strong><\/td><\/tr>/,
  );
  assert.equal(html.match(/<tbody>/g)?.length, 1);
});

test('links: the language in /{locale}, a new tab said in words for another site, tel stays plain; markup is never HTML', () => {
  const vi = renderToStaticMarkup(<InfoPageView locale="vi" page={page()} />);
  assert.match(vi, /<a href="\/vi\/services">dịch vụ<\/a>/);
  assert.match(
    vi,
    /<a href="https:\/\/zalo\.me\/0934936101" target="_blank" rel="noopener noreferrer">Zalo<span class="ls-visually-hidden"> \(mở trong tab mới\)<\/span><\/a>/,
  );
  assert.match(vi, /<a href="tel:\+84934936101">gọi<\/a>/);
  const en = renderToStaticMarkup(
    <InfoPageView locale="en" page={page({ language: 'en' })} />,
    '/en/x',
  );
  assert.match(en, /<a href="\/en\/services">/);
  assert.match(en, /opens in a new tab/);
  // "<", "&" and quotes in the words are text, escaped by the renderer: nothing can become a tag.
  assert.match(vi, /Giá &lt; 100\.000 đ &amp; &quot;đặc biệt&quot; vẫn là chữ\./);
  assert.doesNotMatch(vi, /dangerouslySetInnerHTML|<script|javascript:/);
});

test('a page whose text broke the rules is never drawn half: a notice instead', () => {
  const html = renderToStaticMarkup(
    <InfoPageView locale="vi" page={page({ body: 'Có <script>alert(1)</script>' })} />,
  );
  assert.doesNotMatch(html, /<script|alert/);
  assert.match(html, /role="/);
});

test('Vietnamese text shown to an English visitor says so (lang) and a short page has no table of contents', () => {
  const html = renderToStaticMarkup(
    <InfoPageView locale="en" page={page({ language: 'vi', body: '## Một\n\nChỉ một mục.' })} />,
    '/en/x',
  );
  assert.match(html, /<article class="ls-info-article" lang="vi">/);
  assert.doesNotMatch(html, /ls-info-toc/);
});

// Migration (Owner, 2026-11-01): the contact page keeps the address, the hours and the phone on the left and the map on the right and draws NO "Gọi ngay", "Nhắn Zalo", "Nhắn Messenger" or "Chỉ đường" button, no
// "Bản đồ chưa hiện?" line and no `tel:` link of its own (the number stays selectable text). The old assertions below that wanted those (the directions link and its new-tab word, the note under the map, one `tel:`
// link, one filled button, the three pill labels, the shop's own map link as the fallback, the leaving-out of a pill without a link) are replaced by assertions that none of them is drawn.
test('the contact page: the embed of the address with a title, lazy loading and no key; no call, chat or directions button', () => {
  const html = renderToStaticMarkup(<ContactView locale="vi" site={site} />, '/vi/contact');
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  const frame = /<iframe[^>]*>/.exec(html)?.[0] ?? '';
  assert.match(frame, /title="Bản đồ đường đến Lucy Spa"/);
  assert.match(frame, /loading="lazy"/);
  assert.match(
    frame,
    /referrerPolicy="no-referrer-when-downgrade"|referrerpolicy="no-referrer-when-downgrade"/,
  );
  assert.match(
    frame,
    /src="https:\/\/www\.google\.com\/maps\?q=04%20Nguy%E1%BB%85n%20Quang%20B%C3%ADch%2C%20%C4%90%C3%A0%20N%E1%BA%B5ng&amp;hl=vi&amp;output=embed"/,
  );
  assert.doesNotMatch(frame, /key=/);
  assert.equal(mapEmbedUrl('A&B', 'en'), 'https://www.google.com/maps?q=A%26B&hl=en&output=embed');
  // The address, the hotline and the hours; the page draws no directions link of its own.
  assert.match(html, /04 Nguyễn Quang Bích, Đà Nẵng/);
  assert.doesNotMatch(html, /google\.com\/maps\/search|Chỉ đường|ls-contact-open/);
  // Old: the phone sat in a bare `<span translate="no">` under a spoken-only label (B1); the address and hours had no visible label. Requirement (33 PNG pair, v2 Step 6): each
  // fact is a round icon, a small visible label (Địa chỉ, Giờ mở cửa, Điện thoại) and its value; the number stays selectable text. New assertions:
  assert.match(
    html,
    /<span class="ls-contact-key">Điện thoại<\/span><span class="ls-contact-value" translate="no">0934 936 101<\/span>/,
  );
  assert.match(
    html,
    /<span class="ls-contact-key">Địa chỉ<\/span><span class="ls-contact-value">04 Nguyễn Quang Bích, Đà Nẵng<\/span>/,
  );
  assert.match(html, /<span class="ls-contact-key">Giờ mở cửa<\/span>/);
  // The path above the title; no line under the map, and the map's status line is empty until the frame is late.
  assert.match(
    html,
    /<nav class="ls-trail" aria-label="Đường dẫn"><ol><li><a href="\/vi">Trang chủ<\/a>/,
  );
  assert.doesNotMatch(html, /ls-contact-map-note|Bản đồ chưa hiện/);
  assert.match(html, /<p class="ls-contact-map-status" role="status"><\/p>/);
  // No email line and no message form: the shop profile has no email and the API has no contact form.
  assert.doesNotMatch(html, /mailto:|<form|<textarea/);
  // No call, chat or directions button: not one link or button of the page's own beside the path (the shared header and footer are not rendered by this view).
  assert.doesNotMatch(
    html,
    /href="tel:|ls-btn-primary|ls-btn-secondary|ls-contact-actions|ls-info-actions/,
  );
  assert.doesNotMatch(html, /Gọi ngay|Nhắn Zalo|Nhắn Messenger|Liên hệ nhanh/);
  // Values without small labels above them (B1): the labels are spoken only.
  assert.doesNotMatch(html, /ls-place-label|<dt/);
  assert.ok(
    html.indexOf('ls-contact-text') < html.indexOf('<iframe'),
    'the words lead, the map follows',
  );
  assert.match(html, /09:00/);
  assert.match(html, /0934 936 101/);
});

test('the contact page in English draws none of the old buttons either, and says so when the profile could not be read', () => {
  const bare = renderToStaticMarkup(<ContactView locale="en" site={site} />, '/en/contact');
  assert.doesNotMatch(
    bare,
    /Call now|Message on Zalo|Message on Messenger|Directions|Map not showing/,
  );
  assert.match(bare, /Phone/);
  assert.match(bare, /<p class="ls-contact-map-status" role="status"><\/p>/);
  const none = renderToStaticMarkup(<ContactView locale="vi" site={null} />, '/vi/contact');
  assert.doesNotMatch(none, /<iframe/);
  assert.match(none, /Chưa đọc được thông tin liên hệ/);
});

// Old assertions (session 7b): a "Chính sách" column listed every published page, three columns were Liên hệ / Liên kết / Chính sách (data-column="policies").
// They pinned the previous footer structure, which the 01-home PNG pair replaces with Dịch vụ / Mỹ phẩm / Thông tin (DESIGN.md 18.4, Owner directive 2026-10-20).
// The business rule they protected stays: every published policy page is one link away and the legal line names terms and privacy under fixed labels.
const footerServices = {
  groups: [
    { code: 'GOI', name: 'Gội đầu', image: null, services: [] },
    { code: 'NAIL', name: 'Nail', image: null, services: [] },
  ],
};
const footerProducts = {
  hero: null,
  commitment: null,
  categories: [
    { code: 'kem', name: 'Kem dưỡng', parentCode: null, image: null },
    { code: 'kem-mat', name: 'Kem mặt', parentCode: 'kem', image: null },
  ],
  brands: [],
  items: [],
  page: 1,
  pageSize: 20,
  total: 1,
};

// Migration (Owner, 2026-10-31, ninth pasted message): the "Chính sách" drop-down and the legal row of the base line are gone. "Thông tin" is Liên hệ, then the terms page and the privacy page under the
// fixed labels (the policy page's own tabs reach every other policy); the base line is the copyright alone.
test('footer (DESIGN.md 18.4): Dịch vụ / Mỹ phẩm / Thông tin = Liên hệ, Điều khoản sử dụng, Chính sách bảo mật; at most four links under each group; the base line is the copyright alone', () => {
  const pages = [
    { slug: 'bao-hanh', title: 'Bảo hành', role: 'POLICY' as const, language: 'vi' as const },
    {
      slug: 'chinh-sach-bao-mat',
      title: 'Chính sách bảo mật thông tin cá nhân',
      role: 'PRIVACY' as const,
      language: 'vi' as const,
    },
    {
      slug: 'dieu-khoan-su-dung',
      title: 'Điều khoản sử dụng',
      role: 'TERMS' as const,
      language: 'vi' as const,
    },
    { slug: 'doi-tra', title: 'Đổi trả', role: 'POLICY' as const, language: 'vi' as const },
  ];
  const html = renderToStaticMarkup(
    <PublicFooter
      locale="vi"
      site={{ ...site, pages }}
      services={footerServices}
      products={footerProducts}
      year={2026}
    />,
    '/vi',
  );
  assert.match(html, /data-columns="3"/);
  for (const title of ['Dịch vụ', 'Mỹ phẩm', 'Thông tin']) {
    assert.match(html, new RegExp(`<h2 class="ls-site-footer-title">${title}</h2>`));
  }
  // The real groups and top-level categories (a sub-category is reached through its parent).
  const column = (key: string) =>
    html.slice(
      html.indexOf(`data-column="${key}"`),
      html.indexOf('</ul>', html.indexOf(`data-column="${key}"`)),
    );
  assert.match(column('services'), /href="\/vi\/services\?group=GOI">Gội đầu.*group=NAIL">Nail/);
  assert.match(column('products'), /href="\/vi\/products\?category=kem">Kem dưỡng/);
  assert.doesNotMatch(html, /category=kem-mat/);
  // "Thông tin": Liên hệ, then the terms, then the privacy link under the fixed labels (not the page titles); no button, no drop-down, no other policy as a link.
  assert.match(
    column('info'),
    /href="\/vi\/contact">Liên hệ<\/a><\/li><li><a[^>]*href="\/vi\/dieu-khoan-su-dung"[^>]*>Điều khoản sử dụng<\/a><\/li><li><a[^>]*href="\/vi\/chinh-sach-bao-mat"[^>]*>Chính sách bảo mật<\/a>/,
  );
  assert.doesNotMatch(html, /ls-footer-policy|<button|aria-haspopup|ls-site-footer-legal/);
  assert.doesNotMatch(column('info'), /bao-hanh|doi-tra/);
  // The last row is the copyright alone (no link in it), and the words "LUCY SPA" stand without the L drawing.
  const base = html.slice(html.indexOf('ls-site-footer-base'));
  assert.match(base, /<span>© 2026 Lucy Spa\. Tất cả quyền được bảo lưu\.<\/span><\/div>/);
  assert.doesNotMatch(base, /<a /);
  assert.match(
    html,
    /<span class="ls-logo-text" aria-hidden="true" translate="no">LUCY SPA<\/span>/,
  );
  assert.doesNotMatch(html, /ls-logo-mark|<use /);
  // The language switch is not in the footer at any width (Owner, 2026-11-01): no wrapper, no separator, no link to the other language; it stays in the header and the phone's panel.
  assert.doesNotMatch(
    html,
    /ls-footer-lang|ls-site-lang|hrefLang|hreflang|aria-label="English|\bEN\b/,
  );
  assert.doesNotMatch(
    renderToStaticMarkup(<PublicFooter locale="en" site={{ ...site, pages }} year={2026} />, '/en'),
    /ls-footer-lang|ls-site-lang|hrefLang|hreflang|Tiếng Việt/,
  );
  // None published: the column is just Liên hệ and no legal link. Without catalogs, only "Thông tin" (and no cosmetics column while none is sold).
  const empty = renderToStaticMarkup(<PublicFooter locale="vi" site={site} year={2026} />, '/vi');
  assert.doesNotMatch(
    empty,
    /dieu-khoan|chinh-sach-bao-mat|data-column="services"|data-column="products"/,
  );
  assert.match(empty, /data-columns="1"/);
  assert.match(empty, /href="\/vi\/contact">Liên hệ/);
  const noCosmetics = renderToStaticMarkup(
    <PublicFooter
      locale="vi"
      site={site}
      services={footerServices}
      products={footerProducts}
      hasProducts={false}
      year={2026}
    />,
    '/vi',
  );
  assert.doesNotMatch(noCosmetics, /data-column="products"|Mỹ phẩm/);
  // Only the terms page: its link in English; only a policy page (no terms, no privacy): no legal link at all, the column is Liên hệ alone.
  const legalOnly = renderToStaticMarkup(
    <PublicFooter locale="en" site={{ ...site, pages: [pages[2]!] }} year={2026} />,
    '/en',
  );
  assert.match(legalOnly, />Terms of use<\/a>/);
  assert.doesNotMatch(legalOnly, /Privacy policy/);
  assert.match(legalOnly, /© 2026 Lucy Spa\. All rights reserved\./);
  const policyOnly = renderToStaticMarkup(
    <PublicFooter locale="en" site={{ ...site, pages: [pages[0]!] }} year={2026} />,
    '/en',
  );
  assert.match(policyOnly, /<h2 class="ls-site-footer-title">Information<\/h2>/);
  assert.doesNotMatch(policyOnly, /Policies|Terms of use|Privacy policy|<button/);
});
