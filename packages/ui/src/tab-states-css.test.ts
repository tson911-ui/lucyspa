import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// The three states of a tab, the header's pills, the "Đặt lịch" hover and the product card's hover (Owner, 2026-10-24, sixth order; DESIGN.md 18.4 "Tabs and menu entries: three states" and 18.5.1).
// Old requirements replaced: the pale pill and grey hover of the chips, the burgundy words with a 2 px underline for the current route, the pink hover of "Đặt lịch", the grey 1.02 zoom and the grey
// border of the product card. New: the tokens `--ls-tab-*`, burgundy for chosen and for the current route, pale pink with a thin burgundy line for hover, a burgundy fill for "Đặt lịch",
// and the service card's lift, border and zoom for the product card.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const norm = (s: string) => s.replace(/\s+/g, ' ');
const body = (selector: string) =>
  all
    .filter((rule) => norm(rule.selector) === selector)
    .map((rule) => rule.body)
    .join('\n');
const flat = norm(stripped);
const tokenValue = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(tokens)?.[1]?.trim();

test('tokens: one set for every tab (clear, pale pink hover with a burgundy line, burgundy chosen with white words)', () => {
  const block = norm(tokens);
  assert.match(block, /--ls-tab-bg: transparent;/);
  assert.match(block, /--ls-tab-fg: var\(--ls-text\);/);
  assert.match(block, /--ls-tab-hover-bg: var\(--ls-ps-bg-on\);/);
  assert.match(block, /--ls-tab-hover-edge: var\(--ls-brand-fill\);/);
  assert.match(block, /--ls-tab-hover-fg: var\(--ls-brand\);/);
  assert.match(block, /--ls-tab-on-bg: var\(--ls-brand-fill\);/);
  assert.match(block, /--ls-tab-on-fg: var\(--ls-on-brand\);/);
});

test('every tab group reads them and reserves the 1 px line inside its size: services chips, header menu, orders chips, account tabs', () => {
  for (const selector of [
    `${FRAME} .ls-sl-chips .ls-pills a`,
    `${FRAME} .ls-site-nav a`,
    `${FRAME} .ls-ac-chip`,
    `${FRAME} .ls-subnav a`,
  ]) {
    const rule = body(selector);
    assert.match(rule, /border:\s*1px solid transparent/, selector);
    assert.match(rule, /background:\s*var\(--ls-tab-bg\)/, selector);
    assert.match(rule, /color:\s*var\(--ls-tab-fg\)/, selector);
    assert.match(
      rule,
      /padding(-inline)?:[^;]*var\(--ls-px-1\)|padding(-inline)?:[^;]*- 1px/,
      `${selector}: the padding gives up the line`,
    );
  }
  // the chosen state of each, and a hover that leaves a chosen one alone
  assert.match(
    body(`${FRAME} .ls-site-nav a[aria-current='page']`),
    /background:\s*var\(--ls-tab-on-bg\)/,
  );
  assert.match(body(`${FRAME} .ls-ac-chip[aria-pressed='true']`), /color:\s*var\(--ls-tab-on-fg\)/);
  assert.match(
    body(`${FRAME} .ls-subnav a[aria-current='page']`),
    /background:\s*var\(--ls-tab-on-bg\)/,
  );
  for (const hover of [
    '.ls-site-nav a:hover:not([aria-current])',
    ".ls-ac-chip[aria-pressed='false']:hover",
    '.ls-subnav a:hover:not([aria-current])',
    ".ls-sl-chips .ls-pills a:not([aria-current='true']):hover",
  ]) {
    assert.ok(flat.includes(`${hover} {`), `${hover}`);
  }
  // a keyboard ring that is its own, whatever the state
  for (const ring of [
    '.ls-site-nav a:focus-visible',
    '.ls-ac-chip:focus-visible',
    '.ls-subnav a:focus-visible',
    '.ls-sl-chips .ls-pills a:focus-visible',
  ]) {
    assert.match(body(`${FRAME} ${ring}`), /outline:\s*2px solid var\(--ls-focus\)/, ring);
  }
});

