import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// Step 7 fix wave (docs/REDESIGN_V2_STEP7_BUGS.md, Owner 2026-10-23): the rules that closed the audit's bugs, pinned so they cannot come back unnoticed.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const norm = (s: string) => s.replace(/\s+/g, ' ');
// every rule with this selector (a later Step 7 rule may sit beside the original one)
const body = (selector: string) =>
  all
    .filter((rule) => norm(rule.selector) === selector)
    .map((rule) => rule.body)
    .join('\n');

test('A1: the two-line phone row (P1) belongs to the home card table only; a wide table in a card keeps its labelled rows', () => {
  const flat = norm(stripped);
  // every P1 row selector names the opt-in class (the block is the one that sets `display: grid` on a card table's rows below 768 px) ...
  assert.match(
    flat,
    /\.ls-ac-card \.ls-ac-table\.ls-ac-table-lines \.ls-table tbody tr \{ display: grid;/,
  );
  assert.ok((flat.match(/\.ls-ac-table-lines/g) ?? []).length >= 10, 'the P1 block selectors');
  // ... and none is left on a table that did not opt in
  assert.doesNotMatch(
    flat,
    /\.ls-ac-card \.ls-ac-table \.ls-table tbody tr[ ,{]/,
    'no two-line row rule on a card table that did not opt in',
  );
  // the home table opts in
  const home = readFileSync(
    new URL('../../../apps/web/src/components/customer/screens/account-home.tsx', import.meta.url),
    'utf8',
  );
  assert.match(home, /className="ls-ac-table ls-ac-table-lines ls-mem-rows"/);
});

test("A1: a title cell's two-line stack stays two lines on a phone, and an invoice's payments stack between 768 and 1279 px", () => {
  assert.match(
    stripped,
    /@media \(max-width: 639px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-table td\.ls-cell-title > \.ls-mem-cell-stack \{\s*display: grid;/,
  );
  assert.match(
    stripped,
    /@media \(min-width: 768px\) and \(max-width: 1279px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-ac-split-wide \{\s*grid-template-columns: minmax\(0, 1fr\);/,
  );
});

test('A1: a table in a card that is wider than the card scrolls sideways instead of being cut off', () => {
  assert.match(body(`${FRAME} .ls-ac-card .ls-ac-table .ls-table-wrap`), /overflow-x:\s*auto/);
});

test("A2: the service chips sit inside the page's gutter (the kit's negative phone margin is overridden)", () => {
  assert.match(body(`${FRAME} .ls-sl-chips .ls-pills`), /margin-inline:\s*0/);
});

test('A5: every announcement message is drawn again, invisible, in the always-present fallback face a little wider than Inter, in the same cell', () => {
  const room = body(`${FRAME} .ls-announce-room`);
  assert.match(room, /grid-area:\s*1 \/ 1/);
  assert.match(room, /font-family:\s*'Inter Fallback'/);
  assert.match(room, /font-size:\s*calc\(var\(--ls-type-label\) \* 1\.06\)/);
  assert.match(room, /line-height:\s*calc\(var\(--ls-type-label\) \* var\(--ls-lh-label\)\)/);
  assert.match(room, /visibility:\s*hidden/);
  assert.match(room, /pointer-events:\s*none/);
  assert.match(body(`${FRAME} .ls-announce-room-link`), /white-space:\s*nowrap/);
});

// Migration (Owner, 2026-10-23, the services demo; DESIGN.md 18.5.1). Old: the service name of a list row was an inline link with its own 44 px hit box (`.ls-sl-title a`).
// Requirement now: a service's name link is stretched over the whole card (one target, tested in the services card rule), so the boxed inline links are the shop phone and the announcement link.
test('A6: the calendar days are 44 px on a touch screen; the shop phone and an announcement link get a 44 px hit box that is as wide as the link', () => {
  assert.match(
    stripped,
    /@media \(max-width: 1023px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-cal \{\s*padding-inline: var\(--ls-space-1\);/,
  );
  assert.match(
    stripped,
    /@media \(max-width: 479px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-cal \{\s*margin-inline: calc\(var\(--ls-space-4\) \* -1\);/,
  );
  const hit = all.find(
    (rule) =>
      norm(rule.selector).includes('a.ls-visit-fact-tel') &&
      norm(rule.selector).includes('::after') &&
      norm(rule.selector).includes('.ls-announce-item a'),
  );
  assert.ok(hit, 'the hit box rule');
  assert.match(hit.body, /inset-block:\s*calc\(\(2\.75rem - 100%\) \/ -2\)/);
  assert.match(
    hit.body,
    /inset-inline:\s*0/,
    'as wide as the link: it never reaches the link next to it',
  );
  // a product card's name link is a STRETCHED link (its ::after covers the card): it must not be made the positioned box
  assert.doesNotMatch(
    norm(stripped),
    /ls-pcard-name a[^{]*\{[^}]*position: relative/,
    'the product name link stays unpositioned so its ::after keeps covering the card',
  );
});

// Migrated within this wave (old test: a fixed room of 6.5 body-text widths reserved beside a member row's title for its link; requirement: the title and "Xem chi tiết" never touch at 130 % or 200 % text on a
// 360 px phone; new test: the link WRAPS under the title when they do not fit, so there is no reserved width to outgrow).
test('A1: a member list card row puts the link under the title when both do not fit; the home rows and a large text size wrap instead of breaking words; nothing is wider than the card', () => {
  const flat = norm(stripped);
  // card mode of the kit is below 640 px: the wrapping row is not applied to a real table (640 px and up)
  assert.match(
    flat,
    /@media \(max-width: 639px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-table\.ls-mem-rows \.ls-table tbody tr:has\(\.ls-cell-actions \.ls-mem-row-link\) \{ flex-direction: row; flex-wrap: wrap;/,
  );
  assert.match(
    flat,
    /tr:has\(\.ls-cell-actions \.ls-mem-row-link\) > td\.ls-cell-title \{ flex: 1 1 calc\(var\(--ls-type-body\) \* 9\); padding-inline-end: 0;/,
  );
  assert.match(
    flat,
    /tr:has\(\.ls-cell-actions \.ls-mem-row-link\) > td\.ls-cell-actions \{ position: static; order: -1; flex: 0 0 auto; margin-inline-start: auto;/,
  );
  // under 380 px every row puts the link under the title (a list whose rows chose differently looked ragged)
  assert.match(
    flat,
    /@media \(max-width: 379px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-table\.ls-mem-rows \.ls-table tbody tr:has\(\.ls-cell-actions \.ls-mem-row-link\) > td\.ls-cell-title \{ flex-basis: 100%;/,
  );
  // the home table's two-line row wraps by line (the first line: code and amount; the second: day and state)
  assert.match(
    flat,
    /@media \(max-width: 767px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-card \.ls-ac-table\.ls-ac-table-lines \.ls-table tbody tr \{ display: flex; flex-direction: row; flex-wrap: wrap;/,
  );
  assert.match(flat, /tbody tr::after \{ content: ''; order: 1; flex: 0 0 100%; block-size: 0;/);
  // 1024 to 1119 px: tighter cells so the invoices' link column is not scrolled out of sight
  assert.match(
    flat,
    /@media \(min-width: 1024px\) and \(max-width: 1119px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-table\.ls-mem-rows \.ls-table :is\(th, td\) \{ padding-inline: var\(--ls-space-2\);/,
  );
  // the large-text rules sit inside a phone media query (a desktop table at a large text size keeps its cells)
  const large = flat.slice(
    flat.indexOf(
      "@media (max-width: 639px) { html[data-text-large] .ls-site[data-ui='v2'] .ls-ac-card:has(.ls-ac-table)",
    ),
  );
  assert.ok(
    large.length > 0 && large.indexOf('@media') === 0,
    'the large-text block is one phone media query',
  );
  assert.match(large, /td\[data-label\] \{ min-width: 0; flex-direction: column;/);
  assert.match(large, /\.ls-cell-value \{ justify-self: start; max-inline-size: 100%;/);
  assert.match(large, /\.ls-badge \{ max-inline-size: 100%; white-space: normal;/);
});

test('A6: on a touch screen the wrapped announcement keeps room under its link for the whole 44 px box (the header below cut it after 8 px)', () => {
  assert.match(
    norm(stripped),
    /@media \(pointer: coarse\), \(max-width: 767px\) \{ \.ls-site\[data-ui='v2'\] \.ls-announce-stack \{ padding-block-end: var\(--ls-space-4\);/,
  );
});

test('A7: form controls draw in the page face, and a long placeholder ends in an ellipsis', () => {
  assert.match(body(`${FRAME} :is(button, input, select, textarea)`), /font-family:\s*inherit/);
  assert.match(body(`${FRAME} .ls-input`), /text-overflow:\s*ellipsis/);
});

test("A1 follow-up: the last row of a member list on a phone has no padding on its link cell (the kit's last-row padding made it 16 px taller than the rows above)", () => {
  assert.match(
    norm(stripped),
    /@media \(max-width: 639px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-table\.ls-mem-rows \.ls-table tbody tr:last-child td\.ls-cell-actions \{ padding-block: 0;/,
  );
});

test('A1 follow-up: the invoices list keeps "Xem chi tiết" on one line from 640 px; the invoice code is the cell that gives way (it may break after a hyphen), the text keeps its size', () => {
  const flat = norm(stripped);
  const TABLE = `${FRAME} .ls-ac-table.ls-ac-table-alone .ls-table`;
  assert.match(
    flat,
    new RegExp(
      `@media \\(min-width: 640px\\) \\{ ${TABLE.replace(/[[\]().]/g, '\\$&')} :is\\(th, td\\)\\.ls-cell-actions \\{ white-space: nowrap; width: 1%;`,
    ),
  );
  assert.match(
    body(`${TABLE} td.ls-cell-title`),
    /min-width:\s*0/,
    'the kit gives the code cell 12 rem; that starved the link column',
  );
  // 8 px cells up to 1199 px, 4 px between 1024 and 1099 px (a 698 to 760 px card beside the sidebar); no font-size is set by this block
  assert.match(
    flat,
    /@media \(min-width: 1024px\) and \(max-width: 1099px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-table\.ls-ac-table-alone \.ls-table :is\(th, td\) \{ padding-inline: var\(--ls-space-1\);/,
  );
  const block = flat.slice(
    flat.indexOf('.ls-ac-table-alone .ls-table :is(th, td).ls-cell-actions'),
    flat.indexOf('.ls-ac-table-alone .ls-table :is(th, td):last-child'),
  );
  assert.ok(
    block.length > 0 && !/font-size|letter-spacing/.test(block),
    'text size is never reduced',
  );
});
