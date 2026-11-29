import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// The change of state of everything pointed at or chosen, and the stand-alone text link (Owner, 2026-10-26; DESIGN.md 18.5.1 "Eighth order").
// Old requirements replaced: colours moved over 150 ms (`--ls-dur-fast`) or 240 ms (`--ls-dur-base`), a text link was burgundy at rest, the booking chips and the home chips had no pink hover.
// New: one token, `--ls-dur-state` (280 ms, 250 to 300 ms asked) with one soft curve, for the colours of a menu entry, a tab, a chip, a choice row, a pill, a button; the cards keep their own tokens.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const site = readFileSync(new URL('site.css', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const stripped = strip(css);
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const norm = (s: string) => s.replace(/\s+/g, ' ');
const flat = norm(stripped);
const bodies = (selector: string) =>
  all
    .filter((rule) => norm(rule.selector) === selector)
    .map((rule) => rule.body)
    .join('\n');

test('the state duration and curve are tokens: 280 ms, zero with reduced motion; the cards keep theirs', () => {
  const block = norm(tokens);
  assert.match(block, /--ls-dur-state: 280ms;/);
  assert.match(block, /--ls-ease-state: cubic-bezier\(0\.4, 0, 0\.2, 1\);/);
  assert.match(block, /--ls-dur-state: 0ms;/, 'zeroed with reduced motion');
  assert.match(block, /--ls-dur-card-lift: 400ms;/);
  assert.match(block, /--ls-dur-card-zoom: 580ms;/);
});

test('no transition of all and no transition of the outline: the keyboard ring is drawn at once', () => {
  for (const sheet of [stripped, strip(site)]) {
    assert.doesNotMatch(sheet, /transition:\s*all\b/);
    assert.doesNotMatch(sheet, /transition(-property)?:[^;{}]*\boutline/);
  }
});

