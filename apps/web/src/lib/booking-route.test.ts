import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { getCustomerDictionary } from '../i18n/customer';
import { bookingHref, SITE_NAV } from './site-nav';

// New (Owner, 2026-11-02): booking is a stand-alone page outside the account layout at `/{locale}/booking`; the old member-area address answers with a redirect before any page is drawn.
const APP = join(import.meta.dirname, '..', 'app', '[locale]', '(site)');
const CONFIG = readFileSync(join(import.meta.dirname, '..', '..', 'next.config.ts'), 'utf8');

test('the booking page is a route of its own, outside the account layout, and the member area has no booking page', () => {
  assert.ok(existsSync(join(APP, 'booking', 'page.tsx')));
  assert.ok(existsSync(join(APP, 'booking', 'layout.tsx')));
  assert.ok(
    !existsSync(join(APP, 'account', '(app)', 'book')),
    'no member-area booking page remains',
  );
  const layout = readFileSync(join(APP, 'booking', 'layout.tsx'), 'utf8');
  assert.match(layout, /BookingFrame/);
  assert.doesNotMatch(layout, /CustomerShell|AccountSidebar|AccountScreen/);
  assert.match(layout, /index: false/, 'a member page is never indexed');
});

test('the booking page names itself in the tab ("Đặt lịch – Lucy Spa", "Book an appointment – Lucy Spa"), never the member area it left', () => {
  const layout = readFileSync(join(APP, 'booking', 'layout.tsx'), 'utf8');
  assert.match(layout, /meta\.bookingTitle/);
  assert.doesNotMatch(layout, /meta\.title\b/, 'not the account area title');
  assert.equal(getCustomerDictionary('vi').meta.bookingTitle, 'Đặt lịch – Lucy Spa');
  assert.equal(getCustomerDictionary('en').meta.bookingTitle, 'Book an appointment – Lucy Spa');
  for (const locale of ['vi', 'en'] as const) {
    const dictionary = getCustomerDictionary(locale);
    assert.notEqual(dictionary.meta.bookingTitle, dictionary.meta.title);
    assert.match(dictionary.meta.bookingTitle, /^\S.* – Lucy Spa$/);
  }
});

test('the old address is a redirect to the new one for both languages, set in the server configuration (so no account shell or checking frame is drawn first), not permanent', () => {
  assert.match(
    CONFIG,
    /source: '\/:locale\(vi\|en\)\/account\/book', destination: '\/:locale\/booking', permanent: false/,
  );
});

test('the one navigation list and the booking entry agree on the new address', () => {
  const entry = SITE_NAV.find((item) => item.key === 'book');
  assert.equal(entry?.path, '/booking');
  assert.equal(bookingHref('vi'), '/vi/booking');
  assert.equal(bookingHref('en', false, '?service=X'), '/en/booking?service=X');
});
