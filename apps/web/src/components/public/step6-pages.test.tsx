import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PublicPageResponse } from '@lucy-spa/contracts';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import {
  PathnameContext,
  PathParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import PublicNotFound from '../../app/[locale]/(site)/(public)/not-found';
import SiteError from '../../app/[locale]/(site)/error';
import { InfoPageView } from './info-view';

function paint(node: ReactElement, path: string, locale = 'vi'): string {
  return render(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PathParamsContext.Provider value={{ locale }}>
        <PathnameContext.Provider value={path}>{node}</PathnameContext.Provider>
      </PathParamsContext.Provider>
    </AppRouterContext.Provider>,
  );
}

const page = (body: string): PublicPageResponse => ({
  slug: 'chinh-sach-bao-mat',
  role: 'POLICY',
  seoTitle: null,
  title: 'Chính sách bảo mật',
  body,
  language: 'vi',
  seoDescription: null,
  updatedAt: '2026-10-15T00:30:34.406Z',
});

// New (Owner Step 6, 2026-10-23, 34 to 41 PNG pairs): the path above the title, the text on one card, the table of contents beside it; the words are the Owner's.
test('info page: the path above the one h1, the text card, the table of contents; the Owner text is drawn as written', () => {
  const html = paint(
    <InfoPageView
      locale="vi"
      page={page(
        'Mở đầu của chính sách.\n\n## Thông tin thu thập\n\nHọ tên.\n\n## Quyền của khách\n\nXem và sửa.',
      )}
    />,
    '/vi/chinh-sach-bao-mat',
  );
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(
    html,
    /<nav class="ls-trail" aria-label="Đường dẫn"><ol><li><a href="\/vi">Trang chủ<\/a>.*?<li aria-current="page"><span>Chính sách bảo mật<\/span>/,
  );
  assert.ok(html.indexOf('ls-trail') < html.indexOf('<h1'), 'the path comes before the title');
  assert.match(html, /<article class="ls-info-article">/);
  assert.match(html, /<nav aria-label="Trong trang này" class="ls-info-toc">/);
  assert.ok(html.includes('Mở đầu của chính sách.') && html.includes('Xem và sửa.'));
  // The marker of the section being read adds an attribute in the browser only; the server markup has none.
  assert.doesNotMatch(html, /aria-current="location"/);
  // A short page has no table of contents and no marker script.
  const short = paint(
    <InfoPageView locale="vi" page={page('## Một\n\nChỉ một mục.')} />,
    '/vi/chinh-sach-bao-mat',
  );
  assert.doesNotMatch(short, /ls-info-toc/);
});

// Migrated (Owner, 2026-10-24, third order): the 404 used to carry the label "Ảnh minh họa" / "Illustration" over its picture (`<span class="ls-illus-tag">`). Requirement that replaced it: no
// label over any picture of the customer site. New: the picture is still drawn (decoration, hidden from assistive technology) and no label, tag or empty pill is left in its place.
test('404 (43 PNG pair): the code, the one h1, the two ways on with arrows, an unlabelled illustration; a gone product leads to its own list; the ticket stays plain', () => {
  const html = paint(<PublicNotFound />, '/vi/khong-co-trang');
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(html, /<p class="ls-stage-code">404<\/p>/);
  assert.match(html, /<h1 class="ls-stage-title">Không tìm thấy trang này<\/h1>/);
  assert.match(html, /href="\/vi">Về trang chủ/);
  assert.match(html, /href="\/vi\/services">Xem dịch vụ/);
  assert.doesNotMatch(html, /ls-illus-tag|Ảnh minh họa/, 'no label over the stand-in picture');
  assert.match(html, /<div class="ls-stage-media" aria-hidden="true"><img /);
  const english = paint(<PublicNotFound />, '/en/nope', 'en');
  assert.match(english, /View services/);
  assert.doesNotMatch(english, /ls-illus-tag|>Illustration</, 'no English label either');
  const product = paint(<PublicNotFound />, '/vi/products/khong-co');
  assert.match(product, /href="\/vi\/products"/);
  assert.match(product, /<p class="ls-stage-code">404<\/p>/);
  const ticket = paint(<PublicNotFound />, '/vi/ticket/abc');
  assert.doesNotMatch(
    ticket,
    /ls-stage|ls-illus-tag/,
    'a revoked ticket link reveals nothing and draws no picture',
  );
});

test('error page (44 PNG pair): announced, one real retry, the way home, the phone list of what to try', () => {
  const html = paint(<SiteError error={new Error('boom')} retry={() => undefined} />, '/vi');
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.doesNotMatch(html, /boom/, 'the technical message is never shown');
  assert.match(html, /<p class="ls-stage-lead" role="alert">/);
  assert.match(html, /<button[^>]*class="ls-btn ls-btn-primary ls-btn-lg"[^>]*>.*?Tải lại/);
  assert.match(html, /href="\/vi"[^>]*>.*?Về trang chủ/);
  assert.match(html, /<h2 class="ls-stage-try-title" id="stage-try-title">Bạn có thể thử<\/h2>/);
  assert.equal(html.match(/<li>/g)?.length, 3);
  assert.doesNotMatch(html, /ls-illus-tag|<img/, 'the error page draws an icon, not a picture');
});
