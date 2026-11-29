import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSiteText } from '../i18n/site';
import { loginHref } from './customer/auth';
import {
  SITE_NAV,
  bookingHref,
  bookingViaSignIn,
  currentNavKey,
  footerDiscoverItems,
  headerNavItems,
  menuItems,
  otherLocalePath,
} from './site-nav';

const vi = getSiteText('vi').nav;

// Migration (Owner, 2026-11-02): the booking entry's page is the stand-alone `/{locale}/booking` (it was `/{locale}/account/book`, inside the member area); the old address is a redirect (next.config.ts) and is no
// longer a path of the site's own menu, so it is no menu entry's page.
test('the current menu entry is the longest matching path', () => {
  assert.equal(currentNavKey('/vi', 'vi'), 'home');
  assert.equal(currentNavKey('/vi/', 'vi'), 'home');
  assert.equal(currentNavKey('/vi/booking', 'vi'), 'book');
  assert.equal(currentNavKey('/vi/booking/', 'vi'), 'book');
  assert.equal(currentNavKey('/vi/account/bookings/abc', 'vi'), 'bookings');
  assert.equal(currentNavKey('/vi/account/invoices', 'vi'), 'invoices');
  assert.equal(currentNavKey('/vi/account/notifications', 'vi'), 'account');
  assert.equal(currentNavKey('/vi/account/login', 'vi'), 'account');
  assert.equal(currentNavKey('/en/booking', 'vi'), null);
  assert.equal(
    currentNavKey('/vi/account/book', 'vi'),
    'account',
    'the old address is the account area to this list; the server redirects it before any page is drawn',
  );
  assert.equal(currentNavKey('/vi/unknown', 'vi'), null);
});

// Owner, 2026-10-30 (header order 9): a detail page marks the entry of its place ("Dịch vụ" for a service page, "Mỹ phẩm" for a product page), in either language, with a trailing slash too; a path that only starts with the same letters is no match.
test('a service page is "Dịch vụ" and a product page is "Mỹ phẩm", in both languages; a longer name that merely starts with the same letters is neither', () => {
  assert.equal(currentNavKey('/vi/services', 'vi'), 'services');
  assert.equal(currentNavKey('/vi/services/GOI-DAU-01', 'vi'), 'services');
  assert.equal(currentNavKey('/vi/services/GOI-DAU-01/', 'vi'), 'services');
  assert.equal(currentNavKey('/en/services/GOI-DAU-01', 'en'), 'services');
  assert.equal(currentNavKey('/vi/products', 'vi'), 'products');
  assert.equal(currentNavKey('/vi/products/SERUM-01', 'vi'), 'products');
  assert.equal(currentNavKey('/en/products/SERUM-01', 'en'), 'products');
  assert.equal(currentNavKey('/vi/servicesx', 'vi'), null);
  assert.equal(currentNavKey('/vi/productsx/1', 'vi'), null);
  assert.equal(currentNavKey('/en/services/GOI-DAU-01', 'vi'), null);
  assert.equal(currentNavKey('/vi/booking', 'vi'), 'book');
});

test('a route that does not exist yet stays out of every menu', () => {
  const services = SITE_NAV.find((entry) => entry.key === 'services');
  assert.ok(services);
  if (services.enabled) return; // enabled by the Step that adds the route
  assert.deepEqual(
    headerNavItems('vi', '/vi', vi).map((item) => item.key),
    ['home'],
  );
  assert.equal(currentNavKey('/vi/services', 'vi'), null);
});

// Migration (Owner, 2026-10-21, the new header, DESIGN.md 18.4): the old assertion pinned the header menu as Trang chủ, Dịch vụ, Mỹ phẩm (+ Lịch hẹn and Hóa đơn for a member).
// The requirement that replaced it: the menu at the left of the bar is Dịch vụ and Mỹ phẩm only, for everyone; the wordmark leads home; Lịch hẹn and Hóa đơn are entries of the
// account menu (and of the member's phone tab bar), so no destination is lost.
test('the header menu is Dịch vụ and Mỹ phẩm for everyone; the home, bookings and invoices destinations are the wordmark, the account menu and the tab bar; booking is no menu item', () => {
  const keys = (signedIn: boolean) =>
    headerNavItems('vi', '/vi', vi, signedIn).map((item) => item.key);
  assert.deepEqual(keys(false), ['services', 'products']);
  assert.deepEqual(keys(true), ['services', 'products']);
  assert.deepEqual(
    headerNavItems('vi', '/vi', vi, true).map((item) => item.label),
    ['Dịch vụ', 'Mỹ phẩm'],
  );
  // Nothing was lost: a member's phone menu still carries Trang chủ, Dịch vụ, Đặt lịch, Lịch hẹn and Hóa đơn (and, now there is no five-tab cap, Mỹ phẩm).
  assert.deepEqual(
    menuItems('vi', '/vi', vi, true).map((item) => item.key),
    ['home', 'services', 'products', 'book', 'bookings', 'invoices'],
  );
  // The cosmetics entry is /products (OQ-P6-27), not the reference's /my-pham; the default is the visitor who is not signed in.
  assert.equal(SITE_NAV.find((entry) => entry.key === 'products')?.path, '/products');
  assert.ok(!SITE_NAV.some((entry) => /my-pham/i.test(entry.path)));
  assert.deepEqual(headerNavItems('vi', '/vi', vi), headerNavItems('vi', '/vi', vi, false));
});

