import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { getSiteText } from '../../i18n/site';
import { accountMenuItems, PublicAccountMenu } from './account-menu';
import { PublicTools } from './site-chrome-client';

const labels = (locale: 'vi' | 'en') =>
  accountMenuItems({
    base: `/${locale}/account`,
    text: getSiteText(locale).member,
    notifications: { label: getSiteText(locale).header.bell.label },
    signOut: () => undefined,
  }).map((item) => item.label);

// Migration (Owner, 2026-10-26): the 2026-10-21 requirement was that no destination is lost from the header's menu (the account page, bookings, invoices, online orders, rewards, notifications and
// sign-out). The new requirement: the menu has exactly three entries in this order, the account page, the notifications and sign-out. No destination is lost: bookings, invoices, online orders and
// rewards are the account area's own sidebar, tabs and list of places (`accountSections`, pinned in account-frame.test.tsx).
test('signed in the menu offers exactly three entries in order: the account page, the notifications, sign-out', () => {
  assert.deepEqual(labels('vi'), ['Tài khoản của tôi', 'Thông báo', 'Đăng xuất']);
  assert.deepEqual(labels('en'), ['My account', 'Notifications', 'Sign out']);
});

test('the notifications are an entry of the menu at every width, with the unread count in the name (the bell is no tool of the bar)', () => {
  const items = accountMenuItems({
    base: '/vi/account',
    text: getSiteText('vi').member,
    signOut: () => undefined,
    notifications: { label: 'Thông báo, 3 chưa đọc' },
  });
  assert.deepEqual(
    items.map((item) => item.label),
    ['Tài khoản của tôi', 'Thông báo, 3 chưa đọc', 'Đăng xuất'],
  );
  assert.equal(
    items.find((item) => item.id === 'notifications')?.href,
    '/vi/account/notifications',
  );
  for (const gone of ['bookings', 'invoices', 'orders', 'rewards', 'cart']) {
    assert.ok(!items.some((item) => item.id === gone), `${gone} is not an entry of this menu`);
  }
});

// Requirement (Owner, 2026-10-25): the entry of the page shown is the one marked (burgundy), never the one under the pointer. The account page is current on its own address only; a record
// belongs to its list.
test('the entry of the page shown is current: the account page only on its own address', () => {
  const current = (pathname: string) =>
    accountMenuItems({
      base: '/vi/account',
      text: getSiteText('vi').member,
      signOut: () => undefined,
      notifications: { label: 'Thông báo' },
      pathname,
    })
      .filter((item) => item.current)
      .map((item) => item.id);
  assert.deepEqual(current('/vi/account'), ['account']);
  assert.deepEqual(current('/vi/account/'), ['account']);
  assert.deepEqual(
    current('/vi/account/invoices'),
    [],
    'a page of the area with no entry marks none',
  );
  assert.deepEqual(current('/vi/account/notifications'), ['notifications']);
  assert.deepEqual(current('/vi/account/notifications/abc'), ['notifications']);
  assert.deepEqual(current('/vi/products'), []);
});

test('each page entry is a real link to its member page; sign-out is the only action and the only entry that signs out', () => {
  let signedOut = 0;
  const items = accountMenuItems({
    base: '/vi/account',
    text: getSiteText('vi').member,
    notifications: { label: 'Thông báo' },
    signOut: () => (signedOut += 1),
  });
  // Links, not router pushes from a button (wig account-menu.tsx:41): a new tab and a middle click work.
  assert.deepEqual(
    items.flatMap((item) => (item.href ? [item.href] : [])),
    ['/vi/account', '/vi/account/notifications'],
  );
  for (const item of items) item.onSelect?.();
  assert.equal(signedOut, 1);
});

test('signed out (and before the session is known) the header shows one named link to sign-in, not a two-item menu (C47)', () => {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PublicAccountMenu locale="vi" />
    </AppRouterContext.Provider>,
  );
  assert.match(html, /<a[^>]*aria-label="Đăng nhập hoặc đăng ký"/);
  assert.match(html, /href="\/vi\/account\/login"/);
  assert.doesNotMatch(html, /aria-haspopup="menu"/);
  assert.doesNotMatch(html, /Điểm thưởng|Đăng xuất|notification-badge/);
});

// New (Owner, 2026-11-02, fourteenth pasted message): the bar's end tools are the cart (inner) and then the account (the outermost, at the end of the bar); the language group is drawn before them by `SiteHeader`.
test('the end tools are the cart and then the account, in that order, for a visitor who is not signed in', () => {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      <PublicTools locale="vi" />
    </AppRouterContext.Provider>,
  );
  const cart = html.indexOf('href="/vi/cart"');
  const account = html.indexOf('href="/vi/account/login"');
  assert.ok(cart >= 0, 'the cart is always drawn');
  assert.ok(account >= 0, 'the account link is drawn');
  assert.ok(cart < account, 'the cart comes before the account');
});