test('every control that is pointed at or chosen moves its colours over the state duration, and a colour is never timed by a card token', () => {
  const lists: [string, string][] = [
    ['filter rows', `${FRAME} .ls-pl-options :is(a, .ls-pl-off)`],
    ['account sidebar', `${FRAME} .ls-acct-side a`],
    ['sign out', `${FRAME} .ls-acct-signout`],
    ['phone list of places', `${FRAME} .ls-ac-hub a`],
    ['menu entry', `${FRAME} .ls-menu-panel .ls-menu-item`],
    ['panel row', `${FRAME} .ls-ps-option`],
    ['pill trigger', `${FRAME} .ls-ps-trigger`],
    ['booking chip', `${FRAME} .ls-bk-chip`],
    ['header menu', `${FRAME} .ls-site-nav a`],
    ['tab row', `${FRAME} .ls-subnav a`],
    ['related arrow', `${FRAME} .ls-sd-rel-go`],
  ];
  for (const [name, selector] of lists) {
    const body = bodies(selector);
    assert.match(body, /transition:/, `${name} has a transition`);
    assert.match(body, /color var\(--ls-dur-state\) var\(--ls-ease-state\)/, `${name}: the words`);
    assert.doesNotMatch(
      body,
      /--ls-dur-(fast|base|slow|card)/,
      `${name}: no other duration for a colour`,
    );
  }
  // the kit's buttons (site.css, public frame): colours over the state duration, the dip over its own short one
  assert.match(
    norm(strip(site)),
    /transform var\(--ls-dur-base\) var\(--ls-ease-premium\), background-color var\(--ls-dur-state\) var\(--ls-ease-state\), border-color var\(--ls-dur-state\) var\(--ls-ease-state\), color var\(--ls-dur-state\) var\(--ls-ease-state\)/,
  );
  assert.doesNotMatch(flat, /\.ls-btn \{ transition-duration:/);
});

test('the three states of every chip: the booking chips (it had no hover), the home chips (grey hover, deeper chosen hover) and the pills', () => {
  const chosen = bodies(`${FRAME} .ls-bk-chip[aria-pressed='true']`);
  assert.match(chosen, /background:\s*var\(--ls-tab-on-bg\)/);
  assert.match(chosen, /color:\s*var\(--ls-tab-on-fg\)/);
  assert.ok(
    flat.includes(
      `${FRAME} .ls-bk-chip[aria-pressed='false']:hover { border-color: var(--ls-tab-hover-edge); background: var(--ls-tab-hover-bg); color: var(--ls-tab-hover-fg); }`,
    ),
  );
  assert.match(
    bodies(`${FRAME} .ls-bk-chip:focus-visible`),
    /outline:\s*2px solid var\(--ls-focus\)/,
  );
  assert.doesNotMatch(
    flat,
    /\.ls-bk-chip\[aria-pressed='true'\]:hover/,
    'a hover leaves the chosen chip alone',
  );
  // Old: the home's picture chips took the three states. New (Owner, 2026-10-26): the chips are retired; the round previous / next tools of the hero cards take the hover tokens
  // (third round: the pause tool they shared the rule with is gone).
  assert.ok(
    flat.includes(
      `${FRAME} .ls-hero-nav:hover { border-color: var(--ls-tab-hover-edge); background: var(--ls-tab-hover-bg); color: var(--ls-tab-hover-fg); }`,
    ),
  );
  assert.doesNotMatch(flat, /ls-hero-chip/);
});

test('a stand-alone text link: the footer link ink at rest, #782B37 on hover, a deeper burgundy pressed, no layer; the link in a sentence has the same ink and hover (its own rule, round 2) and keeps its weight', () => {
  const rest = all.find(
    (rule) =>
      norm(rule.selector).startsWith(`${FRAME} :is( .ls-row-link, .ls-visit-fact-link`) &&
      /color:\s*var\(--ls-text-muted\)/.test(rule.body),
  );
  assert.ok(rest, 'the rest rule exists');
  for (const cls of [
    '.ls-row-link',
    '.ls-sd-all',
    '.ls-sl-more',
    '.ls-pdp-all',
    '.ls-pl-reset',
    '.ls-ac-card-link',
  ]) {
    assert.ok(norm(rest.selector).includes(cls), `${cls} is a stand-alone link`);
  }
  for (const cls of [
    '.ls-prose a',
    '.ls-info-article a',
    '.ls-announce-item a',
    '.ls-au-switch a',
  ]) {
    assert.ok(!norm(rest.selector).includes(cls), `${cls} is not a stand-alone link`);
  }
  assert.match(
    flat,
    /\.ls-trail a, \.ls-prose a[^{]*\):hover \{ color: var\(--ls-brand-fill\); \}/,
  );
  assert.match(
    flat,
    /\.ls-trail a, \.ls-prose a[^{]*\):active \{ color: var\(--ls-boutique-primary-pressed\); \}/,
  );
});

test('the related service card: its round arrow fills burgundy with a white arrow while the card is hovered', () => {
  assert.ok(
    flat.includes(
      `${FRAME} .ls-sd-rel:hover .ls-sd-rel-go { border-color: var(--ls-brand-fill); background: var(--ls-brand-fill); color: var(--ls-on-brand); }`,
    ),
  );
  assert.doesNotMatch(flat, /\.ls-sd-rel:hover \.ls-sd-rel-go \{[^}]*soft-hover/);
});

// Migration (Owner, 2026-11-01): the booking's service rows no longer carry a big burgundy "Thêm" kit button (`.ls-bk-add`, which restyled nothing of the kit variant): a row has a compact round control, `.ls-bk-pick`, with its own
// clear / chosen states (the tab tokens). The old assertion is replaced by two: no `.ls-bk-add` rule is left, and the new control uses the tab tokens, not a kit button's fill.
test('the booking rows have no "Thêm" kit button; the sticky sidebar is a cell, a card and an inner scroller', () => {
  assert.doesNotMatch(flat, /\.ls-bk-add\b(?!guest)/, 'the big "Thêm" button is gone');
  const pick = bodies(`${FRAME} .ls-bk-pick[data-picked='true']`);
  assert.match(pick, /var\(--ls-tab-on-bg\)/);
  const card = bodies(`${FRAME} .ls-side-card`);
  assert.match(card, /position:\s*sticky/);
  assert.match(
    card,
    /max-block-size:\s*min\(var\(--ls-side-max\), var\(--ls-side-avail, var\(--ls-side-max\)\)\)/,
  );
  assert.doesNotMatch(
    card,
    /overflow/,
    'the framed card does not scroll: its corners would clip the scrollbar',
  );
  const scroll = bodies(`${FRAME} .ls-side-scroll`);
  assert.match(scroll, /overflow-y:\s*auto/);
  assert.match(scroll, /min-block-size:\s*0/);
  for (const cell of ['.ls-pl-side', '.ls-acct-side']) {
    assert.ok(
      all.some(
        (rule) =>
          norm(rule.selector) === `${FRAME} ${cell}` &&
          /align-self:\s*stretch/.test(rule.body) &&
          /min-block-size:\s*var\(--ls-side-natural, 0px\)/.test(rule.body),
      ),
      `${cell} is a stretched cell`,
    );
  }
});

// Old (Owner, 2026-10-26, first round): the panel was moved 8 px in from its button to hide an edge line. New (second round): the cause was the panel's top (it ran 10 px into the header), so the
// shift is gone and the panel's right edge is the button's.
test('the account menu panel is not shifted sideways, and the header marks the edge the panel opens below', () => {
  assert.doesNotMatch(
    bodies(`${FRAME} .ls-menu-panel.ls-popover`) +
      bodies(`${FRAME} .ls-menu-panel.ls-popover:not(.ls-popover-sheet)`),
    /translate\s*:/,
  );
  const header = readFileSync(new URL('site-header.tsx', import.meta.url), 'utf8');
  // The header carries `data-popover-edge` (the panel opens flush under it); `suppressHydrationWarning` is added for `data-scrolled`, which the inline script sets before hydration (Owner, 2026-10-29).
  assert.match(
    header,
    /<header className="ls-headerbar ls-site-header" data-popover-edge suppressHydrationWarning>/,
  );
});

// New (Owner, 2026-10-26, third round): the panel's top is flush with the header's lower edge, 0 px (the second round's 8 px gap is withdrawn).
test('the account menu panel opens flush under the header: the edge gap is 0', () => {
  const popover = readFileSync(new URL('popover.tsx', import.meta.url), 'utf8');
  assert.match(popover, /const EDGE_GAP = 0;/);
});

// New (Owner, 2026-10-26, third round): "500.000 ₫ – 1.000.000 ₫" broke before its sign in a 223 px row.
test('a price range is one line: the sidebar is 20 rem and the label of a price choice never wraps or shrinks', () => {
  const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
  assert.match(css, /grid-template-columns:\s*20rem minmax\(0, 1fr\)/);
  const label = bodies(`${FRAME} .ls-pl-block[aria-labelledby='pl-prices'] .ls-pl-label`);
  assert.match(label, /white-space\s*:\s*nowrap/);
  assert.match(label, /overflow-wrap\s*:\s*normal/);
  assert.match(label, /flex\s*:\s*none/);
  // at a large text size on a phone: one filter pill to a row, and the panel's rows give up their wide paddings and gaps so a price with its sign fits
  assert.match(
    css,
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-pl-selects > \.ls-ps \{\s*flex-basis: 100%/,
  );
  assert.match(
    css,
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-ps-option \{\s*gap: var\(--ls-space-2\)/,
  );
});

// New (Owner, 2026-10-26, third round): the header line and the panel's top line were a 2 px line; a low window made the foot-on-screen rule lift the panel over the header.
test('the account menu panel: one thin line at the seam (clear top line, same box), and a height capped to the room under the header', () => {
  assert.match(
    bodies(`${FRAME} .ls-site-header .ls-popover:not(.ls-popover-sheet)`),
    /border-block-start-color\s*:\s*transparent/,
  );
  const components = readFileSync(new URL('components.css', import.meta.url), 'utf8');
  assert.match(components, /--ls-popover-room:\s*100vh;/);
  assert.match(components, /max-height:\s*min\(24rem,[^;]*var\(--ls-popover-room\)\)/);
  const popover = readFileSync(new URL('popover.tsx', import.meta.url), 'utf8');
  assert.match(popover, /setProperty\('--ls-popover-room'/);
});

// New (Owner, 2026-10-26, second round): closing the menu with Escape focused the trigger inside the sticky header and the page jumped back to the header's place in the flow (300 px -> 48 px).
test('returning focus to a menu trigger never scrolls the page', () => {
  for (const file of ['menu.tsx', 'popover.tsx']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    const calls = source.match(/(triggerRef|anchorRef)\.current\?\.focus\([^)]*\)/g) ?? [];
    assert.ok(calls.length > 0, file);
    for (const call of calls) assert.match(call, /preventScroll: true/, `${file}: ${call}`);
  }
});