test('header items carry the locale, the label and the current flag', () => {
  const items = headerNavItems('en', '/en/services/hair', getSiteText('en').nav, true);
  const services = items.find((item) => item.key === 'services');
  assert.deepEqual(services, {
    key: 'services',
    label: 'Services',
    href: '/en/services',
    current: true,
  });
  assert.equal(items.find((item) => item.key === 'products')?.current, false);
  // The booking pages are in no menu entry, so no menu entry is current there.
  assert.ok(
    headerNavItems('en', '/en/booking', getSiteText('en').nav, true).every((i) => !i.current),
  );
});

// Migration (Owner, 2026-10-29, second order): the phone's bottom tab bar is gone and its entries are the hamburger's panel (`menuItems`). The old requirement (2026-10-20, then OQ-P6-27): four equal tabs for a
// visitor, five for a member with no cosmetics tab (a five-tab cap), none emphasised. The requirement that replaced it: the same entries by session and role from the same list, a panel has no cap so a member
// also gets Mỹ phẩm, the order is the list's (Trang chủ, Dịch vụ, Mỹ phẩm, Đặt lịch, Lịch hẹn, Hóa đơn), one entry is current, the booking entry reads "Đặt lịch".
test("the phone menu: the bar's entries by the session, a member also has the cosmetics entry, one entry current, the icons of the bar", () => {
  const visitor = menuItems('vi', '/vi', vi);
  assert.deepEqual(
    visitor.map((item) => item.key),
    ['home', 'services', 'products', 'book'],
  );
  assert.equal(visitor.find((item) => item.key === 'products')?.label, 'Mỹ phẩm');
  assert.equal(
    menuItems('vi', '/vi/products/kem', vi).find((item) => item.current)?.key,
    'products',
  );
  const member = menuItems('vi', '/vi/account/bookings/x', vi, true);
  assert.deepEqual(
    member.map((item) => item.key),
    ['home', 'services', 'products', 'book', 'bookings', 'invoices'],
  );
  assert.ok(member.every((item) => item.icon && item.href.startsWith('/vi')));
  assert.equal(member.filter((item) => item.current).length, 1);
  assert.equal(member.find((item) => item.current)?.key, 'bookings');
  assert.equal(member.find((item) => item.key === 'book')?.label, 'Đặt lịch');
  assert.deepEqual(
    visitor.map((item) => item.icon),
    ['home', 'clipboard', 'shopping-bag', 'calendar-check'],
  );
  // No entry leads to the account overview: the account icon in the header does.
  assert.ok(!member.some((item) => item.key === 'account'));
  assert.deepEqual(
    menuItems('en', '/en', getSiteText('en').nav).map((item) => item.label),
    ['Home', 'Services', 'Cosmetics', 'Book now'],
  );
});

// Owner, 2026-10-28 (bottom bar flash): the booking page is a member page, so a visitor whose session was read and holds no member went through the member area's "checking" skeleton and was
// then replaced to sign-in. The booking tab (and the header button) now lead straight to the address that redirect ended on; a member, or a session not read yet, keeps the booking page.
test('the booking entry leads a visitor with no member session straight to sign-in, the same address the redirect ended on; a member keeps the booking page', () => {
  assert.equal(bookingHref('vi'), '/vi/booking');
  assert.equal(bookingHref('en', false), '/en/booking');
  assert.equal(bookingHref('vi', true), '/vi/account/login?next=%2Fvi%2Fbooking');
  assert.equal(bookingHref('en', true), loginHref('/en/account', '/en/booking', ''));
  assert.equal(bookingHref('vi', true), loginHref('/vi/account', '/vi/booking', ''));
  // The menu's booking entry carries the booking page's own address; the component that draws it is a `BookingLink`, which decides where it leads (sign-in first for a visitor whose session was read).
  const find = (items: ReturnType<typeof menuItems>) => items.find((item) => item.key === 'book');
  assert.equal(find(menuItems('vi', '/vi', vi, false))?.href, '/vi/booking');
  assert.equal(find(menuItems('vi', '/vi', vi, true))?.href, '/vi/booking');
  // The sign-in page is in no menu entry, so no entry is current there.
  assert.ok(menuItems('vi', '/vi/account/login', vi, false).every((item) => !item.current));
});

