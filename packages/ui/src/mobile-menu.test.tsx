import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MENU_WIDE_QUERY, MobileMenu } from './mobile-menu';

// New (Owner, 2026-10-29, second order): the hamburger and its panel replace the phone's bottom tab bar; the wordmark, type and control sizes of the same order are pinned here.
const customer = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const source = readFileSync(new URL('mobile-menu.tsx', import.meta.url), 'utf8');
const body = (selector: string, from = customer): string => {
  const at = from.indexOf(`${selector} {`);
  assert.ok(at >= 0, `rule ${selector}`);
  return from.slice(at, from.indexOf('}', at));
};

test('closed, the hamburger is a labelled button that controls a panel it has not drawn; nothing else is in the page', () => {
  const html = renderToStaticMarkup(
    <MobileMenu title="Menu" closeLabel="Đóng menu" routeKey="/vi">
      {() => <button type="button">Trang chủ</button>}
    </MobileMenu>,
  );
  assert.match(html, /class="ls-btn ls-btn-ghost ls-btn-icon ls-site-menu-btn"/);
  assert.match(html, /aria-label="Menu"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.doesNotMatch(html, /aria-controls/);
  assert.doesNotMatch(html, /ls-mm-panel|ls-mm-backdrop|Trang chủ/);
});

test('the panel is modal with a name, closes on a wide window, on a new page, on the scrim and on Escape, and its close button has no tooltip', () => {
  assert.equal(MENU_WIDE_QUERY, '(min-width: 1024px)');
  assert.match(source, /role="dialog"/);
  assert.match(source, /aria-modal="true"/);
  assert.match(source, /aria-label=\{title\}/);
  assert.match(source, /if \(wide && openedOn !== null\) setOpenedOn\(null\);/);
  assert.match(source, /openedOn === routeKey/);
  assert.match(source, /useModal\(\{/);
  assert.match(source, /event\.preventDefault\(\)/);
  assert.doesNotMatch(source, /IconButton/);
});

test('the hamburger shows below 1024 px only, the panel is min(20rem, 86vw) from the left edge and scrolls inside itself', () => {
  const menu = body(".ls-site[data-ui='v2'] .ls-site-header .ls-site-menu");
  assert.match(menu, /display:\s*none/, 'hidden by default (from 1024 px)');
  assert.match(
    customer,
    /@media \(max-width: 1023\.98px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-site-header \.ls-site-menu \{\s*display: flex;/,
  );
  const panel = body(".ls-site[data-ui='v2'] .ls-mm-panel");
  assert.match(panel, /inline-size:\s*min\(20rem, 86vw\)/);
  assert.match(panel, /inset-inline-start:\s*0/);
  assert.match(body(".ls-site[data-ui='v2'] .ls-mm-body"), /overflow-y:\s*auto/);
});

test('the destinations are prefetched through unreachable links while the panel is closed, below 1024 px only', () => {
  const rule = body(".ls-site[data-ui='v2'] .ls-mm-prefetch");
  assert.match(rule, /inline-size:\s*1px/);
  assert.match(rule, /opacity:\s*0/);
  assert.match(rule, /pointer-events:\s*none/);
  // Every link is on the same pixel (stacked, only the first was inside the window and was prefetched).
  assert.match(
    body(".ls-site[data-ui='v2'] .ls-mm-prefetch a"),
    /position:\s*absolute;\s*inset:\s*0/,
  );
  assert.match(
    customer,
    /@media \(min-width: 1024px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-mm-prefetch \{\s*display: none;/,
  );
});

// Migration (Owner, 2026-10-30, the header order): the wordmark is about 12 % larger at the top of the page (29 / 34 / 38 px: 1.8125, 2.125, 2.375 rem) and the former 26 / 30 / 34 px once the page has scrolled under the bar (`--ls-type-wordmark-scrolled`).
// Migration (Owner, 2026-10-31, ninth pasted message): about 10 % larger again (32 / 38 / 42 px at the top of the page: 2, 2.375, 2.625 rem; 29 / 34 / 38 px once scrolled: 1.8125, 2.125, 2.375 rem), weight 700 and the tracking eased from 0.14em to 0.08em, all by tokens.
test('the wordmark is Inter 700 with 0.08em tracking and steps 32 / 38 / 42 px at the top of the page and 29 / 34 / 38 px once scrolled, by tokens, the same on every page', () => {
  assert.match(tokens, /--ls-type-wordmark:\s*2rem;/);
  assert.match(tokens, /--ls-type-wordmark:\s*2\.375rem;/);
  assert.match(tokens, /--ls-type-wordmark:\s*2\.625rem;/);
  assert.match(tokens, /--ls-type-wordmark-scrolled:\s*1\.8125rem;/);
  assert.match(tokens, /--ls-type-wordmark-scrolled:\s*2\.125rem;/);
  assert.match(tokens, /--ls-type-wordmark-scrolled:\s*2\.375rem;/);
  assert.match(tokens, /--ls-wordmark-weight:\s*700;/);
  assert.match(tokens, /--ls-wordmark-tracking:\s*0\.08em;/);
  assert.match(customer, /font-size:\s*var\(--ls-type-wordmark\)/);
  assert.match(customer, /font-size:\s*var\(--ls-type-wordmark-scrolled\)/);
  assert.match(customer, /letter-spacing:\s*var\(--ls-wordmark-tracking\)/);
  assert.match(customer, /font-weight:\s*var\(--ls-wordmark-weight\)/);
});

test('the control height is 44 px with touch or below 1024 px and 40 px with a mouse from 1024 px; buttons use it and a 15 px label', () => {
  assert.match(tokens, /--ls-control-h:\s*44px;/);
  assert.match(tokens, /--ls-control-h:\s*40px;/);
  assert.match(tokens, /--ls-type-button:\s*0\.9375rem;/);
  assert.match(tokens, /--ls-btn-lg-h:\s*2\.75rem;/);
  assert.match(tokens, /--ls-ps-h:\s*var\(--ls-control-h\);/);
  const button = body(".ls-site[data-ui='v2'] .ls-btn:where(:not(.ls-btn-compact, .ls-btn-icon))");
  assert.match(button, /font-size:\s*var\(--ls-type-button\)/);
  assert.match(button, /padding-inline:\s*var\(--ls-btn-pad\)/);
});

test('the customer type scale is reduced by tokens: titles 24 / 26 / 28 px, no zoom or scale on the page', () => {
  assert.match(tokens, /--ls-type-title-xl:\s*1\.5rem;/);
  assert.match(tokens, /--ls-type-title-xl:\s*1\.625rem;/);
  assert.match(tokens, /--ls-type-title-xl:\s*1\.75rem;/);
  assert.doesNotMatch(customer, /(?<![-\w])zoom:/);
});
