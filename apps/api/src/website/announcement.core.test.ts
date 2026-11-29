import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WebsiteAnnouncementInput } from '@lucy-spa/contracts';
import { AuthError } from '../auth/auth.error.js';
import { parseAnnouncementFields, parseInterval } from './announcement.core.js';

const input = (patch: Partial<WebsiteAnnouncementInput> = {}): WebsiteAnnouncementInput => ({
  textVi: 'Mở cửa mỗi ngày',
  textEn: null,
  linkUrl: null,
  linkLabelVi: null,
  linkLabelEn: null,
  isEnabled: true,
  ...patch,
});

const refused = (patch: Partial<WebsiteAnnouncementInput>, field: string) =>
  assert.throws(
    () => parseAnnouncementFields(input(patch)),
    (error: unknown) =>
      error instanceof AuthError && error.code === 'VALIDATION_FAILED' && error.field === field,
  );

test('announcement fields: plain text is normalized, one language is enough, an unlinked message has no label', () => {
  const fields = parseAnnouncementFields(
    input({ textVi: '  Mở   cửa  ', textEn: '   ', isEnabled: false }),
  );
  assert.equal(fields.textVi, 'Mở cửa');
  assert.equal(fields.textEn, null);
  assert.equal(fields.linkUrl, null);
  assert.equal(fields.isEnabled, false);
  // English only is a valid message too.
  assert.equal(
    parseAnnouncementFields(input({ textVi: null, textEn: 'Open daily' })).textEn,
    'Open daily',
  );
});

test('announcement text: some words in at least one language, 80 characters, one line of PLAIN text (no markup, no control characters)', () => {
  refused({ textVi: null, textEn: null }, 'text');
  refused({ textVi: '   ', textEn: '' }, 'text');
  refused({ textVi: 'x'.repeat(81) }, 'textVi');
  assert.equal(parseAnnouncementFields(input({ textVi: 'x'.repeat(80) })).textVi?.length, 80);
  refused({ textVi: '<b>Giảm giá</b>' }, 'textVi');
  refused({ textEn: 'a < b' }, 'textEn');
  refused({ textVi: 'Hello\u0007' }, 'textVi');
  // A line break is collapsed to a space: the bar shows one line.
  assert.equal(parseAnnouncementFields(input({ textVi: 'Một\nHai' })).textVi, 'Một Hai');
});

test('announcement link: an internal path or an https URL with a label; never javascript:, data:, http: or a protocol-relative address; a link needs a label and a label a link', () => {
  const ok = parseAnnouncementFields(
    input({ linkUrl: ' /{locale}/products ', linkLabelVi: 'Xem sản phẩm' }),
  );
  assert.equal(ok.linkUrl, '/{locale}/products');
  for (const bad of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>1</script>',
    'http://example.com',
    '//example.com/x',
    'https://user:pass@example.com/',
    'https://exa mple.com',
    '/vi/<script>',
    'vbscript:x',
    '/other/path',
    `https://example.com/${'a'.repeat(500)}`,
  ]) {
    refused({ linkUrl: bad, linkLabelVi: 'Xem ngay' }, 'linkUrl');
  }
  assert.equal(
    parseAnnouncementFields(
      input({ linkUrl: 'https://lucyspa.vn/khuyen-mai', linkLabelEn: 'Look' }),
    ).linkUrl,
    'https://lucyspa.vn/khuyen-mai',
  );
  // A link without a label, a label without a link.
  refused({ linkUrl: '/vi/products' }, 'linkLabel');
  refused({ linkUrl: null, linkLabelVi: 'Xem ngay' }, 'linkUrl');
  refused({ linkUrl: '   ', linkLabelEn: 'Look' }, 'linkUrl');
  refused({ linkUrl: '/vi/products', linkLabelVi: '<i>Xem</i>' }, 'linkLabelVi');
  refused({ linkUrl: '/vi/products', linkLabelVi: 'x'.repeat(41) }, 'linkLabelVi');
  // A blank link and no label is simply no link.
  assert.equal(parseAnnouncementFields(input({ linkUrl: '   ' })).linkUrl, null);
});

test('announcement fields: the enabled flag is a real boolean', () => {
  refused({ isEnabled: 'true' as never }, 'isEnabled');
  refused({ isEnabled: undefined as never }, 'isEnabled');
});

test('the seconds between two messages: a whole number from 3 to 30', () => {
  assert.equal(parseInterval(3), 3);
  assert.equal(parseInterval(6), 6);
  assert.equal(parseInterval(30), 30);
  for (const bad of [
    2,
    31,
    0,
    -1,
    5.5,
    '6',
    null,
    undefined,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ]) {
    assert.throws(
      () => parseInterval(bad),
      (error: unknown) =>
        error instanceof AuthError &&
        error.code === 'VALIDATION_FAILED' &&
        error.field === 'intervalSeconds',
    );
  }
});
