import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCustomerDictionary } from '../../i18n/customer';
import type { Locale } from '../../i18n/locales';
import { ApiClient } from '../../lib/api/client';
import { customer } from '../../test/support';
import { AccountScreen, AccountSidebar, accountSections } from './account-frame';
import { MemberEmpty } from './member-ui';
import { CustomerAccountContext, CustomerContext } from './session';
import { CustomerHomeScreen } from './screens/account-home';
import { CustomerLoginScreen } from './screens/auth';
import { CustomerNotificationsScreen } from './screens/notifications';
import { CustomerLoyaltyScreen } from './screens/loyalty';
import { CustomerProfileScreen } from './screens/profile';

function paint(node: ReactNode, locale: Locale = 'vi', sessionLost = false): string {
  const api = new ApiClient({ fetch: () => new Promise<Response>(() => undefined) });
  return renderToStaticMarkup(
    <CustomerContext.Provider
      value={{
        locale,
        t: getCustomerDictionary(locale),
        api,
        base: `/${locale}/account`,
        sessionLost,
      }}
    >
      <CustomerAccountContext.Provider
        value={{ account: { ...customer, displayName: 'Lan' }, signOut: () => Promise.resolve() }}
      >
        <AppRouterContext.Provider value={{ push: () => undefined } as never}>
          {node}
        </AppRouterContext.Provider>
      </CustomerAccountContext.Provider>
    </CustomerContext.Provider>,
  );
}

// Migration (Step 5, account PNGs 11 to 22, DESIGN.md 18.5.6). Old assertion: a title band (ls-acct-title) and a content band (ls-acct-body) in two bands. Requirement that replaced it: one band holds
// the member sidebar (from 1024 px) and one column (the booking frame's head and body), with the page's one h1, the tabs (768 to 1023 px), the section picker (phone) and the content.
test('Step 5: a member screen is one band with the sidebar and one column (one h1, the tabs, the phone picker, the content), no member frame', () => {
  const html = paint(
    <AccountScreen title="Hóa đơn" description="Các hóa đơn của bạn">
      <p>nội dung</p>
    </AccountScreen>,
  );
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(html, /class="ls-band ls-band-page ls-ac-wrap"/);
  assert.match(html, /<nav[^>]*class="ls-acct-side"/);
  assert.match(html, /<header class="ls-bk-head ls-ac-head">/);
  assert.match(html, /<div class="ls-bk-body ls-acct-body">/);
  assert.match(html, /<h1 class="ls-bk-title">Hóa đơn<\/h1>/);
  assert.match(
    html,
    /<nav[^>]*aria-label="Điều hướng tài khoản"[^>]*class="ls-subnav ls-acct-tabs"/,
  );
  assert.doesNotMatch(html, /ls-member-page|<details|wf-/);
  assert.ok(html.includes('nội dung'));
});

test('C15: the tabs are the seven places of the account (profile last), in the order of the quick-links list, in both languages', () => {
  for (const locale of ['vi', 'en'] as const) {
    const t = getCustomerDictionary(locale);
    const base = `/${locale}/account`;
    assert.deepEqual(
      accountSections(t, base).map((section) => section.key),
      ['home', 'bookings', 'invoices', 'loyalty', 'orders', 'notifications', 'profile'],
    );
    assert.equal(accountSections(t, base)[0]?.href, base);
    // The tab row is one line at 768 px: the bookings tab says what the header menu says, the list keeps the long label.
    assert.equal(
      accountSections(t, base)[1]?.tabLabel,
      locale === 'vi' ? 'Lịch hẹn' : 'Appointments',
    );
    assert.ok(
      (accountSections(t, base)[1]?.label.length ?? 0) >
        (accountSections(t, base)[1]?.tabLabel?.length ?? 99),
    );
  }
});

