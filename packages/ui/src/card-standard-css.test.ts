import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// One card standard and its exceptions (Owner's order of 2026-10-26, replacing the flush pictures of the product card, the home tile and the related service, and the first "white cell" fix of the same day). Each pin names the
// screen where the fault was seen.
const read = (name: string) =>
  readFileSync(new URL(name, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = read('customer-boutique.css');
const tokens = read('tokens.css');
const s10 = read('s10-public.css');
const all = rules(css);
const FRAME = ".ls-site[data-ui='v2']";
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';
const INSET = /margin:\s*var\(--ls-card-pic-inset\)/;
const RADIUS = /border-radius:\s*var\(--ls-card-pic-radius\)/;
const PLACEHOLDER = /background:\s*var\(--ls-card-pic-ph\)/;

test('the card standard has its three tokens in one place: an 8 px band, a 10 px radius, the placeholder grey', () => {
  assert.match(tokens, /--ls-card-pic-inset:\s*var\(--ls-px-8\)/);
  assert.match(tokens, /--ls-card-pic-radius:\s*var\(--ls-px-10\)/);
  assert.match(tokens, /--ls-card-pic-ph:\s*var\(--ls-gray-3\)/);
});

test('02 services list card (the model): the cell is the one rounded clip with the placeholder grey, the frame in it is flat and clear', () => {
  const cell = body(`${FRAME} .ls-sc-pic`);
  assert.match(cell, INSET);
  assert.match(cell, /overflow:\s*hidden/);
  assert.match(cell, RADIUS);
  assert.match(cell, PLACEHOLDER);
  const frame = body(`${FRAME} .ls-sc-photo`);
  assert.match(frame, /border-radius:\s*0/);
  assert.match(frame, /background:\s*transparent/);
});

test('01 home service tile: the picture is set in the card on every side of a phone row and on the top and sides of a stacked card, rounded by its own cell', () => {
  const cell = body(`${FRAME} .ls-tile-photo`);
  assert.match(cell, INSET);
  assert.match(cell, RADIUS);
  assert.match(cell, PLACEHOLDER);
  assert.match(cell, /overflow:\s*hidden/);
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /@media \(min-width: 768px\) \{[^@]*\.ls-site\[data-ui='v2'\] \.ls-tile-photo \{ min-block-size: 0; margin: var\(--ls-card-pic-inset\) var\(--ls-card-pic-inset\) 0;/,
  );
});

test('04 product list, 01 home, 05 related and the featured row: a product card is a bordered white card whose picture is set in and rounded on its own, the grey placeholder inside the curve, the zoom held by an isolated clip', () => {
  const every = (selector: string) =>
    all
      .filter((rule) => rule.selector.replace(/\s+/g, ' ') === selector)
      .map((rule) => rule.body)
      .join('\n');
  assert.match(every(`${FRAME} .ls-pcard`), /border:\s*1px solid var\(--ls-border\)/);
  const media = every(`${FRAME} .ls-pcard-media`);
  assert.match(media, /margin:\s*var\(--ls-card-pic-inset\) var\(--ls-card-pic-inset\) 0/);
  assert.match(media, /overflow:\s*hidden/);
  assert.match(media, /isolation:\s*isolate/);
  assert.match(media, RADIUS);
  assert.match(media, PLACEHOLDER);
  // No flush rule is left at its source: not in the list and related grids, not in the sheet that made the picture square.
  const grid = body(`${FRAME} :is(.ls-pl-grid, .ls-pdp-rel-grid) .ls-pcard-media`);
  assert.match(grid, RADIUS);
  assert.match(grid, PLACEHOLDER);
  assert.doesNotMatch(grid, /border-radius:\s*0\b/);
  assert.match(
    s10.replace(/\s+/g, ' '),
    /\[data-ui='v2'\] :is\(\.ls-pcard-media, \.ls-svc-media\) \{ border-radius: var\(--ls-card-pic-radius\);/,
  );
});

test('a row product card (a phone home row, the related row of a product page) sets its picture in on all four sides and stretches it, never 100 % high plus a margin', () => {
  for (const selector of [
    `${FRAME} .ls-pcard[data-layout='row'] .ls-pcard-media`,
    `${FRAME} .ls-tiles[data-kind='products'] .ls-pcard-media`,
  ]) {
    const rule = body(selector);
    assert.match(rule, /margin:\s*var\(--ls-card-pic-inset\);/, selector);
    assert.match(rule, /align-self:\s*stretch/, selector);
    assert.match(rule, /height:\s*auto/, selector);
  }
});

test('03 related services: the picture is set in with the card standard (it was flush with the card edges and square at the foot)', () => {
  const rule = body(`${FRAME} .ls-sd-rel-card .ls-sd-rel-photo`);
  assert.match(rule, /margin:\s*var\(--ls-card-pic-inset\) var\(--ls-card-pic-inset\) 0/);
  assert.match(rule, RADIUS);
  assert.match(rule, PLACEHOLDER);
  assert.match(rule, /isolation:\s*isolate/);
});

test('02 the four group tiles are a banner, not cards: one strip rounded on its outer corners, a 3 px divider, no padding, no border and no radius on a single tile', () => {
  const strip = body(`${FRAME} .ls-sl-tiles`);
  assert.match(strip, /overflow:\s*hidden/);
  assert.match(strip, /border-radius:\s*var\(--ls-px-14\)/);
  const tile = body(`${FRAME} .ls-sl-tile`);
  assert.doesNotMatch(tile, /border-radius|padding|margin:/);
  assert.match(
    css.replace(/\s+/g, ' '),
    /\.ls-sl-tile \+ \.ls-sl-tile \{ border-inline-start: var\(--ls-px-3\) solid var\(--ls-bg-surface\)/,
  );
});

test('04 the cosmetics banner is not a card: its picture stays flush to the banner but is rounded on all four corners by itself, over the banner band', () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \.ls-pl-hero-picture \{ position: relative; display: block; min-width: 0; overflow: hidden; isolation: isolate; border-radius: var\(--ls-radius-lg\);/,
  );
  assert.match(flat, /\.ls-pl-hero \{ grid-template-columns: [^}]*background: var\(--ls-bg-band\)/);
});

// Migration (Owner, 2026-10-30, third order): the 2026-10-26 requirement was a pair of two pill links (the three states of the tab tokens) over the sign-in form. The requirement that replaced it: no pair; the
// sign-in and registration pages are one switch card, a white block with the forms and a burgundy panel. Migration (Owner, 2026-10-30, fourth pasted message): the panel's white outline button (`.ls-sw-switch`) is withdrawn: the
// panel holds only the greeting and its sentence, and the way to the other mode is a text link in a line under each form's submit (`.ls-sw-alt`: muted words, a burgundy link of the label size, a 40 / 44 px target). No rule of the
// retired pair or of the retired button is left in the sheet.
test('06 sign-in and 07 register: the panel has no button; the mode switch is the text link under the submit; the sign-in row has the remember checkbox; the old tab pair is gone', () => {
  assert.doesNotMatch(css, /\.ls-sw-switch/);
  assert.doesNotMatch(css, /\.ls-au-tab/);
  const alt = body(`${FRAME} .ls-sw-alt a`);
  assert.match(alt, /min-block-size:\s*var\(--ls-control-h\)/);
  assert.match(alt, /color:\s*var\(--ls-brand-fill\)/);
  const row = body(`${FRAME} .ls-au-remember-row`);
  assert.match(row, /justify-content:\s*space-between/);
  assert.match(row, /flex-wrap:\s*wrap/);
});

test('07 and 10, the welcome block (Owner, 2026-10-26 follow-up): one block at every width, rounded on four corners, its words on the picture; the sign-in pages that have a strip put the words on the picture too', () => {
  const flat = css.replace(/\s+/g, ' ');
  // One block, visible at every width: no `display: none` of the panel.
  assert.doesNotMatch(
    flat,
    /\.ls-au-panel,? ?\.ls-site\[data-ui='v2'\] \.ls-au-backdrop \{ display: none;/,
  );
  assert.doesNotMatch(body(`${FRAME} .ls-au-panel`), /display:\s*none/);
  const panel = body(`${FRAME} .ls-au-panel`);
  assert.match(
    panel,
    /border-radius:\s*var\(--ls-radius-lg\);/,
    'four equal corners below 1024 px',
  );
  assert.match(panel, /overflow:\s*hidden/);
  const copy = body(`${FRAME} .ls-au-panel-copy`);
  assert.match(copy, /position:\s*relative/);
  assert.match(copy, /background:\s*color-mix\(in srgb, var\(--ls-bg-surface\) 88%, transparent\)/);
  assert.match(body(`${FRAME} .ls-au-panel-picture`), /position:\s*absolute;\s*inset:\s*0/);
  // From 1024 px: the block is white and bordered, the picture touches its edge and is rounded on all four corners (no `0` corner), the card inside has no border of its own.
  const block = body(`${FRAME} .ls-au-grid[data-layout='split']`);
  assert.match(block, /border:\s*1px solid var\(--ls-border\)/);
  assert.match(block, /border-radius:\s*var\(--ls-radius-lg\)/);
  assert.doesNotMatch(flat, /border-radius: var\(--ls-radius-lg\) 0 0 var\(--ls-radius-lg\)/);
  const card = body(`${FRAME} .ls-au-grid[data-layout='split'] > .ls-au-card`);
  assert.match(card, /border:\s*0/);
  // On the 4 px grid for the DOM audit: no padding that follows the window's width, no 1 px negative margin; the picture's radius is the block's minus its border.
  assert.doesNotMatch(panel, /\dvw/);
  assert.doesNotMatch(body(`${FRAME} .ls-au-strip`), /\dvw/);
  const split = body(`${FRAME} .ls-au-grid[data-layout='split'] > .ls-au-panel`);
  assert.doesNotMatch(split, /margin/);
  assert.match(split, /border-radius:\s*calc\(var\(--ls-radius-lg\) - var\(--ls-px-1\)\)/);
  // The strip of the activation step is the same: the picture fills it, the words stand on a wash over it, never a column beside it.
  const strip = body(`${FRAME} .ls-au-strip`);
  assert.match(strip, /position:\s*relative/);
  assert.doesNotMatch(strip, /grid-template-columns:\s*minmax\(0, 1\.1fr\)/);
  assert.match(body(`${FRAME} .ls-au-strip-picture`), /position:\s*absolute;\s*inset:\s*0/);
});

test("nothing in a step list or a cart line is drawn past its own box (the audit's content overflow): the step hairline is two halves inside the steps, the bin column holds its button", () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(body(`${FRAME} .ls-bk-titlerow .ls-steps`), /gap:\s*0;/);
  const half = body(
    `${FRAME} .ls-bk-titlerow .ls-steps li:not(:first-child)::before, ${FRAME} .ls-bk-titlerow .ls-steps li:not(:last-child)::after`,
  );
  assert.match(
    half,
    /inline-size:\s*calc\(50% - 1\.5rem\)/,
    'each half stops at the middle of its step',
  );
  assert.doesNotMatch(
    flat,
    /inline-size: calc\(100% - 3rem \+ var\(--ls-space-1\)\)/,
    'no line is wider than the step it starts in',
  );
  assert.equal(
    flat.match(/grid-template-columns: 5\.5rem minmax\(0, 1fr\) 7rem 8\.75rem 7\.5rem 2\.75rem;/g)
      ?.length,
    2,
    'the column head and the line share the bin column of 2.75 rem',
  );
  // The bin alone is a 44 px square (it kept the text button's 24 px side padding: 50 px in a 44 px column, and a 2 px icon once the column held it); the text button comes back where the label is shown.
  // Migration (Owner, 2026-10-29, second order): the box was a fixed 2.75rem (44 px); it is now the control height token (44 px on a phone, tablet or touch screen, 40 px with a mouse from 1024 px), so the bin button is as wide as the control is high (its column stays 2.75 rem).
  assert.match(
    flat,
    /\.ls-sh-remove \.ls-btn \{ inline-size: var\(--ls-control-h\); justify-content: center; padding-inline: 0; \}/,
  );
  assert.match(
    flat,
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-sh-remove \.ls-btn \{ inline-size: auto; padding-inline: var\(--ls-space-6\); \}/,
  );
  // Every two-column form of the customer site takes the registration's rule (rows shared by the fields of a row); the home's tile row stacks at a large text size in a 768 to 1023 px window; a brand may wrap
  // beside a badge at a large text size instead of shrinking to an ellipsis of 18 px.
  const field = body(`${FRAME} .ls-form-grid-2 > .ls-field`);
  assert.match(field, /grid-row:\s*span 4/);
  assert.match(field, /grid-template-rows:\s*subgrid/);
  assert.match(
    flat,
    /@media \(min-width: 768px\) and \(max-width: 1023\.98px\) \{ html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-tiles \{ grid-template-columns: minmax\(0, 1fr\); \}/,
  );
  assert.match(body(`html[data-text-large] ${FRAME} .ls-pcard-labels`), /flex-wrap:\s*wrap/);
  // The cosmetics search at a large text size on a phone has the 12 px start of every field, so its decorative icon is not drawn over the first letters (the services search keeps its own padding and icon).
  assert.match(
    flat,
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-search:not\(\.ls-sl-search \.ls-search\) > \.ls-search-icon \{ display: none; \}/,
  );
  // No scroll bar at rest where nothing is meant to scroll: the home card's table drops its empty chevron column from 768 px and ends flush; the screen-reader helper stays at its block's start.
  assert.match(
    flat,
    /@media \(min-width: 768px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-card \.ls-ac-table\.ls-ac-table-lines \.ls-table :is\(th, td\)\.ls-cell-drill \{ display: none; \}/,
  );
  assert.match(flat, /:is\(th, td\):has\(\+ \.ls-cell-drill\) \{ padding-inline-end: 0; \}/);
  // The home table's code cell may break instead of the table scrolling (the English table was 13 px short at 1280 / 1440 px).
  assert.match(
    flat,
    /\.ls-ac-card \.ls-ac-table\.ls-ac-table-lines \.ls-table td\.ls-cell-title \{ min-width: 0; \}/,
  );
  assert.match(body(`${FRAME} .ls-visually-hidden`), /inset-inline-start:\s*0/);
  // The focus ring of a row link in a table inside a card goes round the row OUTSIDE it, in an 8 px gutter of the scroll window that a negative margin gives back (no padding in the cells, no wider table, nothing clipped).
  const wrap = body(`${FRAME} .ls-ac-card .ls-ac-table.ls-mem-rows .ls-table-wrap`);
  assert.match(wrap, /margin:\s*calc\(-1 \* var\(--ls-space-2\)\)/);
  assert.match(wrap, /padding:\s*var\(--ls-space-2\)/);
  assert.match(wrap, /max-inline-size:\s*calc\(100% \+ 2 \* var\(--ls-space-2\)\)/);
  // The card body and the table block around the window take the same 8 px in their padding, or the DOM audit counts "content wider than box" on both.
  assert.match(
    flat,
    /\.ls-ac-card-body:has\(> \.ls-ac-table\.ls-mem-rows\), \.ls-site\[data-ui='v2'\] \.ls-ac-card \.ls-ac-table\.ls-mem-rows \{ margin-inline: calc\(-1 \* var\(--ls-space-2\)\); padding-inline: var\(--ls-space-2\); \}/,
  );
  assert.match(
    body(`${FRAME} .ls-ac-card .ls-ac-table.ls-mem-rows .ls-mem-row-link:focus-visible::after`),
    /outline-offset:\s*2px/,
  );
  // The invoices list's last-row ring takes the inner curve of the 16 px window, so the corners are not cut.
  assert.match(
    flat,
    /\.ls-ac-table\.ls-ac-table-alone \.ls-table tbody tr:last-child \.ls-mem-row-link::after \{ border-end-start-radius: calc\(var\(--ls-radius-lg\) - var\(--ls-px-1\)\); border-end-end-radius: calc\(var\(--ls-radius-lg\) - var\(--ls-px-1\)\); \}/,
  );
  // On a phone the header row is hidden, so the first row's ring takes the curve at its top corners too.
  assert.match(
    flat,
    /@media \(max-width: 639px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-table\.ls-ac-table-alone \.ls-table tbody tr:first-child \.ls-mem-row-link::after \{ border-start-start-radius: calc\(var\(--ls-radius-lg\) - var\(--ls-px-1\)\); border-start-end-radius: calc\(var\(--ls-radius-lg\) - var\(--ls-px-1\)\); \}/,
  );
  // No one-line rule on the bookings list's time and row link: it crushed the services column to about 100 px at 130 % text and made the table scroll where it did not (the time breaks once, after its dash, by a no-break space in the text).
  assert.doesNotMatch(flat, /\.ls-mem-time/);
  assert.doesNotMatch(
    flat,
    /\.ls-ac-table\.ls-mem-rows:not\(\.ls-ac-table-alone\) \.ls-table td\.ls-cell-actions \{ white-space: nowrap/,
  );
  // The bookings table is a table only where its columns have room (its own box is a size container, in rem so it follows the text size) and cards below 40 rem; the day cell has no 12 rem floor, the link cell keeps its one-line width.
  assert.match(body(`${FRAME} .ls-ac-table-fit`), /container:\s*ls-fit \/ inline-size/);
  assert.match(
    flat,
    /@media \(min-width: 640px\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-card \.ls-ac-table\.ls-ac-table-fit \.ls-table td\.ls-cell-title \{ min-width: 0; \} \.ls-site\[data-ui='v2'\] \.ls-ac-card \.ls-ac-table\.ls-ac-table-fit \.ls-table td\.ls-cell-actions \{ min-width: 6\.5rem; \} \}/,
  );
  assert.match(
    flat,
    /@media \(min-width: 640px\) \{ @container ls-fit \(max-width: 40rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-card \.ls-ac-table\.ls-ac-table-fit \.ls-table, /,
  );
  // The card block labels every value, takes the day and the link to the first line and rounds the row link's ring like the card.
  assert.match(
    flat,
    /td\[data-label\]::before \{ content: attr\(data-label\); flex: 0 0 min\(9rem, 100%\);/,
  );
  assert.match(
    flat,
    /\.ls-ac-table-fit \.ls-mem-row-link::after \{ border-radius: var\(--ls-radius-md\); \}/,
  );
  // The branch column gives way from 44 rem down, in the table and in the cards.
  assert.match(
    flat,
    /@container ls-fit \(max-width: 44rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-ac-card \.ls-ac-table\.ls-ac-table-branch \.ls-table :is\(th, td\):nth-child\(4\) \{ display: none; \} \}/,
  );
  // An icon beside a line of words keeps its size in a flex row (the guest note's icon was 7 px of 20, the tier mark's 9 px of 16).
  assert.match(body(`${FRAME} :is(.ls-bk-info, .ls-mem-own) > svg`), /flex:\s*none/);
  // The breadcrumb's invisible hit area stops at the link's own edges.
  assert.match(body(`${FRAME} .ls-trail a::after`), /inset-inline:\s*0;/);
});

test('06, 07 sign-in and registration on one desktop screen: the band is a flex fill, the card and the form are tighter, registration is two columns in DOM order (name; e-mail and phone; password and repeat; the referrer phone); there is no footer to style; nothing is clipped', () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /@media \(min-width: 1024px\) \{ \.ls-site\[data-ui='v2'\]:has\(\.ls-au\[data-chrome='compact'\]\) :is\(\.site-shell, \.ls-site-page\) \{ display: flex; flex-direction: column; min-block-size: 100vh; min-block-size: 100svh; min-block-size: 100dvh;/,
  );
  // Migration (Owner, 2026-10-30, seventh pasted message): the auth pages have no footer (it is not rendered: footer-gate.tsx), so the compact footer's rules are gone. Old: the footer as two slim rows under the band.
  assert.doesNotMatch(flat, /ls-au\[data-chrome='compact'\]\)\s*\.ls-site-footer/);
  assert.doesNotMatch(flat, /data-chrome='compact'\][^{]*\.ls-site-footer/);
  // the DESKTOP rule of the band (the phone's is a column and is pinned by its own test)
  const band = flat.match(/\.ls-au\[data-chrome='compact'\] \{ display: grid;[^}]*\}/)?.[0] ?? '';
  // Migration (Owner, 2026-10-30, the order of the reference picture): the card is centred in the content under the header again (both modes are one height, so its top edge does not move when the mode changes), 24 px of band above and below
  // it (16 px in a window up to 800 px high).
  assert.match(band, /align-content:\s*center/);
  assert.match(band, /padding-block:\s*var\(--ls-space-6\)/);
  // Migration (Owner, 2026-10-30, second order of the day on the size of the card): the registration has five fields and a referrer behind a button, so the 12-column grid of nine fields (46 rem) is gone; the two columns from 30 rem of
  // the form's own box remain (one column below it), and `.ls-au-wide` takes a whole row.
  assert.doesNotMatch(flat, /@container auth-card \(min-width: 46rem\)/);
  assert.doesNotMatch(flat, /repeat\(12, minmax\(0, 1fr\)\)[^}]*\}[^}]*nth-child/);
  // Migration (Owner, 2026-10-30, third message of the day): the threshold is 25 rem (was 26 rem): the registration form's own box in the 800 px card is about 424 px.
  assert.doesNotMatch(flat, /@container auth-card \(min-width: 26rem\)/);
  assert.match(
    flat,
    /@container auth-card \(min-width: 25rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-au-form-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/,
  );
  assert.doesNotMatch(flat, /@container auth-card \(min-width: 37rem\)/);
  // Each field spans four rows of the form's grid and takes them over, so a wrapped label never lowers one control alone.
  const field = body(`${FRAME} .ls-au-form-grid > .ls-field`);
  assert.match(field, /grid-row:\s*span 4/);
  assert.match(field, /grid-template-rows:\s*subgrid/);
  assert.match(body(`${FRAME} .ls-au-form-grid`), /row-gap:\s*0/);
  // Migration (Owner, 2026-10-30, the order of the reference picture): a short window keeps 16 px above and below the card.
  assert.match(
    flat,
    /@media \(min-width: 1024px\) and \(max-height: 800px\) \{ \.ls-site\[data-ui='v2'\] \.ls-au\[data-chrome='compact'\] \{ padding-block: var\(--ls-space-4\); \}/,
  );
  // (comments are stripped from `css`, so the slice is the desktop one-screen rules themselves: from the shell rule to the short-window rule)
  const from = flat.indexOf(
    "@media (min-width: 1024px) { .ls-site[data-ui='v2']:has(.ls-au[data-chrome='compact']) :is(.site-shell, .ls-site-page) {",
  );
  assert.ok(from > 0);
  const compact = flat.slice(from, flat.indexOf('and (max-height: 800px)', from) + 160);
  assert.doesNotMatch(compact, /overflow:\s*hidden/, 'the compact page clips nothing');
  assert.doesNotMatch(compact, /\bscale\(|zoom:/, 'and scales nothing');
  assert.doesNotMatch(compact, /(?<!min-)(?<!max-)block-size:\s*\d/, 'and fixes no height');
});

// Owner, 2026-10-30, seventh pasted message: below 1024 px the auth page is a column that fills the screen, centred across and down by layout, never by a fixed margin; a form that does not fit scrolls.
// Migration (Owner, 2026-10-31, eighth pasted message): LUCY is no longer a separate row above the shell: it is the first row of the card (the panel), so the whole cluster (LUCY, greeting, sentence, form, button, line) is centred as ONE; the band keeps the same safe margin above
// and below (the bottom one also the bottom safe area), which moves the cluster by nothing.
test('auth phone page: a column that fills the screen, the shell centred by the grid (LUCY inside it), the same safe margin above and below, nothing locked or fixed', () => {
  const flat = css.replace(/\s+/g, ' ');
  const start = flat.indexOf(
    "@media (max-width: 1023.98px) { .ls-site[data-ui='v2']:has(.ls-au[data-chrome='compact']) :is(.site-shell, .ls-site-page) { display: flex; flex-direction: column; }",
  );
  assert.ok(start > 0);
  const phone = flat.slice(start, flat.indexOf('align-content: center; } }', start) + 28);
  assert.match(phone, /@media \(max-width: 1023\.98px\)/);
  assert.match(phone, /\.ls-sw-shell \{ display: grid; flex: 1 0 auto; align-content: center; \}/);
  assert.doesNotMatch(phone, /margin-block: auto/);
  assert.doesNotMatch(phone, /ls-au-mini/);
  assert.match(
    phone,
    /padding-block: max\(var\(--ls-space-6\), var\(--ls-safe-top\)\) max\(var\(--ls-space-6\), var\(--ls-safe-bottom\)\)/,
  );
  assert.doesNotMatch(
    phone,
    /overflow:\s*hidden|position:\s*fixed|(?<!min-)(?<!max-)block-size:\s*\d|margin-block-start:\s*\d|padding-block-start:\s*\d/,
  );
  // the scroller of the phone shell is a dvh screen (older units before it)
  const site = readFileSync(new URL('./site.css', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  assert.match(site, /height: 100vh; height: 100svh; height: 100dvh;/);
});
