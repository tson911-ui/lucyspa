import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCustomerDictionary } from '../../../i18n/customer';
import type { Locale } from '../../../i18n/locales';
import { ApiClient } from '../../../lib/api/client';
import { CustomerContext } from '../session';
import { CustomerForgotPasswordScreen, CustomerLoginScreen, CustomerRegisterScreen } from './auth';

// Step 3 (06 to 10 PNG pairs): the sign-in pages are rebuilt from their pictures. Each assertion below replaces one of the old structure-pinning ones
// (a ls-card / ls-member-card, a label row with the forgot link, a neutral back pill before the primary submit): the requirement that replaced it is
// in the comment. What stays the same: one h1, every field named and required in words, the notices, the neutral outcome of the reset.

/** A real context and an API whose requests never settle. */
function withContext(node: ReactNode, locale: Locale): ReactNode {
  const api = new ApiClient({ fetch: () => new Promise<Response>(() => undefined) });
  return (
    <CustomerContext.Provider
      value={{
        locale,
        t: getCustomerDictionary(locale),
        api,
        base: `/${locale}/account`,
        sessionLost: false,
      }}
    >
      <AppRouterContext.Provider
        value={{ push: () => undefined, replace: () => undefined } as never}
      >
        {node}
      </AppRouterContext.Provider>
    </CustomerContext.Provider>
  );
}

function paint(node: ReactNode, locale: Locale): string {
  return renderToStaticMarkup(withContext(node, locale));
}

// Migration (Owner, 2026-10-30, third order): the sign-in and registration pages are one switch card (a white block with the forms and a burgundy panel; DESIGN.md 18.5.1 "Thirteenth order"). Old: the welcome panel with a picture beside one card, a line "Đã có tài khoản? Đăng nhập ngay" under the form. New: the card shows registration on its right, the burgundy panel on its left
// welcomes a member back and has the button to sign in (a link to the sign-in address); the sign-in form is not drawn at rest (one form in the page, one h1).
test('registration (07): one switch card in registration mode, the panel with the sign-in button, one form; every field has an icon, a name and "bắt buộc"', () => {
  const html = paint(<CustomerRegisterScreen />, 'vi');
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(html, /<main[^>]*id="main-content"/);
  assert.doesNotMatch(html, /role="radiogroup"|ls-au-tabs/);
  assert.match(html, /<div class="ls-sw-card" data-mode="register"/);
  // Migration (Owner, 2026-10-30, fourth pasted message): the panel holds the greeting and its sentence ONLY (the button is withdrawn); the way to the other mode is the line "Đã có tài khoản? Đăng nhập" under the form's submit, at every width.
  // Migration (Owner, 2026-10-31, eighth pasted message): the panel is ONE cluster: the wordmark link first (LUCY, to the home page of the language, named "Lucy Spa, về trang chủ"), then the words. Both modes' words are drawn in one cell so the wordmark does not step when they change;
  // the mode that is shown is marked, the other is out of the accessibility tree.
  assert.match(
    html,
    /<aside class="ls-sw-panel" aria-label="Chào mừng đến Lucy Spa!"><a(?=[^>]*class="ls-sw-brand")(?=[^>]*href="\/vi")(?=[^>]*aria-label="Lucy Spa, về trang chủ")[^>]*>LUCY<\/a><div class="ls-sw-copy">/,
  );
  assert.match(
    html,
    /<div class="ls-sw-words" data-shown="true"><p class="ls-sw-title">Chào mừng đến Lucy Spa!<\/p><p class="ls-sw-text">Tạo tài khoản để đặt lịch và quản lý thông tin dễ dàng hơn\.<\/p><\/div>/,
  );
  assert.match(
    html,
    /<div class="ls-sw-words" data-shown="false" aria-hidden="true"><p class="ls-sw-title">Chào mừng trở lại!<\/p>/,
  );
  assert.doesNotMatch(html, /ls-sw-switch/);
  assert.match(
    html,
    /<\/form><p class="ls-sw-alt"><span>Đã có tài khoản\?<\/span> <a href="\/vi\/account\/login">Đăng nhập<\/a><\/p>/,
  );
  assert.doesNotMatch(html, /ls-au-panel/);
  // The sign-in form is not mounted at rest: its page is an empty, inert place.
  assert.match(html, /data-page="login" inert="" aria-hidden="true"><\/div>/);
  assert.doesNotMatch(html, /name="password"/);
  assert.match(html, /<form[^>]*class="ls-au-form ls-au-form-grid"/);
  // Migration (Owner, 2026-10-30, the order of the reference picture): five fields and the referrer's phone, ALWAYS shown (no toggle, no hint line) and optional (its label says so). No birthday and no address are asked (nothing of them is in the markup);
  // each field has a leading icon; the password rule is said in the placeholder (the 8 of the real policy, not the PNG's 6), not in a line under it.
  assert.equal(html.match(/ls-input-icon-glyph/g)?.length, 6);
  assert.equal(html.match(/aria-label="Hiện mật khẩu"/g)?.length, 2);
  assert.equal(html.match(/\(bắt buộc\)/g)?.length, 5);
  for (const name of [
    'name',
    'email',
    'phone',
    'referrer-phone',
    'new-password',
    'confirm-password',
  ]) {
    assert.match(html, new RegExp(`name="${name}"`), name);
  }
  assert.doesNotMatch(html, /name="(date-of-birth|address)"|Ngày sinh|Địa chỉ|dateOfBirth/);
  // Migration (Owner, 2026-10-30, fourth pasted message): "(không bắt buộc)" is the field's own quiet suffix (the class of "(bắt buộc)"), not part of a bold label.
  assert.match(
    html,
    /Số điện thoại người giới thiệu<span class="ls-required"> \(không bắt buộc\)<\/span>/,
  );
  assert.doesNotMatch(
    html,
    /Có người giới thiệu\?|ls-au-opt|aria-expanded|hidden=""><div|referrer-phone"[^>]*required/,
  );
  assert.match(html, /placeholder="Từ 8 ký tự"/);
  assert.doesNotMatch(html, /Từ 8 đến 128 ký tự\./);
  assert.doesNotMatch(html, /wf-|ls-member-card/);
});

