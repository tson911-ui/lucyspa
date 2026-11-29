import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isAuthRoute } from './chrome-gate';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Owner, 2026-10-30 (footer) and 2026-10-31 (announcement and header): the auth pages have no site chrome (not hidden: not rendered).
test('the chrome is left out on the sign-in, registration and forgot-password addresses of both languages and nowhere else', () => {
  for (const path of [
    '/vi/account/login',
    '/en/account/login',
    '/vi/account/register',
    '/en/account/register/',
    '/vi/account/forgot-password',
    '/en/account/forgot-password',
  ]) {
    assert.equal(isAuthRoute(path), true, path);
  }
  for (const path of [
    '/vi',
    '/en',
    '/vi/services',
    '/vi/products',
    '/vi/contact',
    '/vi/account',
    '/vi/account/book',
    '/vi/account/deleted',
    '/vi/account/login/extra',
    '/vi/chinh-sach-bao-mat',
  ]) {
    assert.equal(isAuthRoute(path), false, path);
  }
  assert.equal(isAuthRoute(null), false);
});

test('the frame hands the announcement, the header and the footer to the gate (one place decides), and the gate does not hide anything with a style', () => {
  const frame = read('./site-page-frame.tsx');
  assert.match(
    frame,
    /<ChromeGate>[\s\S]*<SiteAnnouncement[\s\S]*<PublicHeader[\s\S]*<\/ChromeGate>/,
  );
  assert.match(frame, /<ChromeGate>[\s\S]*<FooterWhenKnown[\s\S]*<\/ChromeGate>/);
  const gate = read('./chrome-gate.tsx').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(gate, /\? null : children/);
  assert.doesNotMatch(gate, /display|hidden|style|className/);
});

test('the seasonal chrome (header row, strip, dividers, footer scene) goes through the same gate', () => {
  const frame = read('../season/site-frame-view.tsx');
  for (const piece of ['SeasonHeaderRow', 'SiteSeasonStrip', 'SeasonFooterScene']) {
    assert.match(
      frame,
      new RegExp(`<ChromeGate>\\s*(?:<SeasonDivider[^>]*/>\\s*)?<${piece}[\\s\\S]*?</ChromeGate>`),
      piece,
    );
  }
});

// New (Owner, 2026-10-31): the header keeps `html[data-text-large]` (HeaderFit); the auth pages render no header, so their frame keeps the flag itself, or no large-text rule would ever apply there (found by the layouts rig: 200 % text at 1440 px drew the wide layout).
test('the auth frame keeps the large-text flag the header would keep', () => {
  const auth = read('../customer/screens/auth.tsx');
  assert.match(auth, /<LargeTextFlag watch="\.ls-sw-shell" \/>/);
  const fit = readFileSync(
    new URL('../../../../../packages/ui/src/header-fit.tsx', import.meta.url),
    'utf8',
  );
  assert.match(fit, /export function LargeTextFlag/);
  assert.match(fit, /toggleAttribute\('data-text-large'/);
});
