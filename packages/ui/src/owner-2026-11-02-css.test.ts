import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// New (Owner, 2026-11-02): the header without the "Đặt lịch" button, the hero of the home page and the head of the services page (their own type tokens and the booking button under the sentence), the stand-alone
// booking page (no account sidebar), the tier marks drawn as their material.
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

// Migration (Owner, 2026-11-02, fourteenth pasted message): the title named the end group "the language, the account and the cart"; the order is now the language, the cart and the account (pinned in account-menu.test.tsx). The assertions are markup-only and unchanged.
test('the header has no booking button: no rule of the customer frame styles one, and the end group is the language group then the tools', () => {
  assert.doesNotMatch(flat, /\.ls-site-cta/);
  const header = readFileSync(new URL('site-header.tsx', import.meta.url), 'utf8');
  const code = header.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /cta/i, 'the header component has no cta slot');
  assert.match(header, /\{lang\}\s*<div className="ls-site-tools">\{tools\}<\/div>/);
});

test('hero type: the home headline and the services title read their own tokens (26, 30 and 32 px by width), the sentence 16 px at 1.6 in a 40 rem measure, balanced; nothing is scaled', () => {
  assert.match(tokenStripped, /--ls-type-hero-title:\s*1\.625rem/);
  assert.match(
    tokenStripped,
    /@media \(min-width: 768px\) \{[^}]*?\.ls-site\[data-ui='v2'\] \{[^}]*--ls-type-hero-title:\s*1\.875rem/s,
  );
  assert.match(
    tokenStripped,
    /@media \(min-width: 1024px\) \{[^}]*?\.ls-site\[data-ui='v2'\] \{[^}]*--ls-type-hero-title:\s*2rem/s,
  );
  assert.match(tokenStripped, /--ls-type-hero-lead:\s*1rem/);
  assert.match(tokenStripped, /--ls-lh-hero-lead:\s*1\.6/);
  assert.match(tokenStripped, /--ls-hero-lead-measure:\s*40rem/);
  assert.match(tokenStripped, /--ls-sl-h1:\s*var\(--ls-type-hero-title\)/);
  const h1 = body(`${FRAME} .ls-hero-h1`);
  assert.match(h1, /font-size:\s*var\(--ls-type-hero-title\)/);
  assert.match(h1, /line-height:\s*var\(--ls-lh-hero-title\)/);
  const sub = body(`${FRAME} .ls-hero-sub`);
  assert.match(sub, /font-size:\s*var\(--ls-type-hero-lead\)/);
  assert.match(sub, /max-width:\s*var\(--ls-hero-lead-measure\)/);
  assert.match(sub, /text-wrap:\s*balance/);
  const lead = body(`${FRAME} .ls-sl-lead`);
  assert.match(lead, /font-size:\s*var\(--ls-type-hero-lead\)/);
  assert.match(lead, /max-inline-size:\s*var\(--ls-hero-lead-measure\)/);
  assert.match(lead, /text-wrap:\s*balance/);
  // The base size of the site is untouched: the page-title and display tokens keep their values.
  assert.match(tokenStripped, /--ls-type-title-xl:\s*1\.5rem/);
  assert.doesNotMatch(
    [h1, sub, lead, body(`${FRAME} .ls-sl-h1`)].join('\n'),
    /transform|zoom|scale\(/,
  );
});

test('the hero booking button is centred, 20 px under the sentence, and is the standard filled button (no rule of its own for its colours)', () => {
  const book = body(`${FRAME} .ls-hero-book`);
  assert.match(book, /display:\s*flex/);
  assert.match(book, /justify-content:\s*center/);
  assert.match(book, /margin-block-start:\s*var\(--ls-space-5\)/);
  assert.doesNotMatch(book, /background|color|border|font-size|height/);
  assert.doesNotMatch(flat, /\.ls-hero-book [^{]*\.ls-btn[^{]*\{[^}]*(background|color):/);
});

test('the stand-alone booking page has no account sidebar column: the page column takes the whole content width', () => {
  assert.match(body(`${FRAME} .ls-bk-solo`), /min-width:\s*0/);
  const screen = readFileSync(
    new URL('../../../apps/web/src/components/customer/screens/book.tsx', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(screen, /AccountSidebar|ls-bk-shell|PageBack/);
  assert.equal(screen.match(/className="ls-bk-solo"/g)?.length, 2, 'the page and its confirmation');
});

test('the tier marks are drawn as their material: flat faces with a hairline, a line of light, a smaller size in a chip; the metals are told apart by tone, each at least 3 : 1 on white', () => {
  assert.match(body(`${FRAME} .ls-mem-tier-face`), /stroke:\s*var\(--ls-bg-surface\)/);
  assert.match(body(`${FRAME} .ls-mem-tier-shine`), /stroke-linecap:\s*round/);
  assert.match(body(`${FRAME} .ls-mem-tier-icon[data-size='small']`), /inline-size:\s*1\.25rem/);
  assert.doesNotMatch(
    [
      body(`${FRAME} .ls-mem-tier-face`),
      body(`${FRAME} .ls-mem-tier-shine`),
      body(`${FRAME} .ls-mem-tier-icon`),
    ].join('\n'),
    /gradient|filter|animation|transition|box-shadow|drop-shadow/,
  );
  const ink = (n: number) =>
    /#([0-9a-f]{6})/i.exec(
      new RegExp(`--ls-tier-ink-${String(n)}:\\s*#[0-9a-f]{6}`, 'i').exec(tokens)?.[0] ?? '',
    )?.[1] ?? '';
  const lum = (hex: string) => {
    const channel = (value: number) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
  };
  for (const n of [1, 2, 3, 4, 5]) {
    assert.ok(ink(n), `token ${String(n)}`);
    assert.ok(1.05 / (lum(ink(n)) + 0.05) >= 3, `tier ink ${String(n)} holds 3 : 1 on white`);
  }
  assert.notEqual(ink(1), ink(3), 'silver and platinum differ in tone');
  assert.ok(lum(ink(1)) > lum(ink(3)) + 0.1, 'silver is the lighter metal, platinum the denser');
});