// Migration (Step 5, 11 PNG pair). Old assertion: four whole-card links (ls-acct-card) with no pill or button inside a card (session 10 B19). B19 is superseded for this page only: the 11 PNG draws "Xem chi tiết" buttons inside its blocks. Requirement that replaced it: the home is blocks with their own headings and list links
// (next appointment, the two points wallets, the latest invoices, the latest notifications), and a phone's list of the seven places; a block that is still loading draws its heading and a placeholder.
test('Step 5: the account home greets by name as its one h1, with four blocks (each its own h2) and the phone list of the seven places', () => {
  const html = paint(<CustomerHomeScreen />);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(html, /<h1[^>]*>Xin chào, Lan<\/h1>/);
  const cards = html.match(/<section class="ls-ac-card[^"]*"/g) ?? [];
  assert.equal(cards.length, 4);
  assert.equal(html.match(/<h2 [^>]*class="ls-ac-card-title"/g)?.length, 4);
  const hub = /<nav[^>]*class="ls-ac-hub">(.*?)<\/nav>/s.exec(html)?.[1] ?? '';
  assert.equal(
    hub.match(/<a /g)?.length,
    7,
    'the seven places, the overview marked as the current page',
  );
  assert.match(hub, /aria-current="page"/);
  assert.doesNotMatch(html, / · /, 'no middle-dot strings');
});

// Migration (Owner, 2026-10-26): the Session 10 requirement was one OUTLINE action, never a filled one. The new requirement: the one action of an empty list is the customer site's standard button, the
// primary variant with the sheen ("Đặt lịch" under "Chưa có lịch hẹn" and "Chưa có hóa đơn", under "Bắt đầu tích điểm"); still one action, still a link.
test('session 10: an empty list is a heading, a sentence and one action in the standard button', () => {
  const html = paint(
    <MemberEmpty
      icon="receipt"
      title="Chưa có hóa đơn"
      actionHref="/vi/booking"
      actionLabel="Đặt lịch"
    >
      Hóa đơn sẽ hiện ở đây sau lượt làm dịch vụ đầu tiên.
    </MemberEmpty>,
  );
  assert.match(html, /class="ls-empty-title">Chưa có hóa đơn</);
  assert.match(html, /class="ls-empty-text">Hóa đơn sẽ hiện/);
  assert.match(
    html,
    /<a [^>]*class="[^"]*ls-btn-primary[^"]*ls-cta-sheen[^"]*"[^>]*>Đặt lịch<\/a>/,
  );
  assert.doesNotMatch(html, /ls-btn-secondary/);
  assert.equal(html.match(/<a /g)?.length, 1, 'one action');
});

test('C15: a lost session is a notice inside the content band, and the title carries the page action', () => {
  const html = paint(
    <AccountScreen title="Lịch hẹn" actions={<button type="button">Hủy</button>}>
      <p>x</p>
    </AccountScreen>,
    'vi',
    true,
  );
  assert.match(html, /class="ls-ac-actions"><button type="button">Hủy<\/button>/);
  assert.match(html, /ls-acct-content[^>]*>.*ls-notice/s);
});

test('C15: the pages that moved off the member frame each draw one h1 through the frame', () => {
  for (const node of [<CustomerNotificationsScreen />, <CustomerLoyaltyScreen />]) {
    // The first paint is already the frame (title band, tabs), with the loading state inside it: no second h1 from the inbox.
    assert.equal(paint(node).match(/<h1\b/g)?.length, 1);
  }
});

test('C15 (Step 3, 06 PNG pair): sign-in is one card on the ivory band, the wordmark only in the header, no member aside and no gradient classes', () => {
  const html = paint(<CustomerLoginScreen />);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  // The page's own band and card replace the old flat-panel classes (ls-auth-panel, ls-member-card).
  assert.match(html, /class="ls-band ls-band-page ls-au"/);
  // Migration (Owner, 2026-10-30, third order): the white `ls-au-card` of the sign-in page is the switch card's form half (`ls-sw-card`, with the panel beside it).
  assert.match(html, /<div class="ls-sw-card" data-mode="login"/);
  // Session 10: no second, decorative wordmark above the card (the header has it); only the activation step draws one (08 PNG).
  assert.doesNotMatch(html, /ls-auth-brand|ls-wordmark/);
  assert.doesNotMatch(html, /ls-member-aside|ls-member-auth|ls-auth-panel|ls-member-card/);
});