test('the header menu draws no underline layer; the services chips make no stacking context of their own, so the words rise above the burgundy mark', () => {
  assert.match(body(`${FRAME} .ls-site-nav a::before`), /display:\s*none/);
  assert.match(body(`${FRAME} .ls-subnav a::before`), /display:\s*none/);
  assert.match(body(`${FRAME} .ls-sl-chips .ls-pills a`), /isolation:\s*auto/);
  assert.match(body(`${FRAME} .ls-sl-chips .ls-pills a .ls-chip-label`), /z-index:\s*2/);
  assert.match(
    body(`${FRAME} .ls-sl-chips .ls-rail[data-mark='on'] .ls-pills-mark`),
    /z-index:\s*1/,
  );
  assert.match(
    body(`${FRAME} .ls-sl-chips .ls-pills a[aria-current='true']`),
    // Old: the base duration (240 ms) and curve. New (Owner, 2026-10-26: 250 to 300 ms for every state): the state duration (280 ms); the delay that waits for the mark is unchanged.
    /color var\(--ls-dur-state\) var\(--ls-ease-state\) calc\(var\(--ls-dur-glide\) \* 0\.6\)/,
    'the words turn white once the mark is mostly under them',
  );
});

// Migration (Owner, 2026-11-02): the header's "Đặt lịch" button left the bar (booking is a stand-alone page with its entries on the pages and in the hamburger's panel), so its own rules (outline at rest, burgundy fill on hover,
// press dip) are gone from the stylesheet; the test now pins that no rule for it is left. The standard filled button (`.ls-btn-primary`) keeps its own hover and press.
test('the header has no "Đặt lịch" rules left: the button left the bar', () => {
  assert.doesNotMatch(flat, /\.ls-site-header \.ls-site-cta/);
});

test("product card: the service card's hover, read on the list item (which never moves); the picture, not the placeholder, grows; the old zoom of the card is gone", () => {
  assert.match(
    body(`${FRAME} li:hover > .ls-pcard`),
    /transform:\s*translateY\(calc\(var\(--ls-svc-lift\) \* -1\)\)/,
  );
  assert.match(
    body(`${FRAME} li:hover > .ls-pcard`),
    /border-color:\s*color-mix\(in srgb, var\(--ls-brand-fill\) 24%, white\)/,
  );
  assert.match(
    body(`${FRAME} li:hover > .ls-pcard .ls-pcard-media img`),
    /transform:\s*scale\(var\(--ls-svc-zoom\)\)/,
  );
  // Old: 320 ms (`--ls-dur-slow`) and a 560 ms zoom, and the lift never ran in the list and the related grid (a rule of higher specificity declared a border-colour transition only). New (Owner,
  // 2026-10-25): 400 ms lift and 580 ms zoom (tokens), one declaration of the transition for every product card.
  assert.match(
    body(`${FRAME} .ls-pcard`),
    /transform var\(--ls-dur-card-lift\) var\(--ls-ease-card\)/,
  );
  assert.match(
    body(`${FRAME} .ls-pcard-media img`),
    /transition:\s*transform var\(--ls-dur-card-zoom\) var\(--ls-ease-card\)/,
  );
  assert.doesNotMatch(
    all
      .filter((rule) => /\.ls-pl-grid.*\.ls-pcard$/.test(norm(rule.selector)))
      .map((rule) => rule.body)
      .join('\n'),
    /transition/,
    'the list and related-grid rule declares no transition of its own: it out-ranked the one above',
  );
  assert.equal(tokenValue('--ls-dur-card-lift'), '400ms');
  assert.equal(tokenValue('--ls-dur-card-zoom'), '580ms');
  // a name keeps its colour on hover: neither a card rule nor the bare-link rule recolours it
  assert.doesNotMatch(flat, /\.ls-pcard:hover \.ls-pcard-name a/);
  assert.match(flat, /a:not\(\[class\]\):not\( :is\([^)]*\.ls-pcard-name[^)]*\) a \):hover/);
  assert.doesNotMatch(flat, /\.ls-pcard:hover \.ls-pcard-media img/);
  assert.doesNotMatch(flat, /\.ls-pcard:hover \{/);
  // only a fine pointer: the rules sit inside the hover media query
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.ls-site\[data-ui='v2'\] li:hover > \.ls-pcard \{/,
  );
});

