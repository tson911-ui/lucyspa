import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// The services list as the Owner's demo draws it (2026-10-24, DESIGN.md 18.5.1 "02-services (the demo)"): the rules that make the tabs, tiles, hero, cards and questions match the demo's measured
// sizes and behave, pinned so they cannot come back unnoticed. Replaces the 2026-10-23/24 pins of the white caption bar, the quiet "Đặt lịch" link beside the arrow and the contained strip
// (old requirement: those; new requirement: the demo's own parts, listed per test below).
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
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

// Width: the demo is 1296 px of content at 1440, the shared container 1200 px. The page keeps the shared container because the shared header sits on it: a wider body leaves the header's edges off the
// page's (defects.py S4, the Step 7 fix). A wider page is one decision for the Owner that must move the header and footer with it, so no rule here sets the head or body wider.
test('services page width: the head and the body keep the shared container (the header lines up with them); only the strip band is full width; both are measured containers', () => {
  assert.doesNotMatch(flat, /\.ls-sl-head[^{]*> \.ls-container \{[^}]*max-inline-size/);
  assert.doesNotMatch(flat, /\.ls-sl-body[^{]*> \.ls-container \{[^}]*max-inline-size/);
  // The head and the body are measured containers (the `cat` rem switches read them).
  assert.match(
    flat,
    /:is\(\.ls-sl-head, \.ls-sl-body, \.ls-pl-body, \.ls-pdp-hero, \.ls-pdp-about, \.ls-pdp-related\) > \.ls-container \{ container: cat \/ inline-size;/,
  );
});

// Migration (Owner, 2026-10-24, sixth order). Old requirement (the demo's tabs): words only, the chosen one burgundy words on a PALE pill behind them, the hover a grey step. Requirement that replaced it:
// the three states of every tab (tokens `--ls-tab-*`): clear with dark words; hover on a chip that is not chosen = pale pink, a thin burgundy line, burgundy words; chosen = a BURGUNDY pill with
// white words, kept until another is chosen and unchanged by a hover; the 1 px line is reserved inside the old size; the gliding mark is kept, under the words. New: those.
test('services tabs: three states (clear, pale pink with a burgundy line on hover, burgundy with white words when chosen), no count; the 1 px line reserved inside the size; the mark glides under the words', () => {
  const tab = body(`${FRAME} .ls-sl-chips .ls-pills a`);
  assert.match(tab, /border:\s*1px solid transparent/);
  assert.match(tab, /background:\s*var\(--ls-tab-bg\)/);
  assert.match(tab, /color:\s*var\(--ls-tab-fg\)/);
  assert.match(
    tab,
    /padding:\s*calc\(var\(--ls-px-12\) - var\(--ls-px-1\)\) calc\(var\(--ls-px-17\) - var\(--ls-px-1\)\)/,
  );
  assert.doesNotMatch(
    tab,
    /z-index/,
    'the chip makes no stacking context: its words rise above the mark by their own z-index',
  );
  assert.match(body(`${FRAME} .ls-sl-chips .ls-pills a .ls-chip-label`), /z-index:\s*2/);
  assert.match(
    body(`${FRAME} .ls-sl-chips .ls-pills a[aria-current='true']`),
    /color:\s*var\(--ls-tab-on-fg\)/,
  );
  assert.match(
    flat,
    /\.ls-sl-chips \.ls-pills a:not\(\[aria-current='true'\]\):hover \{ border-color: var\(--ls-tab-hover-edge\); background: var\(--ls-tab-hover-bg\); color: var\(--ls-tab-hover-fg\);/,
  );
  assert.match(
    body(`${FRAME} .ls-sl-chips .ls-pills a:focus-visible`),
    /outline:\s*2px solid var\(--ls-focus\)/,
    'the ring is its own',
  );
  const mark = body(`${FRAME} .ls-sl-chips .ls-rail[data-mark='on'] .ls-pills-mark`);
  assert.match(mark, /z-index:\s*1/);
  assert.match(mark, /background:\s*var\(--ls-tab-on-bg\)/);
  assert.match(mark, /color:\s*transparent/);
  assert.match(
    body(`${FRAME} .ls-sl-chips .ls-rail[data-mark='on'] .ls-pills-mark[data-glide='true']`),
    /translate var\(--ls-dur-glide\) var\(--ls-ease-premium\)/,
  );
  assert.doesNotMatch(flat, /\.ls-sl-chips[^{]*\.ls-chip-count/, 'no count on a tab');
});

test('services cards: the name link covers the card, no booking link and no time on it, the price at the start and the round arrow at the end, a focused card gets the ring', () => {
  const cover = body(`${FRAME} .ls-sc-link::after`);
  assert.match(cover, /position:\s*absolute/);
  assert.match(cover, /inset:\s*0/);
  assert.match(body(`${FRAME} .ls-sc-card:has(.ls-sc-link:focus-visible)`), /outline:\s*2px solid/);
  assert.match(body(`${FRAME} .ls-sc-link:focus-visible`), /outline:\s*none/);
  // The hover is on the list item, which never moves, so the card lifting away cannot take the pointer off it (no flicker at the bottom edge).
  assert.doesNotMatch(flat, /\.ls-sc-card:hover/);
  assert.match(body(`${FRAME} .ls-sc-card:active`), /transform:\s*scale\(0\.985\)/);
  assert.doesNotMatch(flat, /ls-sc-book|ls-sc-time|ls-sc-act|ls-sc-meta/);
  // The demo's card: 15 px corner, a faint line, the picture inset 8 px with a 10 px corner at 1.8:1, the copy 16/20/23, the price 20 px, the arrow 37 px.
  const card = body(`${FRAME} .ls-sc-card`);
  assert.match(card, /border:\s*1px solid var\(--ls-sl-line\)/);
  assert.match(card, /border-radius:\s*var\(--ls-px-15\)/);
  assert.match(
    body(`${FRAME} .ls-sc-pic`),
    /margin:\s*var\(--ls-card-pic-inset\) var\(--ls-card-pic-inset\) 0/,
  );
  assert.match(body(`${FRAME} .ls-sc-photo`), /aspect-ratio:\s*1\.8/);
  assert.match(
    body(`${FRAME} .ls-sc-copy`),
    /padding:\s*var\(--ls-px-16\) var\(--ls-px-20\) var\(--ls-px-23\)/,
  );
  // Migration (Owner, 2026-10-29, second order): the demo's 20 px price is on the type scale now (the price token, 17 px).
  assert.match(body(`${FRAME} .ls-sc-price`), /font-size:\s*var\(--ls-type-price\)/);
  assert.match(body(`${FRAME} .ls-sc-go`), /inline-size:\s*2\.3125rem/);
  assert.match(body(`${FRAME} .ls-sc-go`), /margin-inline-start:\s*auto/);
});

test('services grid: one column under 27 rem of room, two from there, three from 42.8 rem, four from 56.25 rem for a group of exactly four; the columns follow the container in rem, so large text has fewer', () => {
  assert.match(
    flat,
    /@container cat \(min-width: 27\.0625rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/,
  );
  assert.match(
    flat,
    /@container cat \(min-width: 42\.8125rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-grid \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/,
  );
  assert.match(
    flat,
    /@container cat \(min-width: 56\.25rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-grid\[data-count='4'\] \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/,
  );
  assert.match(body(`${FRAME} .ls-sl-grid`), /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(body(`${FRAME} .ls-sl-grid`), /gap:\s*var\(--ls-px-20\)/);
});

test('services pictures: the head-wash panorama is cropped at 24 % so the guest and the hands stay; the words sit on the tile over the dark fade, in white; the group hero is one fixed frame', () => {
  assert.match(
    body(`${FRAME} :is(.ls-sl-tile, .ls-sl-hero)[data-focus='left'] img`),
    /object-position:\s*24% center/,
  );
  // Old requirement: a white caption bar, never a gradient. New (Owner, 2026-10-24): white words over the picture's own dark fade (the second authorised gradient).
  const words = body(`${FRAME} .ls-sl-tile-text`);
  assert.match(words, /background:\s*linear-gradient\(transparent 40%, var\(--ls-photo-scrim\)\)/);
  assert.match(words, /inset:\s*0/);
  assert.match(words, /justify-content:\s*flex-end/);
  assert.match(words, /padding:\s*var\(--ls-px-22\)/);
  assert.match(body(`${FRAME} .ls-sl-tile`), /color:\s*var\(--ls-on-brand\)/);
  // Old: the ring was the tile's own `outline` (2 px, offset -6 px) plus an inset white shadow. Traced on the production build (2026-10-24, third order): a tile clips its own overflow and that
  // outline was never painted (the computed style said 2 px burgundy; a screenshot, even with a lime outline, showed no ring). Requirement: a visible keyboard focus. New: a pseudo-element
  // draws it, a 2 px burgundy border inset 4 px with a 4 px white band around it (it shows on a pale picture and on a dark one; a border, so forced colours keep it).
  assert.match(body(`${FRAME} .ls-sl-tile:focus-visible`), /outline:\s*none/);
  const ring = body(`${FRAME} .ls-sl-tile:focus-visible::after`);
  assert.match(ring, /position:\s*absolute/);
  assert.match(ring, /inset:\s*var\(--ls-px-4\)/);
  assert.match(ring, /border:\s*var\(--ls-px-2\) solid var\(--ls-focus\)/);
  assert.match(ring, /box-shadow:\s*0 0 0 var\(--ls-px-4\) var\(--ls-on-brand\)/);
  assert.match(ring, /pointer-events:\s*none/);
  // Migration (Owner, 2026-10-24, sixth order, the approved sample "Ảnh bo bốn góc"). Old requirement: a fixed frame of 16.25 rem (20 rem from 45 rem), 1.2 : 1 beside the white panel, the picture meeting the
  // card's edge with square corners. Requirement that replaced it: a white card of 24 px corners, the picture set in by a 12 px band (10 px on a phone) with four 16 px corners, one frame for the four groups:
  // 300 px beside the words and 235 px above them, 1.15 : 1, the picture cover-fitted so its own ratio never sets the height. New: those.
  assert.match(body(`${FRAME} .ls-sl-hero`), /border-radius:\s*1\.5rem/);
  assert.match(body(`${FRAME} .ls-sl-hero[data-picture='true']`), /padding:\s*var\(--ls-px-12\)/);
  assert.match(
    flat,
    /@container cat \(max-width: 29\.25rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-hero\[data-picture='true'\] \{ padding: var\(--ls-px-10\);/,
  );
  const pic = body(`${FRAME} .ls-sl-hero-pic`);
  assert.match(pic, /min-block-size:\s*14\.6875rem/);
  assert.match(pic, /border-radius:\s*var\(--ls-px-16\)/);
  assert.match(pic, /overflow:\s*hidden/);
  assert.match(
    flat,
    /@container cat \(min-width: 29\.3125rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-hero-pic \{ min-block-size: 18\.75rem;/,
  );
  assert.doesNotMatch(flat, /\.ls-sl-hero-pic \{ block-size: 20rem/, 'no third height step');
  assert.match(body(`${FRAME} .ls-sl-hero-photo`), /block-size:\s*100%/);
  assert.match(
    flat,
    /\.ls-sl-hero\[data-picture='true'\] \{ grid-template-columns: minmax\(0, 1\.15fr\) minmax\(0, 1fr\);/,
  );
});

test('services motion: the zoom, lift and arrow answer only a fine pointer, the press on any device, and every duration is a token', () => {
  const hover =
    /@media \(hover: hover\) and \(pointer: fine\) \{[^@]*?\.ls-sc:hover \.ls-sc-card \{[^}]*translateY/.exec(
      flat,
    );
  assert.ok(hover, 'the card lifts only on a fine pointer');
  assert.match(body(`${FRAME} .ls-sl-tile:active`), /transform:\s*scale\(0\.985\)/);
  for (const selector of [
    `${FRAME} .ls-sc-card`,
    `${FRAME} .ls-sc-photo img`,
    `${FRAME} .ls-sl-tile-photo img`,
    `${FRAME} .ls-sl-tile`,
    `${FRAME} .ls-sc-go`,
    `${FRAME} .ls-sl-chips .ls-pills a`,
  ]) {
    const transition = body(selector).match(/transition:[^;]*;/)?.[0] ?? '';
    assert.ok(transition, `${selector} has a transition`);
    assert.doesNotMatch(transition, /\b\d+m?s\b/, `${selector}: durations are tokens`);
    assert.doesNotMatch(transition, /\ball\b/, `${selector}: no transition: all`);
  }
  // The chosen group's blocks settle once after a tab. Old: `ls-line-rise` (from opacity 0). Requirement: the content is never blanked (Owner, 2026-10-24, third order). New: `ls-sl-settle`,
  // the demo's half-visible start; the shared rule is pinned in "group change" below.
  assert.match(
    flat,
    /\.ls-sl-front\[data-enter='true'\] \{ animation: ls-sl-settle var\(--ls-dur-slow\)/,
  );
});

// The four group tiles open on hover like the demo's banner (flex 1 -> 1.3 over about 550 ms), without moving the page; the words sit on the picture and keep one width.
test('services tiles: one row of four equal tiles of one fixed height; the hovered tile opens by flex-grow only for a fine pointer; the words keep one width so they never rewrap', () => {
  assert.match(
    flat,
    /@container cat \(min-width: 29\.3125rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-tiles \{ display: flex; gap: 0; block-size: 17\.5rem;/,
  );
  assert.match(
    flat,
    /@container cat \(min-width: 45rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-tiles \{ block-size: 20rem;/,
  );
  // Below that room: a 2 by 2 block of 25 rem.
  assert.match(body(`${FRAME} .ls-sl-tiles`), /block-size:\s*25rem/);
  assert.match(
    flat,
    /\.ls-sl-tile \{ flex: 1 1 0; transition: flex-grow var\(--ls-dur-reveal-boutique\) var\(--ls-ease-premium\), transform var\(--ls-dur-base\)/,
  );
  assert.match(
    flat,
    /@media \(hover: hover\) and \(pointer: fine\) \{ @container cat \(min-width: 29\.3125rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-tile:hover \{ flex-grow: var\(--ls-tile-grow\);/,
  );
  // The words' width is the narrowest a tile gets while another one is open, so they never rewrap.
  assert.match(
    flat,
    /\.ls-sl-tile-inner \{ inline-size: calc\( ?\(100cqw - 3 \* var\(--ls-px-3\)\) \/ \(3 \+ var\(--ls-tile-grow\)\) - 2 \* var\(--ls-px-22\) ?\);/,
  );
  // a phone has no hover: nothing opens below 29.3 rem and no rule reads :hover outside the fine-pointer query
  assert.doesNotMatch(flat, /@media \(max-width[^{]*\{[^@]*\.ls-sl-tile:hover/);
});

test('services motion switches: the opening, the lift and the zoom are zero with reduced motion, data saver and the effects switch', () => {
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \{ --ls-tile-grow: 1; --ls-svc-lift: 0px; --ls-svc-zoom: 1; --ls-svc-zoom-tile: 1; --ls-svc-nudge: 0px; \}/,
  );
  // Old requirement: lift 2 px, zoom 1.03. New (the demo's own numbers): lift 5 px, cards 1.035, tiles 1.025, arrow 2 px.
  assert.match(
    flat,
    /@media \(prefers-reduced-motion: no-preference\) \{ \.ls-site\[data-ui='v2'\] \{[^}]*--ls-tile-grow: 1\.3; --ls-svc-lift: 5px; --ls-svc-zoom: 1\.035; --ls-svc-zoom-tile: 1\.025; --ls-svc-nudge: 2px;/,
  );
  assert.match(
    flat,
    /html\[data-ls-fx='off'\] \.ls-site\[data-ui='v2'\] \{[^}]*--ls-tile-grow: 1; --ls-svc-lift: 0px; --ls-svc-zoom: 1; --ls-svc-zoom-tile: 1; --ls-svc-nudge: 0px;/,
  );
  // the distances are read from those variables, never written as numbers
  assert.match(
    flat,
    /\.ls-sc:hover \.ls-sc-card \{[^}]*translateY\(calc\(var\(--ls-svc-lift\) \* -1\)\)/,
  );
  assert.match(flat, /\.ls-sc:hover \.ls-sc-photo img \{ transform: scale\(var\(--ls-svc-zoom\)\)/);
  assert.match(
    flat,
    /\.ls-sl-tile:hover \.ls-sl-tile-photo img \{ transform: scale\(var\(--ls-svc-zoom-tile\)\)/,
  );
  assert.match(flat, /\.ls-sc:hover \.ls-sc-go \{[^}]*translateX\(var\(--ls-svc-nudge\)\)/);
  assert.match(
    flat,
    /\.ls-sl-tile:hover \.ls-sl-tile-name svg \{ translate: var\(--ls-arrow-nudge\) 0;/,
  );
  // Old: with motion off the hover stayed readable as an underlined group name. Requirement that replaced it: nothing in a tile is ever underlined (Owner, 2026-10-24, third order; pinned in
  // "group tiles: no underline"). New: no such rule; the keyboard's ring is the focus cue, and a mouse hover with motion off shows no change, as in the demo.
  assert.doesNotMatch(flat, /\.ls-sl-tile-name span \{[^}]*text-decoration/);
});

test('services strip and questions: the strip is the whole width with the words on the picture; "Tất cả" has the compact left questions, a group page the centred ones; a row is a white bar with a plus', () => {
  const strip = body(`${FRAME} .ls-sl-strip`);
  assert.match(strip, /min-block-size:\s*15\.3125rem/);
  assert.match(strip, /padding:\s*var\(--ls-px-45\) var\(--ls-px-25\)/);
  assert.match(body(`${FRAME} .ls-sl-strip-band > .ls-container`), /max-inline-size:\s*none/);
  assert.match(body(`${FRAME} .ls-sl-strip-text`), /max-inline-size:\s*55%/);
  // The near-white panel is for a phone only (inside the 32.5 rem media query): the desktop rule has no background.
  assert.doesNotMatch(
    all.find((rule) => norm(rule.selector) === `${FRAME} .ls-sl-strip-text`)?.body ?? 'x',
    /background/,
  );
  assert.match(
    flat,
    /@media \(max-width: 32\.5rem\) \{[^@]*\.ls-sl-strip-text \{[^}]*background: color-mix\(in srgb, var\(--ls-bg-surface\)/,
  );
  assert.match(
    body(`${FRAME} .ls-sl-faq[data-layout='group'] .ls-accordion`),
    /max-inline-size:\s*62\.5rem/,
  );
  assert.match(body(`${FRAME} .ls-sl-faq[data-layout='group']`), /text-align:\s*center/);
  // Migration (Owner, 2026-10-30, seventh pasted message): the frame (curve, fill, border) is the ITEM's, set by the variables of the shared accordion rule; the services FAQ only gives its 12 px curve. Old: `border-radius: var(--ls-px-12)` and `overflow: hidden` on the item.
  assert.match(
    body(`${FRAME} .ls-sl-faq .ls-accordion-item`),
    /--ls-acc-radius:\s*var\(--ls-px-12\)/,
  );
  assert.doesNotMatch(body(`${FRAME} .ls-sl-faq .ls-accordion-item`), /overflow/);
  // The trigger is the item's height less the item's two 1 px borders: 4.9125rem + 2 px = the 80.6 px row (old pin: trigger 4.5375rem inside an item padded 4 px).
  assert.match(body(`${FRAME} .ls-sl-faq .ls-accordion-trigger`), /min-height:\s*4\.9125rem/);
  assert.doesNotMatch(body(`${FRAME} .ls-sl-faq .ls-accordion-trigger`), /border/);
  // Migration (Owner, 2026-10-30, seventh pasted message): the plus at the end of the row becomes a MINUS when the row opens (the upright stroke shrinks away), no longer a cross. Old: `transform: rotate(45deg)` on the svg.
  assert.match(body(`${FRAME} .ls-accordion-plus`), /color:\s*var\(--ls-brand-fill\)/);
  assert.match(
    body(`${FRAME} .ls-accordion-trigger[aria-expanded='true'] .ls-accordion-plus-v`),
    /transform:\s*scaleY\(0\)/,
  );
  assert.doesNotMatch(flat, /rotate\(45deg\)/);
  assert.match(body(`${FRAME} .ls-sl-faq-link`), /min-height:\s*var\(--ls-control-h\)/);
  assert.doesNotMatch(flat, /ls-sl-editorial|ls-sl-ed-|ls-sd-rel-pic/);
  assert.doesNotMatch(
    flat,
    /\.ls-(sc-pic|sl-tile|sl-hero-pic|sl-strip)[^{]*\.ls-illus-tag/,
    'no services rule for the illustration label',
  );
});

test('services count: the status line is read on every change and drawn only for a search or a group page', () => {
  const quiet = body(`${FRAME} .ls-sl-total[data-quiet='true']`);
  assert.match(quiet, /clip-path:\s*inset\(50%\)/);
  assert.match(quiet, /position:\s*absolute/);
});

// Owner, 2026-10-24 (third order). Old: hovering or focusing a group tile underlined the group's name (a hover cue for when motion is off). Requirement that replaced it: nothing in a tile is
// ever underlined, in rest, hover, press or focus. New: the tile is `text-decoration: none`, and no rule sets a decoration on the tile or anything inside it.
test('group tiles: no underline in any state (the tile itself, its name, its sentence, its arrow)', () => {
  assert.match(body(`${FRAME} .ls-sl-tile`), /text-decoration:\s*none/);
  const underlined = all.filter(
    (rule) =>
      /\.ls-sl-tile(?![\w-])/.test(rule.selector) &&
      /text-decoration(-line)?:\s*(?!none)[^;]*(underline|overline|line-through)/.test(rule.body),
  );
  assert.deepEqual(
    underlined.map((rule) => norm(rule.selector)),
    [],
    'a rule that decorates the tile text',
  );
  assert.doesNotMatch(
    flat,
    /\.ls-sl-tile[^{]*(::after|::before)[^{]*\{[^}]*border-(bottom|block-end)/,
    'no hand-drawn underline on a tile',
  );
});

// Owner, 2026-10-24 (third order). Old: the blocks that arrive after a chip was chosen rose in from opacity 0 (`ls-line-rise`), so every choice blanked the whole content for a frame and brought
// it back (traced on the production build: 17 to 21 frames below full opacity, minimum 0). Requirement that replaced it: the content changes softly, as the Owner's demo does it, and is never
// hidden and shown again. New: the settle starts half-way visible (the demo's own 0.5), so the content is never invisible.
test('group change: the arriving blocks settle in from half opacity, never from nothing', () => {
  const keyframes = /@keyframes ls-sl-settle \{\s*from \{([^}]*)\}/.exec(stripped);
  assert.ok(keyframes, 'the settle keyframes exist');
  const start = keyframes?.[1] ?? '';
  // The start is read from tokens: half visible and 7 px low while motion is on, in place with reduced motion, data saver and the effects switch. Traced: with only the duration token at 0 the
  // browser still ran a 1e-5 s animation and its first frame showed the start (0.5 and 7 px) for a frame or two, so those users saw a flicker; the start itself is now nothing.
  assert.match(start, /opacity:\s*var\(--ls-settle-opacity\)/);
  assert.match(start, /translate:\s*0 var\(--ls-settle-shift\)/);
  assert.doesNotMatch(start, /opacity:\s*0;/);
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \{ --ls-settle-opacity: 1; --ls-settle-shift: 0px; \}/,
    'at rest (no motion) the start is the place itself',
  );
  assert.match(
    flat,
    /@media \(prefers-reduced-motion: no-preference\) \{ \.ls-site\[data-ui='v2'\] \{ --ls-settle-opacity: 0\.5; --ls-settle-shift: var\(--ls-px-7\); \} \}/,
  );
  assert.match(
    flat,
    /html\[data-ls-fx='off'\] \.ls-site\[data-ui='v2'\] \{ --ls-settle-opacity: 1; --ls-settle-shift: 0px; \}/,
  );
  for (const selector of [
    `${FRAME} .ls-sl-group[data-enter='true']`,
    `${FRAME} .ls-sl-front[data-enter='true']`,
  ]) {
    const animation =
      all.find((rule) => norm(rule.selector).includes(selector) && /animation:/.test(rule.body))
        ?.body ?? '';
    // Fill `both` with the end written out (the demo's way): with `backwards` the block's layer is dropped when the move ends and all its text is repainted about 40 ms later (traced
    // frame by frame: 4 500 to 9 000 pixels of text edges changing after the move had stopped).
    assert.match(
      animation,
      /animation:\s*ls-sl-settle var\(--ls-dur-slow\) var\(--ls-ease-out\) both/,
    );
    assert.doesNotMatch(animation, /ls-line-rise|backwards/);
  }
  assert.match(
    stripped,
    /@keyframes ls-sl-settle \{[^@]*to \{\s*opacity:\s*1;\s*translate:\s*0 0;/,
    'the end is written out so the fill holds it',
  );
});

// Owner, 2026-10-24 (tile rows). Old: a tile's sentence and name were flex children pushed to the bottom, so one long sentence ("Chăm sóc da") or a name that wrapped moved that tile's first line and
// its arrow off the line of the other three. Requirement that replaced it: the four tiles share their rows, the sentence area and the name row as tall as the longest content needs at that width,
// the arrow on the name's first line, the words never cut, shrunk or broken, and the hover never rewrapping them. New: both areas are grids that hold an invisible twin of every sentence / name of
// the four (not just the longest string: the tallest depends on the width) in the same cell as the real words, the arrow sits on the first line by the line height, and the stacked layout has no reserve.
test("group tiles: the sentence area and the name row are as tall as the tallest content, the arrow stands on the name's first line", () => {
  const area = body(`${FRAME} :is(.ls-sl-tile-tag, .ls-sl-tile-name)`);
  assert.match(area, /display:\s*grid/);
  assert.match(area, /grid-template-columns:\s*minmax\(0, 1fr\)/);
  const reserve = body(`${FRAME} .ls-sl-tile-reserve`);
  assert.match(reserve, /grid-area:\s*1 \/ 1/);
  assert.match(reserve, /visibility:\s*hidden/);
  assert.match(body(`${FRAME} .ls-sl-tile-tag > span`), /grid-area:\s*1 \/ 1/);
  // the name's twins wrap in the room the real name has (the inner width less the arrow and its gap); the row is one flex line whose arrow follows the first line
  assert.match(
    body(`${FRAME} .ls-sl-tile-name > .ls-sl-tile-reserve`),
    /padding-inline-end:\s*calc\(var\(--ls-px-14\) \+ var\(--ls-px-4\)\)/,
  );
  const row = body(`${FRAME} .ls-sl-tile-row`);
  assert.match(row, /display:\s*flex/);
  assert.match(row, /align-items:\s*flex-start/);
  assert.match(
    body(`${FRAME} .ls-sl-tile-row svg`),
    /margin-block-start:\s*calc\(\(1lh - var\(--ls-px-14\)\) \/ 2\)/,
  );
  // no size, clip or ellipsis is used to make the words fit
  assert.doesNotMatch(
    flat,
    /\.ls-sl-tile-(tag|name|row)[^{]*\{[^}]*(text-overflow|line-clamp|-webkit-line-clamp|word-break:\s*break-all)/,
  );
  // the stacked layout (large text) has nothing to line up: no reserve
  assert.match(
    flat,
    /@container cat \(max-width: 16rem\) \{[^@]*\.ls-sl-tile-reserve \{ display: none;/,
  );
});