// Owner, 2026-10-28 (second message): the shortcut is for a session that was read and holds neither a member nor a staff account; a staff session keeps the booking page, where the member area
// shows its notice and a way to sign out (it used to be sent to a sign-in form that does not know it is signed in).
test('only a read session with no member and no staff account takes the sign-in shortcut', () => {
  assert.equal(bookingViaSignIn({ ready: true, signedIn: false, staff: false }), true);
  assert.equal(bookingViaSignIn({ ready: false, signedIn: false, staff: false }), false);
  assert.equal(bookingViaSignIn({ ready: true, signedIn: true, staff: false }), false);
  assert.equal(bookingViaSignIn({ ready: true, signedIn: false, staff: true }), false);
  assert.equal(bookingViaSignIn({ ready: false, signedIn: false, staff: true }), false);
});

// Second round (2026-10-28): every entry carries the same destination; a service's query travels through sign-in as `next`, and a read that failed is unknown, not "nobody".
test('the booking entry keeps the service query through sign-in and leaves a failed read to the booking page', () => {
  assert.equal(bookingHref('vi', false, '?service=GOI_CAO_CAP'), '/vi/booking?service=GOI_CAO_CAP');
  assert.equal(
    bookingHref('vi', true, '?service=GOI_CAO_CAP'),
    '/vi/account/login?next=%2Fvi%2Fbooking%3Fservice%3DGOI_CAO_CAP',
  );
  assert.equal(
    bookingHref('en', true, '?service=GOI_CAO_CAP'),
    loginHref('/en/account', '/en/booking', '?service=GOI_CAO_CAP'),
  );
  assert.equal(bookingHref('vi', true, ''), bookingHref('vi', true));
  assert.equal(bookingHref('vi', false, '?'), '/vi/booking');
  assert.equal(
    bookingViaSignIn({ ready: true, signedIn: false, staff: false, failed: true }),
    false,
  );
  assert.equal(
    bookingViaSignIn({ ready: true, signedIn: false, staff: false, failed: false }),
    true,
  );
});

test('the footer lists the discovery destinations that exist', () => {
  const items = footerDiscoverItems('vi', vi);
  assert.ok(items.every((item) => item.href.startsWith('/vi/')));
  assert.ok(items.some((item) => item.key === 'book'));
  assert.ok(items.some((item) => item.key === 'products' && item.href === '/vi/products'));
});

test('while no product is published the cosmetics entry is out of the header, the phone menu and the footer', () => {
  for (const signedIn of [false, true]) {
    assert.ok(
      !headerNavItems('vi', '/vi', vi, signedIn, false).some((item) => item.key === 'products'),
    );
  }
  assert.deepEqual(
    headerNavItems('vi', '/vi', vi, false, false).map((item) => item.key),
    ['services'],
  );
  assert.deepEqual(
    menuItems('vi', '/vi', vi, false, false).map((item) => item.key),
    ['home', 'services', 'book'],
  );
  assert.ok(!footerDiscoverItems('vi', vi, false).some((item) => item.key === 'products'));
  assert.ok(footerDiscoverItems('vi', vi, false).some((item) => item.key === 'services'));
  // Not knowing (the default) leaves the entry where it is.
  assert.ok(headerNavItems('vi', '/vi', vi).some((item) => item.key === 'products'));
});

test('the language link keeps the rest of the path', () => {
  assert.equal(otherLocalePath('/vi', 'vi'), '/en');
  assert.equal(otherLocalePath('/vi/booking', 'vi'), '/en/booking');
  assert.equal(otherLocalePath('/en/services', 'en'), '/vi/services');
  assert.equal(otherLocalePath('/vietnam', 'vi'), '/vietnam');
});

test('every menu label exists in both languages', () => {
  for (const locale of ['vi', 'en'] as const) {
    const text = getSiteText(locale).nav;
    for (const entry of SITE_NAV) assert.ok(text[entry.key].length > 0, `${locale} ${entry.key}`);
  }
});