// Migration (Owner, 2026-10-30, fourth pasted message): forgot password (09) is the auth card (a white form part and a burgundy panel with a short greeting), not the card beside a cosmetics picture; the back link is a quiet text link under the form, not an outline button as long as the input.
test('forgot password (09): the auth card with the filled button, a text link back to sign-in, a panel with its own greeting and no picture', () => {
  const html = paint(<CustomerForgotPasswordScreen />, 'en');
  assert.doesNotMatch(html, /role="radiogroup"/);
  assert.match(html, /<h1[^>]*>Forgot password<\/h1>/);
  const send = html.indexOf('Send code');
  const back = html.indexOf('Back to sign in');
  assert.ok(send > 0 && back > send, 'the filled button comes first');
  assert.match(
    html,
    /<a class="ls-au-back" href="\/en\/account\/login"[^>]*>[\s\S]*Back to sign in<\/a>/,
  );
  assert.doesNotMatch(html, /ls-btn-secondary/);
  assert.match(html, /<div class="ls-sw-card" data-mode="login" data-single="true">/);
  assert.match(
    html,
    /<aside class="ls-sw-panel" aria-label="Recover your password">[\s\S]*Enter the email you signed up with\./,
  );
  // No picture, no strip, no backdrop: the old split / side layouts of 07 to 10 are retired.
  assert.doesNotMatch(html, /data-backdrop|ls-au-backdrop|ls-au-strip|ls-au-panel|<img/);
  // Migration (Owner, 2026-10-31): the short LUCY above the shell is gone; the one wordmark is the panel's first element, on every step.
  assert.doesNotMatch(html, /ls-au-mini/);
  assert.match(
    html,
    /<a(?=[^>]*class="ls-sw-brand")(?=[^>]*href="\/en")(?=[^>]*aria-label="Lucy Spa, back to the home page")[^>]*>LUCY<\/a>/,
  );
  assert.equal(html.match(/class="ls-sw-brand"/g)?.length, 1);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.doesNotMatch(html, /wf-/);
});

