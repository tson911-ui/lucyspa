import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// New (Owner, 2026-11-01): the autofill of the auth inputs, the contact page without buttons, the booking's service picker and summary, the member tier table.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const norm = (text: string) => text.replace(/\s+/g, ' ').trim();
const flat = norm(stripped);
// every rule of that selector, joined (a selector may be declared again inside a media or container block)
const body = (selector: string) =>
  all
    .filter((rule) => norm(rule.selector) === selector)
    .map((rule) => rule.body)
    .join('\n');
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');

test('autofill: the filled input is painted with the field colour over the browser blue, in the page ink, with no transition used to delay it; the password box clips to its pill and its input has no radius', () => {
  const fill = all.filter((rule) => /:autofill/.test(rule.selector));
  assert.ok(fill.length >= 1, 'a rule for the autofill states');
  for (const rule of fill) {
    assert.match(rule.body, /box-shadow:\s*0 0 0 100rem var\(--ls-bg-field\) inset/);
    assert.match(rule.body, /-webkit-text-fill-color:\s*var\(--ls-text\)/);
    assert.match(rule.body, /caret-color:\s*var\(--ls-text\)/);
    assert.doesNotMatch(rule.body, /transition|animation|!important/);
  }
  assert.ok(
    all.some(
      (rule) =>
        /:hover, :focus, :active/.test(norm(rule.selector)) && /:autofill/.test(rule.selector),
    ),
    'the hover, focus and active states of a filled field are covered too',
  );
  // both the browser's prefixed and the standard pseudo-class
  assert.match(flat, /:-webkit-autofill, :autofill/);
  assert.match(body(`${FRAME} .ls-password`), /overflow:\s*hidden/);
  assert.match(body(`${FRAME} .ls-password .ls-input.ls-password-input`), /border-radius:\s*0/);
  // the box and the filled input read the same variable, so the two colours cannot differ
  assert.match(flat, /--ls-bg-field/);
});

test("contact: no button of the page's own and no note are styled any more; the status over the map is a small empty-until-late pill with no room of its own", () => {
  assert.doesNotMatch(css, /ls-contact-actions|ls-contact-open|ls-contact-map-note/);
  const status = body(`${FRAME} .ls-contact-map-status`);
  assert.match(status, /position:\s*absolute/);
  assert.match(status, /pointer-events:\s*none/);
  assert.match(body(`${FRAME} .ls-contact-map-status:empty`), /display:\s*none/);
  assert.match(body(`${FRAME} .ls-contact-band .ls-contact-map`), /position:\s*relative/);
  // from 1024 px the facts card takes its own height and the map the same row (at least 16 rem), never a 20 rem row that grew the card
  assert.match(
    flat,
    /\.ls-contact-band \.ls-contact-place \{ grid-template-rows: minmax\(0, 1fr\); \}/,
  );
  assert.match(
    flat,
    /\.ls-contact-band \.ls-contact-map \{ aspect-ratio: auto; block-size: 100%; min-block-size: var\(--ls-contact-map-min\);/,
  );
  assert.match(body(`${FRAME} .ls-contact-band .ls-contact-map`), /--ls-contact-map-min:\s*16rem/);
});

test('the member tier table: the head cells are burgundy with white words, no data row is tinted, the badges take the rank tokens', () => {
  const head = body(`${FRAME} .ls-ac-tiers .ls-info-table thead th`);
  assert.match(head, /background:\s*var\(--ls-brand-fill\)/);
  assert.match(head, /color:\s*var\(--ls-on-brand\)/);
  assert.doesNotMatch(flat, /\.ls-ac-tiers[^{]*tbody[^{]*\{[^}]*background/);
  for (const rank of [1, 2, 3, 4, 5]) {
    assert.match(
      body(`${FRAME} .ls-mem-tier-icon[data-rank='${String(rank)}']`),
      new RegExp(`color:\\s*var\\(--ls-tier-ink-${String(rank)}\\)`),
    );
    assert.match(tokens, new RegExp(`--ls-tier-ink-${String(rank)}:\\s*#[0-9a-f]{6};`));
  }
  assert.match(body(`${FRAME} .ls-mem-tier-icon`), /inline-size:\s*1\.5rem/);
});

// A colour test: every tier mark colour keeps 3 : 1 against white (the badge is decoration beside the name, but a mark nobody can see is no mark).
test('the five tier colours are each at least 3 : 1 on white and no two are the same', () => {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return (
      0.2126 * channel((n >> 16) & 255) +
      0.7152 * channel((n >> 8) & 255) +
      0.0722 * channel(n & 255)
    );
  };
  const colours = [1, 2, 3, 4, 5].map(
    (rank) =>
      new RegExp(`--ls-tier-ink-${String(rank)}:\\s*(#[0-9a-f]{6});`).exec(tokens)?.[1] ?? '',
  );
  assert.equal(new Set(colours).size, 5);
  for (const colour of colours) {
    assert.ok(1.05 / (luminance(colour) + 0.05) >= 3, `${colour} is at least 3 : 1 on white`);
  }
});

test('the booking: the column decides (container `bk`, 48 rem), one sticky summary card beside the list, a bar and a sheet below, a compact 44 px control per row', () => {
  assert.match(body(`${FRAME} .ls-bk-col`), /container:\s*bk \/ inline-size/);
  assert.match(
    flat,
    /@container bk \(min-width: 48rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-bk-layout\[data-step='services'\] \{ grid-template-columns: minmax\(0, 1fr\) 20rem;/,
  );
  const aside = all.filter(
    (rule) => norm(rule.selector) === `${FRAME} .ls-bk-layout[data-step='services'] .ls-bk-aside`,
  );
  assert.ok(
    aside.some((rule) => /display:\s*none/.test(rule.body)),
    'no aside beside a list with no room',
  );
  assert.ok(
    aside.some((rule) => /position:\s*sticky/.test(rule.body) && /--ls-side-top/.test(rule.body)),
  );
  // the card carries the step's button whenever it is drawn, at any window width (the old rule showed it only from 1280 px of window: a 900 or 1180 px window had a card with no way on)
  assert.match(
    body(`${FRAME} .ls-bk-layout[data-step='services'] .ls-bk-aside-nav`),
    /display:\s*flex/,
  );
  // the old viewport numbers and the three-column aside are gone
  assert.doesNotMatch(
    flat,
    /ls-bk-layout\[data-step='services'\] \{ grid-template-columns: minmax\(0, 1fr\) 34rem/,
  );
  const bar = body(`${FRAME} .ls-bk-bar`);
  assert.match(bar, /position:\s*sticky/);
  assert.match(bar, /env\(safe-area-inset-bottom/);
  assert.match(body(`${FRAME} .ls-bk-pickwrap`), /display:\s*block/);
  const pick = body(`${FRAME} .ls-bk-pick`);
  assert.match(pick, /min-block-size:\s*var\(--ls-control-h\)/);
  assert.match(pick, /min-inline-size:\s*var\(--ls-control-h\)/);
  assert.match(pick, /border-radius:\s*var\(--ls-radius-full\)/);
  // the group tabs scroll inside their own strip and wrap where there is room
  assert.match(body(`${FRAME} .ls-bk-tabs`), /overflow-x:\s*auto/);
  assert.match(
    flat,
    /@container bkp \(min-width: 34rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-bk-tabs \{ flex-wrap: wrap;/,
  );
});
