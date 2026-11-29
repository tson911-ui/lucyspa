import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// No decorative line under words on the customer site (Owner, 2026-10-24; DESIGN.md 18.4 "No decorative line under words"). Old requirement: a text link underlined on hover (the kit's `.ls-link`,
// the bare-link rule, the product and service names, the sidebar choices, "Chỉ đường", "Xem tất cả"...) and links inside text underlined at rest. New requirement: no link, button or summary of the
// customer site draws a decoration in any state; the staff areas keep the underline through one token. These tests pin the CSS side; `.local/v2/svc5/underline-scan.py` pins the pixels' source in a browser.
const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const LINE = /(text-decoration(?:-line)?)\s*:\s*([^;}]*)/g;

const CUSTOMER_ONLY = ['customer-boutique.css', 'pages-v2.css', 's10-public.css', 's10-member.css'];
const SHARED = ['foundation-v2.css', 'components.css', 'site.css'];

test('the customer-only stylesheets never set an underline, an overline, a line-through or an underline offset or thickness', () => {
  for (const name of CUSTOMER_ONLY) {
    const css = strip(read(name));
    const lines = [...css.matchAll(LINE)]
      .map((match) => `${match[1]}: ${match[2]!.trim()}`)
      .filter((text) => /underline|overline|line-through/.test(text));
    assert.deepEqual(lines, [], `${name}: a decoration is set`);
    assert.doesNotMatch(
      css,
      /text-underline-offset|text-decoration-thickness/,
      `${name}: an underline detail`,
    );
  }
});

test('the shared stylesheets draw a link decoration only through --ls-link-decoration (the staff areas keep the underline, the customer site has none)', () => {
  for (const name of SHARED) {
    const css = strip(read(name));
    const literal = [...css.matchAll(LINE)]
      .map((match) => `${match[1]}: ${match[2]!.trim()}`)
      .filter((text) => /underline|overline|line-through/.test(text));
    assert.deepEqual(literal, [], `${name}: a literal underline (use var(--ls-link-decoration))`);
  }
  const tokens = strip(read('tokens.css'));
  assert.match(
    tokens,
    /:root \{\s*color-scheme: light;\s*--ls-link-decoration: underline;/,
    'the default is the underline',
  );
  assert.match(
    tokens,
    /:root:has\(\.ls-site\[data-ui='v2'\]\),\s*:root:has\(\.ls-site\[data-ui='v2'\]\) body \{[^}]*--ls-link-decoration: none;/,
    'the customer root and body',
  );
});

test('the customer frame sets the token to none (the staff default is set on every [data-ui] element, the frame is one) and a safety net keeps every state flat', () => {
  const css = strip(read('customer-boutique.css'));
  const all = rules(css);
  const norm = (value: string) => value.replace(/\s+/g, ' ');
  const frame = all.filter((rule) => norm(rule.selector) === ".ls-site[data-ui='v2']");
  assert.ok(
    frame.some((rule) => /--ls-link-decoration:\s*none/.test(rule.body)),
    'the frame token',
  );
  const net = all.find((rule) =>
    /:is\(a, button, summary\):is\(:any-link/.test(norm(rule.selector)),
  );
  assert.ok(net, 'the safety net exists');
  assert.match(net.body, /text-decoration:\s*none/);
  for (const state of [':visited', ':hover', ':active', ':focus-visible']) {
    assert.ok(net.selector.includes(state), `the safety net covers ${state}`);
  }
});

// Old requirement (fifth order, 2026-10-24): a pale burgundy tint behind the words on hover and press. Replaced by the Owner on 2026-10-25: a text link answers as the footer's links do, with the
// colour of its words only (no pill, no tint, no line, no change of size); a button, a chip, a choice row and a menu entry keep their own states.
test('what tells a link now: its colour on hover and press (no tint, pill or line), a heavier weight inside running text; no box-shadow, border or gradient stands in for the line', () => {
  const css = norm(strip(read('customer-boutique.css')));
  assert.match(
    css,
    /\.ls-prose a, \.ls-info-article a[^{]*\) \{ font-weight: var\(--ls-weight-strong\);/,
  );
  assert.match(css, /\.ls-trail a, \.ls-prose a[^{]*\):hover \{ color: var\(--ls-brand-fill\); \}/);
  assert.match(
    css,
    /\.ls-trail a, \.ls-prose a[^{]*\):active \{ color: var\(--ls-boutique-primary-pressed\); \}/,
  );
  assert.match(
    css,
    /\.ls-announce-item a:hover \{ background: color-mix\(in srgb, var\(--ls-on-brand\) 20%, transparent\);/,
  );
  const block = css.slice(css.indexOf('No decorative line under words on the customer site'));
  assert.doesNotMatch(block, /box-shadow|border-bottom|border-block-end|linear-gradient/);
});

function norm(value: string) {
  return value.replace(/\s+/g, ' ');
}
