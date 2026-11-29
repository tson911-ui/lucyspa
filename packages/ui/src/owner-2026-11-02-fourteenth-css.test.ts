import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// New (Owner, 2026-11-02, fourteenth pasted message): the hero booking button's size, the header's end group rhythm (EN | VI, cart, account), the way-on button of an empty or closed shop page, and LUCY on the auth pages (its own
// tokens, the header's word untouched).
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const norm = (text: string) => text.replace(/\s+/g, ' ').trim();
const flat = norm(stripped);
const body = (selector: string) =>
  all
    .filter((rule) => norm(rule.selector) === selector)
    .map((rule) => rule.body)
    .join('\n');
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const tokenStripped = tokens.replace(/\/\*[\s\S]*?\*\//g, '');

test('the hero booking button is 44 px high, at least 10.5 rem (168 px) wide with 32 px of side padding, and has no colour or font rule of its own', () => {
  const button = body(`${FRAME} .ls-hero-book .ls-btn`);
  assert.match(button, /min-block-size:\s*var\(--ls-btn-lg-h\)/);
  assert.match(button, /min-inline-size:\s*10\.5rem/);
  assert.match(button, /padding-inline:\s*var\(--ls-space-7\)/);
  assert.doesNotMatch(button, /background|color|border|font|width:|transform|zoom/);
  assert.match(tokenStripped, /--ls-btn-lg-h:\s*2\.75rem/);
  assert.match(tokenStripped, /--ls-space-7:\s*2rem/);
});

// Migration (Owner, 2026-11-02, fifteenth pasted message): the old requirement was a fixed 12 px extra after the language group (20 px to the first tool) with 4 px between the two codes, which left the white space between EN and VI at 14.5 px
// against about 34 px for the other two pairs; the fifteenth message's 35 px rule was itself withdrawn in the sixteenth (`owner-2026-11-02-sixteenth-css.test.ts`: a compact group, 4 px between boxes, no fixed visible gap). Kept here: the
// count's pointer-events.
test('the header end group: the count never takes a press', () => {
  assert.match(body(`${FRAME} .ls-site-header .ls-bell-count`), /pointer-events:\s*none/);
});

test('the way on of an empty or closed shop page has no least width: it is as wide as its words (the 16 rem floor is gone), and no checkout or form button is under that rule', () => {
  assert.doesNotMatch(flat, /\.ls-sh-empty-action \.ls-btn \{[^}]*min-inline-size/);
  assert.match(body(`${FRAME} .ls-sh-empty-action .ls-btn`), /justify-content:\s*center/);
  assert.doesNotMatch(body(`${FRAME} .ls-sh-empty-action .ls-btn`), /width|flex:\s*1/);
});

test('LUCY on the auth pages is about 10 % larger than before (35.2 px, 42 px on a tablet) by its own tokens; the header keeps the word it had', () => {
  assert.match(tokenStripped, /--ls-type-wordmark-auth:\s*2\.2rem/);
  assert.match(
    tokenStripped,
    /@media \(min-width: 768px\) \{[^}]*?\.ls-site\[data-ui='v2'\] \{[^}]*--ls-type-wordmark-auth:\s*2\.625rem/s,
  );
  assert.match(tokenStripped, /--ls-sw-brand:\s*2\.2rem/);
  // the shared header's tokens are unchanged (32 / 38 / 42 px at the top, 29 / 34 / 38 px scrolled)
  assert.match(tokenStripped, /--ls-type-wordmark:\s*2rem/);
  assert.match(tokenStripped, /--ls-type-wordmark:\s*2\.375rem/);
  assert.match(tokenStripped, /--ls-type-wordmark:\s*2\.625rem/);
  assert.match(tokenStripped, /--ls-type-wordmark-scrolled:\s*1\.8125rem/);
  const brand = body(`${FRAME} .ls-sw-brand`);
  assert.match(brand, /font-size:\s*var\(--ls-sw-brand\)/);
  assert.match(brand, /font-weight:\s*var\(--ls-wordmark-weight\)/);
  assert.match(brand, /letter-spacing:\s*var\(--ls-wordmark-tracking\)/);
  assert.match(tokenStripped, /--ls-wordmark-weight:\s*700/);
  assert.match(tokenStripped, /--ls-wordmark-tracking:\s*0\.08em/);
  // the greeting, the sentence and the controls keep their sizes
  assert.match(tokenStripped, /--ls-sw-panel-title:\s*1\.25rem/);
  assert.match(tokenStripped, /--ls-sw-text-w:\s*16rem/);
  assert.match(tokenStripped, /--ls-sw-max-w:\s*50rem/);
});