// Migration (Owner, 2026-10-30, third order): the sign-in and registration pages are one switch card (a white block with the forms and a burgundy panel; DESIGN.md 18.5.1 "Thirteenth order"). Old: the pair of tab pills over the form (two links, the current one `aria-current`). New: no pair; the burgundy panel on the right invites a visitor to register and its button is a link to
// the registration address.
test('sign-in (06): the panel with the register button, the forgot link under the password field, the notices, and no benefits list under the card', () => {
  const html = paint(
    <CustomerLoginScreen query={{ signedOut: true, next: '/vi/account/book' }} />,
    'vi',
  );
  assert.doesNotMatch(html, /ls-au-tab|role="radio"|aria-checked/);
  assert.match(html, /<div class="ls-sw-card" data-mode="login"/);
  // Migration (Owner, 2026-10-30, fourth pasted message): the panel has no button; "Chưa có tài khoản? Đăng ký" is the line under the submit, inside the sign-in form's own page.
  assert.match(
    html,
    /<aside class="ls-sw-panel" aria-label="Chào mừng trở lại!"><a(?=[^>]*class="ls-sw-brand")[^>]*>LUCY<\/a><div class="ls-sw-copy"><div class="ls-sw-words" data-shown="true"><p class="ls-sw-title">Chào mừng trở lại!<\/p><p class="ls-sw-text">Đăng nhập để tiếp tục trải nghiệm tại Lucy Spa\.<\/p><\/div>/,
  );
  assert.doesNotMatch(html, /ls-sw-switch/);
  assert.match(
    html,
    /<\/form><p class="ls-sw-alt"><span>Chưa có tài khoản\?<\/span> <a href="\/vi\/account\/register">Đăng ký<\/a><\/p>/,
  );
  // Owner, 2026-10-30: "Ghi nhớ đăng nhập" at the start of the row under the password, "Quên mật khẩu?" at its end; the box is the kit's, unticked by default, named "remember".
  assert.match(
    html,
    /<div class="ls-au-remember-row"><label class="ls-check ls-au-remember ls-check-field"><input[^>]*type="checkbox"[^>]*name="remember"[^>]*\/>|<div class="ls-au-remember-row"><label class="ls-check ls-au-remember ls-check-field"><input[^>]*name="remember"/,
  );
  assert.doesNotMatch(html, /name="remember"[^>]*checked/);
  assert.match(html, /<span class="ls-check-text">Ghi nhớ đăng nhập<\/span>/);
  // The registration form is not mounted at rest.
  assert.match(html, /data-page="register" inert="" aria-hidden="true"><\/div>/);
  assert.doesNotMatch(html, /name="date-of-birth"/);
  assert.match(html, /Bạn đã đăng xuất\./);
  // "Quên mật khẩu?" is under the field, at the end of the remember row, not in the label row.
  assert.match(
    html,
    /<a class="ls-au-forgot" href="\/vi\/account\/forgot-password"[^>]*>Quên mật khẩu\?<\/a><\/div>/,
  );
  assert.doesNotMatch(html, /ls-label-row/);
  // Migration (Owner, 2026-10-30, sixth pasted message): the account benefits ("Khi đăng nhập, bạn có thể", the three rows and the support row) left the sign-in page for the foot of the home page.
  assert.doesNotMatch(
    html,
    /Khi đăng nhập, bạn có thể|Quản lý lịch hẹn|Theo dõi đơn hàng|ls-au-more|ls-au-benefits/,
  );
  assert.doesNotMatch(html, /wf-/);
});

test('C68: the line under the sign-in title says why an account is needed, and arriving from booking says booking goes on', () => {
  const plain = paint(<CustomerLoginScreen />, 'vi');
  // The greeting's sentence is drawn on a phone only (the panel carries it beside a desktop form); it stays in the markup, hidden by the stylesheet. The heading is one h1 with two spans: the form's title (desktop) and the greeting (phone).
  assert.match(
    plain,
    /<p class="ls-sw-intro-phone">Đăng nhập để tiếp tục trải nghiệm tại Lucy Spa\.<\/p>/,
  );
  assert.match(
    plain,
    /<h1[^>]*class="ls-au-title"><span class="ls-sw-h-desktop">Đăng nhập<\/span><span class="ls-sw-h-phone">Chào mừng trở lại!<\/span><\/h1>/,
  );
  assert.equal(plain.match(/<h1\b/g)?.length, 1);
  const booking = paint(<CustomerLoginScreen query={{ next: '/vi/account/book' }} />, 'vi');
  assert.match(booking, /Đăng nhập để tiếp tục đặt lịch\./);
  // The sentence about booking is drawn on a desktop too (and, on a phone, it stands in the place of the greeting's sentence).
  assert.match(booking, /<p class="ls-sw-intro-desktop">Đăng nhập để tiếp tục đặt lịch/);
  assert.match(plain, /name="email"/);
  assert.match(plain, /name="password"/);
  assert.match(plain, /placeholder="Email của bạn"/);
  assert.match(plain, /ls-input-icon-glyph/);
  const forgot = paint(<CustomerForgotPasswordScreen />, 'vi');
  assert.equal(forgot.match(/ls-btn-primary/g)?.length, 1);
});

// Migration (Owner, 2026-10-30): the test of the birth date placeholder is replaced by the same rule for the registration's own words: they come from the dictionary in both languages, and no birthday or address is asked.
test('the registration words come from the dictionary in both languages, and it asks for no birthday and no address', () => {
  const vi = paint(<CustomerRegisterScreen />, 'vi');
  const en = paint(<CustomerRegisterScreen />, 'en');
  assert.match(vi, /placeholder="Từ 8 ký tự"/);
  assert.match(en, /placeholder="8\+ characters"/);
  // The two-column fields are about 240 px: the English placeholders are short enough not to be cut with an ellipsis (they were "Enter your phone number" and "Enter the password again").
  assert.match(en, /placeholder="Phone number"/);
  assert.match(en, /placeholder="Re-enter"/);
  assert.match(en, /placeholder="Enter a phone number"/);
  assert.match(en, /Referrer phone number<span class="ls-required"> \(optional\)<\/span>/);
  assert.doesNotMatch(en, /Do you have a referrer/);
  assert.match(en, /Fill in your details to create an account\./);
  for (const html of [vi, en])
    assert.doesNotMatch(html, /date-of-birth|name="address"|dd\/mm\/yyyy|ngày\/tháng\/năm/);
});