// Owner, 2026-10-30 (header order 9): the two menu entries of the header (not the footer, not the hamburger's panel) are ink at rest; hover and keyboard focus turn the words burgundy and grow a burgundy line under them from the left (the link's own `::before`, scaleX 0 to 1, origin left,
// shrinking back the same way); the current route keeps the words and the full line; no pill, no border, no size change. This replaces, for these two entries only, the pale-pink hover and the burgundy pill of the sixth order and the rule of no line under words.
test('the header menu: ink at rest, burgundy words and a line growing from the left on hover and focus, the same full line for the current route, nothing else about the box moves', () => {
  const nav = `${FRAME} .ls-site-header .ls-site-nav a`;
  assert.match(body(nav), /color:\s*var\(--ls-text\)/);
  assert.match(body(nav), /background:\s*transparent/);
  assert.match(body(nav), /border-color:\s*transparent/);
  assert.match(body(nav), /transition:\s*color var\(--ls-dur-state\)/);
  const line = body(`${nav}::before`);
  assert.match(line, /transform:\s*scaleX\(0\)/);
  assert.match(line, /transform-origin:\s*left center/);
  assert.match(line, /transition:\s*transform var\(--ls-dur-state\)/);
  assert.match(line, /background:\s*var\(--ls-brand-fill\)/);
  assert.match(line, /display:\s*block/);
  assert.match(line, /position:\s*absolute/);
  assert.match(line, /block-size:\s*var\(--ls-px-2\)/);
  assert.ok(flat.includes(`${nav}:hover:not([aria-current])::before { transform: scaleX(1); }`));
  assert.ok(
    flat.includes(`${nav}:focus-visible:not([aria-current])::before { transform: scaleX(1); }`),
  );
  assert.match(body(`${nav}:hover:not([aria-current])`), /color:\s*var\(--ls-brand-fill\)/);
  assert.match(body(`${nav}[aria-current='page']`), /color:\s*var\(--ls-brand-fill\)/);
  assert.match(body(`${nav}[aria-current='page']::before`), /transform:\s*scaleX\(1\)/);
  // Only the header: no rule of this block reaches the footer's links or a text link.
  assert.doesNotMatch(body(nav) + body(`${nav}::before`), /ls-site-footer/);
});

// Owner, 2026-10-30 (header order 7): the hover of a language that is not chosen, of the account trigger and of the round tools beside it is WHITE with a thin burgundy line and burgundy words or icon; the line is transparent at rest so nothing changes size.
test('the header tools: a transparent line at rest and a white hover with a burgundy line and burgundy words; an open account menu looks the same', () => {
  const tools = `${FRAME} .ls-site-header :is(.ls-site-tool, .ls-site-tools .ls-btn-icon:not(.ls-popover .ls-btn-icon))`;
  assert.match(body(tools), /border:\s*1px solid transparent/);
  assert.match(body(tools), /transition:[\s\S]*border-color var\(--ls-dur-state\)/);
  assert.ok(
    flat.includes(
      `${tools}:hover { border-color: var(--ls-brand-fill); background: var(--ls-bg-surface); color: var(--ls-brand-fill);`,
    ),
  );
  assert.match(
    body(`${FRAME} .ls-site-header .ls-site-account .ls-btn-icon[aria-expanded='true']`),
    /border-color:\s*var\(--ls-brand-fill\)[\s\S]*background:\s*var\(--ls-bg-surface\)/,
  );
  // The chosen language stays burgundy with white words.
  const current = body(`${FRAME} .ls-site-header .ls-site-lang-current`);
  assert.match(current, /background:\s*var\(--ls-tab-on-bg\)/);
  assert.match(current, /color:\s*var\(--ls-tab-on-fg\)/);
});

