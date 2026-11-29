import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// New (Owner, 2026-11-02, sixteenth pasted message): the header's end group is a compact language group beside the cart and the account; the fifteenth message's "35 px of white space between every pair" is withdrawn (it spread the group),
// so nothing here pins a visible gap, only the box gaps, the one compensation for the circle's heavier edge and the icon sizes, all tokens.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);
const flat = css.replace(/\s+/g, ' ');

test('the end group has its own tokens (4 px between boxes, 12 px more after a circle, a 24 px bag and a 22 px figure, in px) and the 35 px ink tokens are gone', () => {
  assert.match(tokens, /--ls-end-gap:\s*0\.25rem/);
  assert.match(tokens, /--ls-end-circle-extra:\s*0\.75rem/);
  assert.match(tokens, /--ls-end-icon-cart:\s*24px/);
  assert.match(tokens, /--ls-end-icon-account:\s*22px/);
  assert.doesNotMatch(tokens, /--ls-end-gap-ink|--ls-end-inset/);
  assert.doesNotMatch(css, /--ls-end-gap-ink|--ls-end-inset/);
});

test('the language group, the end zone and the tools take the one box gap; only a chosen circle drawn last adds the extra after the group (from 1024 px)', () => {
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \.ls-site-header \.ls-site-endzone \{[^}]*gap: var\(--ls-end-gap\)/,
  );
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \.ls-site-header \.ls-site-tools \{[^}]*gap: var\(--ls-end-gap\)/,
  );
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \.ls-site-header \.ls-site-lang \{ gap: var\(--ls-end-gap\); \}/,
  );
  assert.match(
    flat,
    /\.ls-site-lang:has\(> \.ls-site-lang-current:last-child\) \{ margin-inline-end: var\(--ls-end-circle-extra\); \}/,
  );
  assert.doesNotMatch(flat, /ls-site-lang-current:first-child\) \{ gap:/);
});

// Taste review of the same message: three imbalances found in the pages themselves.
test('services tabs: up to 30 rem (and at a large text size below 1024 px) they are one row that scrolls inside itself, without the round arrows', () => {
  assert.match(
    flat,
    /@media \(max-width: 30rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-chips \.ls-pills \{ flex-wrap: nowrap; overflow-x: auto;/,
  );
  assert.match(
    flat,
    /@media \(max-width: 1023\.98px\) \{ html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-sl-chips \.ls-pills \{ flex-wrap: nowrap; overflow-x: auto;/,
  );
  assert.match(flat, /\.ls-sl-chips \.ls-rail-arrow \{ display: none; \}/);
});

test('the tier table in a narrow card gives its last column a least width so no head breaks into three lines', () => {
  assert.match(
    flat,
    /@container tiers \(max-width: 26rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-mem-tiers :is\(th, td\):last-child \{ min-inline-size: 4\.75rem; \} \}/,
  );
});

test('related services: from 1024 px fewer than four cards keep the quarter-row width and are centred as a group', () => {
  for (const n of ['1', '2', '3']) {
    assert.match(
      flat,
      new RegExp(
        `\\.ls-sd-rel-grid\\[data-count='${n}'\\] \\{ grid-template-columns:[^}]*calc\\(\\(100% - 3 \\* var\\(--ls-space-4\\)\\) / 4\\)`,
      ),
    );
  }
  assert.match(flat, /\.ls-sd-rel-grid\[data-count='3'\] \{ justify-content: center; \}/);
});

test('the cart and the account icons are set by the header rules, one stroke weight', () => {
  assert.match(
    flat,
    /\.ls-site-header \.ls-site-cart svg \{ inline-size: var\(--ls-end-icon-cart\); block-size: var\(--ls-end-icon-cart\); stroke-width: 1\.46; \}/,
  );
  assert.match(
    flat,
    /\.ls-site-header \.ls-site-account \.ls-btn-icon svg \{ inline-size: var\(--ls-end-icon-account\); block-size: var\(--ls-end-icon-account\); stroke-width: 1\.59; \}/,
  );
});