test('the whole sign-in card is in the first markup, with no skeleton to swap for the form', () => {
  const html = paint(<CustomerLoginScreen />, 'vi');
  assert.match(html, /<div class="ls-sw-card" data-mode="login"/);
  assert.match(html, /<form class="ls-au-form"/);
  assert.doesNotMatch(html, /ls-skeleton|Bạn đã đăng xuất|wf-/);
});

// Owner, 2026-10-30 (third message of the day): the greeting follows the form that is shown, in both languages; a phone has a line "Chưa có tài khoản? Đăng ký" under the form (and "Đã có tài khoản? Đăng nhập" under registration) and a LUCY, a link to the home page of the
// language; the eye of a password field has no native tooltip (its name is the aria-label).
// Migration (Owner, 2026-10-31, eighth pasted message): the LUCY is ONE element at every width, the first of the panel (the short `.ls-au-mini-link` is gone), and the panel's words carry `data-shown` (both modes' words are in the markup, only the shown one is exposed).
test('the greeting follows the form that is shown; there is one LUCY link to the home page of the language; the line to the other mode; the eye has a name and no native tooltip', () => {
  for (const [locale, login, register] of [
    ['vi', 'Chào mừng trở lại!', 'Chào mừng đến Lucy Spa!'],
    ['en', 'Welcome back!', 'Welcome to Lucy Spa!'],
  ] as const) {
    const signIn = paint(<CustomerLoginScreen />, locale);
    const signUp = paint(<CustomerRegisterScreen />, locale);
    const shown = (title: string) =>
      new RegExp(`data-shown="true"><p class="ls-sw-title">${title}</p>`);
    assert.match(signIn, shown(login));
    assert.match(signUp, shown(register));
    assert.doesNotMatch(signIn, shown(register));
    assert.doesNotMatch(signUp, shown(login));
    for (const page of [signIn, signUp]) {
      assert.equal(page.match(/class="ls-sw-brand"/g)?.length, 1);
      assert.match(
        page,
        new RegExp(`<a(?=[^>]*class="ls-sw-brand")(?=[^>]*href="/${locale}")[^>]*>LUCY</a>`),
      );
      assert.doesNotMatch(page, /ls-au-mini/);
    }
    assert.equal(signIn.match(/<h1\b/g)?.length, 1);
    assert.equal(signUp.match(/<h1\b/g)?.length, 1);
    assert.doesNotMatch(signIn + signUp, /<button[^>]*class="ls-password-toggle"[^>]*title=/);
  }
  const vi = paint(<CustomerLoginScreen />, 'vi');
  assert.match(
    vi,
    /<p class="ls-sw-alt"><span>Chưa có tài khoản\?<\/span> <a href="\/vi\/account\/register">Đăng ký<\/a><\/p>/,
  );
  assert.match(
    paint(<CustomerRegisterScreen />, 'vi'),
    /<p class="ls-sw-alt"><span>Đã có tài khoản\?<\/span> <a href="\/vi\/account\/login">Đăng nhập<\/a><\/p>/,
  );
  assert.match(vi, /aria-label="Hiện mật khẩu"/);
});

// New (Owner, 2026-10-31, eighth pasted message): these pages have no footer, so the published terms and privacy pages the footer carried are linked inside the form: one small nav under the switch line of sign-in and registration, only when a page is published, with the footer's own labels.
test('the legal line: the published terms and privacy links under the switch line of both forms, nothing when none is published', () => {
  const legal = {
    label: 'Thông tin pháp lý',
    links: [
      { href: '/vi/dieu-khoan', label: 'Điều khoản sử dụng' },
      { href: '/vi/chinh-sach-bao-mat', label: 'Chính sách bảo mật' },
    ],
  };
  for (const screen of [
    <CustomerLoginScreen key="in" legal={legal} />,
    <CustomerRegisterScreen key="up" legal={legal} />,
  ]) {
    const html = paint(screen, 'vi');
    assert.match(
      html,
      /<\/p><nav class="ls-sw-legal" aria-label="Thông tin pháp lý"><ul><li><a href="\/vi\/dieu-khoan">Điều khoản sử dụng<\/a><\/li><li><a href="\/vi\/chinh-sach-bao-mat">Chính sách bảo mật<\/a><\/li><\/ul><\/nav>/,
    );
  }
  assert.doesNotMatch(paint(<CustomerLoginScreen />, 'vi'), /ls-sw-legal/);
  assert.doesNotMatch(paint(<CustomerRegisterScreen legal={null} />, 'vi'), /ls-sw-legal/);
});
