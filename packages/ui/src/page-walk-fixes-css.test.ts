import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// Faults found by the page walk of Steps 1 to 5 (Owner's order of 2026-10-26: every route and state opened on the real build, phone and desktop, text at 200 %). Each pin names the screen where the fault was seen.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);
const all = rules(css);
const FRAME = ".ls-site[data-ui='v2']";
const LARGE = `html[data-text-large] ${FRAME}`;
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';

test('03 service page, related services: a column is never narrower than 8 rem, so at 200 % text on a phone the cards go one under the other (the name and the time broke letter by letter in a 125 px card)', () => {
  assert.match(
    body(`${FRAME} .ls-sd-rel-grid`),
    /grid-template-columns:\s*repeat\(auto-fill, minmax\(min\(100%, 8rem\), 1fr\)\)/,
  );
});

test('29 empty cart, the featured products: the same 8 rem floor below 640 px, and the two columns of 640 to 1023 px are kept', () => {
  assert.match(
    body(`${FRAME} .ls-sh-featured-grid`),
    /grid-template-columns:\s*repeat\(auto-fill, minmax\(min\(100%, 8rem\), 1fr\)\)/,
  );
  assert.match(
    css.replace(/\s+/g, ' '),
    /@media \(min-width: 640px\) \{ \.ls-site\[data-ui='v2'\] \.ls-sh-featured-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/,
  );
  assert.match(
    css.replace(/\s+/g, ' '),
    /@media \(min-width: 640px\) \{ \.ls-site\[data-ui='v2'\] \.ls-sd-rel-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/,
  );
});

test('14 invoices and 12 bookings: a row that is itself the card keeps a side padding at a large text size (the kit zeroed it for rows inside a padded card, and the words touched the card border)', () => {
  assert.match(
    body(`${LARGE} .ls-ac-table .ls-table tbody tr`),
    /padding-inline:\s*0/,
    'rows inside a padded card keep the old rule',
  );
  assert.match(
    body(`${LARGE} .ls-ac-table.ls-ac-table-alone .ls-table tbody tr`),
    /padding-inline:\s*var\(--ls-space-2\)/,
  );
});

test('19 notifications on a phone at a large text size: the row menu goes under the words (two columns) so the words keep about 220 px and a number is never broken inside', () => {
  const media = css.slice(
    css.indexOf('@media (max-width: 767px) {', css.indexOf('.ls-ac-feed-item')),
  );
  assert.match(
    media.replace(/\s+/g, ' '),
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-ac-feed-item \{ grid-template-columns: 0\.5rem minmax\(0, 1fr\);/,
  );
  assert.match(
    body(`${LARGE} .ls-ac-feed-item > .ls-ac-feed-menu`),
    /grid-column:\s*2;\s*justify-self:\s*end/,
  );
});

// Migration (Owner, 2026-10-30, third order): the two tab links that stacked at a large text size are gone with the pair. The requirement that replaced it: at a large text size the sign-in / register card keeps
// the panel ABOVE the forms at any width (`--ls-sw-axis: y`, no side by side), and the form takes the whole width of the card.
test('06 and 07 at a large text size: the card is vertical at any width, the panel above, the form full width', () => {
  assert.match(body(`${LARGE} .ls-sw-card`), /--ls-sw-axis:\s*y/);
  assert.match(body(`${LARGE} .ls-sw-panel`), /grid-row:\s*1/);
  assert.match(body(`${LARGE} .ls-sw-page`), /inline-size:\s*auto/);
});

test('07, 08, 10 the picture strip above the card: one column at a large text size (the words had 115 px beside the picture)', () => {
  assert.match(body(`${LARGE} .ls-au-strip`), /grid-template-columns:\s*minmax\(0, 1fr\)/);
});

test('01 home and 05 product page: a product card that is a row puts its picture above its words at a large text size (the words had 52 px beside the 7 rem picture and a name broke letter by letter)', () => {
  const selector = `${LARGE} .ls-pcard[data-layout='row'], ${LARGE} .ls-tiles[data-kind='products'] .ls-pcard`;
  assert.match(body(selector), /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(
    body(
      `${LARGE} .ls-pcard[data-layout='row'] .ls-pcard-media, ${LARGE} .ls-tiles[data-kind='products'] .ls-pcard .ls-pcard-media`,
    ),
    /aspect-ratio:\s*4 \/ 3/,
  );
});

test('02 services list: the group name and its "see all" link wrap instead of squeezing the name to one syllable a line at a large text size', () => {
  assert.match(body(`${LARGE} .ls-sl-group-head`), /flex-wrap:\s*wrap/);
});

test('24 booking, guests: the "add a guest" card puts its icon above its words at a large text size (the words had 58 px: "Th / êm / khá / ch")', () => {
  assert.match(body(`${LARGE} .ls-bk-addguest`), /flex-direction:\s*column/);
});

test('32 paid order, on a phone at a large text size: quantity and unit price share a row and the line total sits under them (three cells left the unit price a 1 px column); 30 checkout: totals wrap and a choice card is lighter', () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /@media \(max-width: 767px\) \{ html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-os-rows li \{ grid-template-columns: auto minmax\(0, 1fr\); grid-template-areas: 'name name' 'qty unit' 'total total';/,
  );
  assert.match(body(`${LARGE} .ls-sh-sums > div, ${LARGE} .ls-sh-sum-total`), /flex-wrap:\s*wrap/);
  assert.match(
    flat,
    /\.ls-shop-saved \.ls-choice, html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-sh-card \.ls-choice \{ grid-template-columns: minmax\(0, 1fr\);/,
  );
});

// Migration (Owner, 2026-11-01): the page walk's rule kept the words of a service row from breaking letter by letter at a large text size by letting a flex row wrap its "Thêm" button under them once the words had
// under 11 rem. The row is a grid of picture, words and one compact control now, so the same protection is made by the row's own box (the picker's size container): under 17 rem of picker the control goes under
// the words and the picture, which is decoration, gives its room away (one column). The requirement, "a name never breaks letter by letter at 130 % and 200 % text", is the same; only the mechanism changed.
test('23 booking, services: a row goes to one column with its control under the words when the picker has under 17 rem (a name had 35 px at 200 % and 69 px at 130 %)', () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /@container bkp \(max-width: 17rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-bk-row \{ grid-template-columns: minmax\(0, 1fr\); \}/,
  );
  assert.match(
    flat,
    /@container bkp \(max-width: 17rem\) \{[^@]*\.ls-bk-thumb \{ display: none; \}/,
  );
  assert.match(flat, /\.ls-bk-row-side \{ grid-column: 1 \/ -1; justify-content: flex-end; \}/);
  assert.match(body(`${FRAME} .ls-bk-row-name`), /overflow-wrap:\s*break-word/);
});

test('28-32 amounts and codes keep their whole word (break-word, nowrap) and their rows wrap; the payment page keeps 14 rem for its middle column', () => {
  assert.match(
    body(
      `${FRAME} :is(.ls-pay-amount, .ls-os-code, .ls-os-grand strong, .ls-sh-sum-total strong, .ls-sh-sums dd)`,
    ),
    /overflow-wrap:\s*break-word;\s*white-space:\s*nowrap/,
  );
  assert.match(
    body(`${FRAME} :is(.ls-os-grand, .ls-sh-sum-total, .ls-sh-sums > div)`),
    /flex-wrap:\s*wrap/,
  );
  assert.match(
    css.replace(/\s+/g, ' '),
    /grid-template-columns: minmax\(0, 15rem\) minmax\(14rem, 1fr\) minmax\(0, 19rem\)/,
  );
});

test('28 cart: from 1024 px the lines of the table become the phone card again when the card has under 44 rem (130 % text: the name had 50 px)', () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(flat, /\.ls-sh-lines \{ container: shlines \/ inline-size; \}/);
  assert.match(
    flat,
    /@container shlines \(max-width: 44rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sh-cols \{ display: none; \}/,
  );
});

test('24, 28, 31 second pass at 200 % text: a cart total, the payment info head and its totals wrap; a booking guest stacks its picture above its words', () => {
  assert.match(
    body(`${FRAME} :is(.ls-sh-total, .ls-os-info-head, .ls-os-totals dl > div)`),
    /flex-wrap:\s*wrap/,
  );
  assert.match(
    body(`${FRAME} :is(.ls-sh-total strong, .ls-os-totals dd)`),
    /white-space:\s*nowrap/,
  );
  assert.match(body(`${LARGE} .ls-bk-guest`), /flex-direction:\s*column/);
});

test('23, 24 booking aside at 200 % text: the order buttons go under the chosen service and the summary price under its duration', () => {
  assert.match(
    body(`${LARGE} .ls-bk-selected li`),
    /grid-template-columns:\s*auto minmax\(0, 1fr\)/,
  );
  assert.match(body(`${LARGE} .ls-bk-selected-actions`), /grid-column:\s*2/);
  assert.match(body(`${LARGE} .ls-bk-list li`), /grid-template-columns:\s*minmax\(0, 1fr\)/);
});

test('18 order: a line puts its total under the name at a large text size, so "quantity × price" is never broken inside a number', () => {
  assert.match(body(`${LARGE} .ls-order-line`), /grid-template-columns:\s*minmax\(0, 1fr\)/);
});

test('15 invoice and 16 loyalty: the totals wrap their figure under the label, and the tier table keeps heading words whole, at a large text size', () => {
  assert.match(body(`${LARGE} .ls-ac-totals > div`), /flex-wrap:\s*wrap/);
  assert.match(
    body(`${LARGE} .ls-ac-totals dt`),
    /flex:\s*1 1 8rem;\s*overflow-wrap:\s*break-word/,
  );
  assert.match(body(`${LARGE} .ls-ac-tiers .ls-info-table th`), /overflow-wrap:\s*normal/);
});
