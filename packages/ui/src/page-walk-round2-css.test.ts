import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// Second round of the page walk of Steps 1 to 5 (Owner's order of 2026-10-26): in-sentence links, the wait bar, the room held for data that arrives late. Each pin names the screen where the fault was seen.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);
const all = rules(css);
const FRAME = ".ls-site[data-ui='v2']";
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';

// Migration (Owner, 2026-10-31, ninth pasted message): a link inside the text of the account section's accordion rows (`.ls-sl-faq-answer a`, the Owner's own words) is a link in a sentence like the policy's: the same ink at rest and #782B37 on hover.
test('07 register, 22 deleted, the policies: a link inside a sentence is the footer ink at rest and #782B37 on hover (the bare-link hover was the deeper #60212a, the rest was the burgundy, so the link did not answer)', () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] :is\( ?\.ls-au-switch a, \.ls-ac-gone-help a, \.ls-prose a, \.ls-info-article a, \.ls-sl-faq-answer a, \.ls-prod-campaign a ?\) \{ color: var\(--ls-text-muted\);/,
  );
  // The bare link (no class) answers with the fill burgundy (#782B37), the same as every stand-alone link.
  assert.match(
    flat,
    /\.ls-subnav,[^}]*\.ls-ac-hub \) a \):hover \{ color: var\(--ls-brand-fill\);/,
  );
});

test('every customer page: a press on a link that the server answers slowly shows a still, thin burgundy bar on the header edge, drawn by transform only, with no animation under reduced motion', () => {
  const bar = `${FRAME}[data-nav-pending] .ls-site-header::after`;
  const rule = body(bar);
  assert.match(rule, /background:\s*var\(--ls-brand-fill\)/);
  assert.match(rule, /pointer-events:\s*none/);
  assert.match(rule, /animation:\s*ls-nav-grow/);
  assert.doesNotMatch(rule, /\b(width|height|top|left):/);
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /@media \(prefers-reduced-motion: reduce\) \{ \.ls-site\[data-ui='v2'\]\[data-nav-pending\] \.ls-site-header::after \{ transform: scaleX\(0\.4\); animation: none;/,
  );
  assert.match(
    flat,
    /html\[data-ls-fx='off'\] \.ls-site\[data-ui='v2'\]\[data-nav-pending\] \.ls-site-header::after \{ transform: scaleX\(0\.4\); animation: none;/,
  );
});

test('11 account overview: the two top cards hold the room of their smallest loaded body while they wait (the rows under them jumped 79 and 92 px)', () => {
  assert.match(body(`${FRAME} .ls-ac-wait[data-slot='next']`), /min-block-size:\s*7\.4375rem/);
  assert.match(body(`${FRAME} .ls-ac-wait[data-slot='wallets']`), /min-block-size:\s*12\.875rem/);
});

test('13, 15, 18 record pages: the sentence and the action of the title block are held while the record is read (the block grew by 33 px, 70 px on a phone)', () => {
  assert.match(
    body(`${FRAME} .ls-bk-lead.ls-ac-held`),
    /min-block-size:\s*calc\(var\(--ls-held-lines, 1\) \* 1lh\)/,
  );
  // The slot holds the real action's width too: a zero-width slot stayed beside the title and the badge's row was not held on a phone.
  assert.match(
    body(`${FRAME} .ls-ac-actions.ls-ac-held[data-held='badge']`),
    /min-block-size:\s*1\.5rem;\s*min-inline-size:\s*7\.3125rem/,
  );
  // Migration (Owner, 2026-10-29, second order): the box was a fixed 2.75rem (44 px); it is now the control height token (44 px on a phone, tablet or touch screen, 40 px with a mouse from 1024 px), so the held button slot is as high as the control.
  assert.match(
    body(`${FRAME} .ls-ac-actions.ls-ac-held[data-held='button']`),
    /min-block-size:\s*var\(--ls-control-h\);\s*min-inline-size:\s*18\.5rem/,
  );
});

test('07 register, 30 checkout at 200 % text on a phone: a field takes the 12 px side padding and its decorative icon gives its room to the value (a ten-digit phone was cut at 122 px)', () => {
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /@media \(max-width: 767px\) \{ html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-input \{ padding-inline: var\(--ls-space-3\); \}/,
  );
  assert.match(
    flat,
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-input-icon \.ls-input \{ padding-inline-start: var\(--ls-space-3\); \}/,
  );
  assert.match(
    flat,
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-input-icon-glyph \{ display: none; \}/,
  );
});

test('23 booking, services: the branch name holds its room while the branches are read (the heading and the list dropped 77 px on a phone, CLS 0.2175)', () => {
  const hold = body(`${FRAME} .ls-bk-branch-hold`);
  assert.match(hold, /min-block-size:\s*4rem/);
  assert.match(hold, /min-inline-size:\s*10rem/);
});

test('25 booking, time: the staff cards are held as three cards per service while they are read, and answer nothing (the days and times dropped 297 px, CLS 0.127 at 390)', () => {
  assert.match(body(`${FRAME} .ls-bk-techcard[data-held]`), /pointer-events:\s*none/);
});

test('01 home, the service tiles: the first fix of 2026-10-26 (a `[data-empty=false]` white cell) is superseded by the one card standard (card-standard-css.test.ts); no rule paints the cell white behind a frame any more', () => {
  assert.equal(
    css.includes("[data-empty='false']"),
    false,
    'the superseded white-cell rule must not come back',
  );
});

test('31 payment: while the code is drawn the picture keeps its square and the caption its line (the amount and the guide dropped 248 px on a phone)', () => {
  const wait = body(`${FRAME} .ls-pay-qr-wait`);
  assert.match(wait, /aspect-ratio:\s*1/);
  assert.match(wait, /inline-size:\s*min\(100%, 15rem\)/);
  assert.match(body(`${FRAME} .ls-pay-qr-caption[data-held]`), /visibility:\s*hidden/);
});