test('S7: the profile tab opens inside the frame with its one title and no form before the profile is read (ProfileView draws the details, see profile.test.tsx)', () => {
  for (const locale of ['vi', 'en'] as const) {
    const html = paint(<CustomerProfileScreen />, locale);
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.ok(html.includes(locale === 'vi' ? 'Hồ sơ' : 'Profile'));
    assert.match(html, /role="status"/, 'the page shows that it is loading');
    assert.doesNotMatch(html, /<form|<input|<textarea/);
  }
});

// Migration (Owner, 2026-11-02): the 2026-10-21 requirement was the account's sidebar listing the SAME places as the account tabs PLUS "Đặt lịch" (`/account/book`), the booking page being drawn inside the
// account. The requirement that replaced it: booking is a stand-alone page outside the account, so the sidebar lists exactly the account's own places (no booking entry) and "Lịch hẹn của tôi" stays.
test('Step 3 (booking PNGs 23 to 27): the sidebar lists the SAME places and links as the account tabs, with no booking entry, marks the current one, in both languages', () => {
  for (const locale of ['vi', 'en'] as const) {
    const html = paint(<AccountSidebar current="bookings" />, locale);
    const base = `/${locale}/account`;
    const hrefs = [...html.matchAll(/<a[^>]*href="([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(
      hrefs,
      accountSections(getCustomerDictionary(locale), base).map((section) => section.href),
    );
    assert.ok(!hrefs.some((href) => /\/book$|\/booking$/.test(href ?? '')), 'no booking entry');
    assert.ok(hrefs.includes(`${base}/bookings`), 'my bookings stay in the account');
    assert.equal(html.match(/aria-current="page"/g)?.length, 1);
    assert.ok(
      html.includes(`aria-current="page" href="${base}/bookings"`) ||
        html.includes(`href="${base}/bookings" aria-current="page"`),
      'the bookings place is the current one',
    );
    // Every icon is decoration beside its visible label. Old: one icon per link. Requirement (Owner, 2026-10-22, v2): the card also closes with
    // "Đăng xuất", a button with its own icon. New: one icon per link plus the sign-out icon.
    assert.equal(html.match(/<svg[^>]*aria-hidden="true"/g)?.length, hrefs.length + 1);
    // The member opens the card (initials on a disc, hidden from assistive technology, then the name) and the card closes with a real button.
    assert.match(
      html,
      /<span class="ls-acct-avatar" aria-hidden="true">[^<]+<\/span><span class="ls-acct-side-name">[^<]+<\/span>/,
    );
    assert.match(
      html,
      /<button type="button" class="ls-acct-signout">.*?<span>(Đăng xuất|Sign out)<\/span><\/button>/,
    );
    assert.doesNotMatch(html, /ls-acct-side-title/, 'the visible title gave way to the member');
    // No wishlist, settings or address place is invented (the PNGs draw them; the area has no such route).
    assert.doesNotMatch(html, /yêu thích|Cài đặt|wishlist|Settings/i);
  }
  const done = paint(<AccountSidebar current="bookings" />);
  assert.ok(
    done.includes('aria-current="page" href="/vi/account/bookings"') ||
      done.includes('href="/vi/account/bookings" aria-current="page"'),
    'after a booking the list of appointments is the current place',
  );
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4): the old assertions pinned the PNGs' decorative banner (the provided still life) beside the title or closing a phone page, with its data-banner
// attribute. The requirement that replaced them: the approved v2 account frame draws NO picture (an illustration is never a shop or a product picture, and v2 shows none), so no banner element, no
// banner attribute and no banner prop exist any more.
test('v2 account frame: no decorative banner (no picture element, no data-banner attribute)', () => {
  const frame = paint(
    <AccountScreen title="Điểm thưởng">
      <p>x</p>
    </AccountScreen>,
  );
  assert.doesNotMatch(frame, /ls-ac-banner|data-banner|skincare/);
  assert.match(frame, /<header class="ls-bk-head ls-ac-head">/);
});