// Owner, 2026-10-30 (header order): the bar shrinks when the page scrolls under it (`data-scrolled`, the glass's own state), and its wordmark with it. The height and the size are a CSS transition on the glass's token (the wrapper moves only transform and opacity;
// scaleY is forbidden); the margin takes back what the height gives up, so the document keeps one height; there is no transition in the quiet window after a load, a route change, Back or Forward, and at a large text size the bar keeps its own height.
test('the header shrinks: the scrolled height and wordmark by tokens, the margin that keeps the document height, no transition in the quiet window, no change at a large text size, no scale', () => {
  const bar = `${FRAME} .ls-site-header`;
  assert.match(tokens, /--ls-site-header-h:\s*4rem;/);
  assert.match(tokens, /--ls-site-header-h-scrolled:\s*3\.25rem;/);
  assert.match(css, /--ls-site-header-h:\s*5rem;/);
  assert.match(css, /--ls-site-header-h-scrolled:\s*4rem;/);
  // Migration (Owner, 2026-11-30, scroll smoothness, choice 1 "co bằng transform"): the 2026-10-30 requirement drew the 300 ms as a CSS transition of the height, the margin and the word's size (a layout on every
  // frame; "scaleY is forbidden"). The requirement that replaced it: the two rest states stay exactly as they were, the change between them is ONE layout, and the 300 ms is drawn by transform on the surface (scaled
  // from its top: a line thinner or thicker in flight is accepted), the word and the leaf controls, removed at the end (`HeaderSurface`, `shrinkStart`). So neither the bar nor the word keeps a transition.
  assert.doesNotMatch(body(bar), /transition/);
  assert.doesNotMatch(body(`${FRAME} .ls-site-brand .ls-logo-text`), /transition/);
  const surface = readFileSync(new URL('header-surface.tsx', import.meta.url), 'utf8');
  assert.match(surface, /shrinkStart\(role, firstBox, node\.getBoundingClientRect\(\)\)/);
  assert.match(surface, /scaleY: start\.scale, transformOrigin: '50% 0%', force3D: false/);
  // An open account menu follows the drawn edge in the tween's own tick (it lagged a frame, up to 5 px, when it followed in its own animation frame).
  assert.match(surface, /onUpdate: edgeMoved/);
  assert.match(
    readFileSync(new URL('popover.tsx', import.meta.url), 'utf8'),
    /edgeBar\?\.addEventListener\(EDGE_MOVE_EVENT, onEdgeMove\)/,
  );
  // 2D only: a 3D transform puts the word on its own whole-pixel layer and it stepped sideways on landing.
  assert.match(
    surface,
    /x: start\.x,\s*y: start\.y,\s*scale: start\.scale,\s*transformOrigin: '50% 50%',\s*force3D: false/,
  );
  const scrolled = body(`${bar}[data-scrolled]`);
  assert.match(scrolled, /height:\s*var\(--ls-site-header-h-scrolled\)/);
  assert.match(
    scrolled,
    /margin-block-end:\s*calc\(var\(--ls-site-header-h\) - var\(--ls-site-header-h-scrolled\)\)/,
  );
  assert.match(
    body(`${bar}[data-scrolled] .ls-site-brand .ls-logo-text`),
    /font-size:\s*var\(--ls-type-wordmark-scrolled\)/,
  );
  assert.ok(
    flat.includes(
      `html[data-text-large] ${bar}, html[data-text-large] ${bar}[data-scrolled] { height: auto; margin-block-end: 0; }`,
    ),
  );
  // The bar itself is never transformed, scaled or filtered (its fixed panels are positioned against it); since 2026-11-30 only its surface layer and leaf parts carry a transform, and only in flight.
  assert.doesNotMatch(body(bar) + body(`${bar}[data-scrolled]`), /transform|scale|filter/);
  // The sticky sidebars stand under the scrolled bar.
  assert.match(
    css,
    /--ls-side-top:\s*calc\(var\(--ls-safe-top\) \+ var\(--ls-site-header-h-scrolled\)/,
  );
});
