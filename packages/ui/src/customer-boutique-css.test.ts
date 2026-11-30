import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules, selectors } from './css-rules-test-helper';

// customer-boutique.css (DESIGN.md 18, Owner 2026-10-20): the customer redesign sheet. It must not leak into the staff shells (which also carry
// data-ui='v2'), use tokens only, and keep the contracts of DESIGN.md 18.2 and MOTION_SPEC.md 2 and 3 that the home page depends on.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const tokensCss = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';
const FRAME = ".ls-site[data-ui='v2']";

test('customer-boutique.css: every selector sits under the customer frame, tokens only, no gradient or !important', () => {
  assert.ok(all.length > 40, `rules found: ${all.length}`);
  const loose = all.flatMap((rule) =>
    selectors(rule.selector)
      .map((part) => part.replace(/\s+/g, ' '))
      .filter(
        (part) =>
          !part.startsWith(FRAME) &&
          !part.startsWith(`html[data-ls-motion='reduced'] ${FRAME}`) &&
          !part.startsWith(`html[data-ls-fx='off'] ${FRAME}`) &&
          // The large-text rules (html[data-text-large], set by HeaderFit) still sit under the customer frame, so the staff shells stay untouched.
          !part.startsWith(`html[data-text-large] ${FRAME}`),
      ),
  );
  assert.deepEqual(
    loose,
    [],
    'a selector outside the customer frame would change the staff screens',
  );
  assert.doesNotMatch(stripped, /#[0-9a-f]{3,8}\b/i, 'no hex color');
  assert.doesNotMatch(stripped, /\b(?:rgb|rgba|hsl|hsla)\(/i, 'no color function');
  // No gradient, with ONE Owner-authorised exception (2026-10-21): the mask that fades the near edge of the 09 picture into the page (the PNG draws
  // it). It is allowed on that selector and only as a mask-image; any other gradient, or a gradient used as a background, still fails.
  // Migration (Owner, 2026-10-24, the services demo): the second authorised gradient. Old requirement: no gradient but the 09 fade, and the words over a services tile sat on a white caption bar.
  // New requirement: the demo draws the words directly on the picture over a dark fade from 40 % down (`docs/redesign/lucy-services-demo.html`), and the Owner asked for exactly that ("chữ trắng đặt trực
  // tiếp trên ảnh với lớp phủ đảm bảo đọc được"). It is allowed on that one selector, as a background whose only colour is the `--ls-photo-scrim` token; any other gradient still fails.
  const gradients = all.filter((rule) => /gradient\(/.test(rule.body));
  assert.deepEqual(
    gradients.map((rule) => rule.selector.replace(/\s+/g, ' ')),
    [`${FRAME} .ls-sl-tile-text`, `${FRAME} .ls-au[data-backdrop='end'] .ls-au-backdrop`],
    'no gradient except the 09 picture fade and the services tile fade',
  );
  assert.match(
    gradients[0]!.body,
    /background:\s*linear-gradient\(transparent 40%, var\(--ls-photo-scrim\)\);/,
    'the tile fade is transparent to the scrim token, nothing else',
  );
  assert.doesNotMatch(
    gradients[1]!.body.replace(/(?:-webkit-)?mask-image:[^;]*;/g, ''),
    /gradient\(/,
    'the one gradient is a mask-image, never a background',
  );
  assert.match(
    gradients[1]!.body,
    /mask-image:\s*linear-gradient\(to right, transparent, black \d+%\)/,
  );
  assert.doesNotMatch(stripped, /!important/, 'no !important');
  // Step 7 (A4): no smooth scroll on the root. It made the scroll a keyboard focus causes smooth too, and a quick Enter after Tab on the table of contents landed 500 px past the section;
  // the glide is done by InfoTocSpy for a mouse or a tap only. (This replaces the Step 6 allowance for `html:has(<frame> .ls-info-toc)`, which is gone from the sheet and from this test.)
  assert.doesNotMatch(
    stripped,
    /scroll-behavior:\s*smooth/,
    'no smooth scrolling on a customer page by CSS',
  );
  // A shadow is allowed only as a focus ring (a clipped frame has no room for an outside ring).
  // Migration (Owner, 2026-10-29, the header surface, DESIGN.md 18.4): the old requirement allowed no shadow on the customer site but a focus ring. The new one adds ONE, the "light depth" of the scrolled header: the
  // white glass layer behind the bar draws `--ls-header-surface-depth` (a short, very soft shadow that fades in and out with the glass). It is allowed on that layer, by that token, and nowhere else.
  // Migration (Owner, 2026-10-30, fifth pasted message: "BỎ TOÀN BỘ BLUR/GLOW TRONG AUTH"): the third and fourth orders had allowed the auth card's shadow and its glow companions (the fields, the submit). All of them are withdrawn: the auth block draws no
  // shadow at all (no `--ls-shadow-auth`, no `--ls-glow-*`, no danger-tinted halo); the header's glass depth is the one decorative shadow left, by its token, on its layer. The focus ring stays an outline.
  // Migration (Owner, 2026-11-01, "SỬA NỀN AUTOFILL CỦA INPUT AUTH"): a browser paints its pale blue behind an autofilled input in an important user-agent rule that no author `background` can beat, so the one way to keep
  // a filled field one white box (without a long transition that delays the colour) is a fill painted over it: an INSET box-shadow with no blur and a huge spread in the field's OWN colour variable, on the autofill states
  // only. It draws nothing a person sees as a shadow (no blur, no offset, no colour of its own). The requirement above still holds for every other selector: it is the one allowed shadow, by that exact value, on those states.
  const AUTOFILL_FILL = '0 0 0 100rem var(--ls-bg-field) inset';
  const HEADER_GLASS = `${FRAME} .ls-site-header-surface > [data-layer='glass']`;
  for (const rule of all) {
    for (const match of rule.body.matchAll(/box-shadow:\s*([^;]+);/g)) {
      const selector = rule.selector.replace(/\s+/g, ' ');
      assert.ok(
        /:focus-visible/.test(rule.selector) ||
          match[1]!.trim() === 'none' ||
          (/:autofill/.test(selector) && match[1]!.trim() === AUTOFILL_FILL) ||
          (selector === HEADER_GLASS && match[1]!.trim() === 'var(--ls-header-surface-depth)'),
        `${rule.selector} draws a shadow`,
      );
      assert.ok(
        !/\.ls-sw-|\.ls-au-/.test(rule.selector) ||
          match[1]!.trim() === 'none' ||
          /:focus-visible/.test(rule.selector),
        `${rule.selector}: the auth block draws no shadow or glow`,
      );
    }
    for (const match of rule.body.matchAll(/(?:margin|padding|gap)[\w-]*:\s*([^;]+);/g)) {
      const value = match[1]!.replace(/var\([^)]*\)/g, 'var');
      assert.doesNotMatch(value, /(?:^|[\s(,+\-*/])-?\d*\.?\d+(?:px|rem|em)\b/, rule.selector);
    }
  }
});

// Migration (Owner, 2026-10-21, the new header, DESIGN.md 18.4): the old assertion pinned a header that is the page colour at the top and white glass with a hairline once scrolled. The requirement
// that replaced it: the bar is ALWAYS the white surface (site.css, no scrolled state), laid out in three zones with the wordmark in the exact middle; the current menu entry keeps its burgundy
// underline. The announcement bar above it is the brand fill with the on-brand (white) text, in the normal flow, with all messages in one cell so it never changes height.
// Migration (Owner, 2026-10-24, sixth order): the 2026-10-21 requirement kept a burgundy 2 px underline under the current menu entry. The requirement that replaced it: the current route is a burgundy
// pill with white words (tokens `--ls-tab-*`), the underline is gone, a hover on an entry that is not current is pale pink with a thin burgundy line, and the 1 px line is reserved inside the old size.
// Migration (Owner, 2026-10-29, the header surface, DESIGN.md 18.4): the 2026-10-21 requirement was a bar that is always white, with no scrolled state. The requirement that replaced it: two states of the surface,
// flat on the page colour at the top and white glass (white at a share of its opacity, blurred, with a hairline and a soft depth) once the page has scrolled under the bar, as two layers behind the row that are
// shown by `data-scrolled` on the bar; the bar itself never gets a filter, transform or backdrop-filter, the old ::before is not drawn, a bar that stopped sticking stays flat, and the fallbacks are solid.
test('the header: three zones with the wordmark in the exact middle, the current page is a burgundy pill with white words (no underline); two surface states (flat, white glass) on two layers behind the row', () => {
  const row = body(`${FRAME} .ls-site-header .ls-site-header-row`);
  assert.match(row, /grid-template-columns:\s*minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  assert.match(body(`${FRAME} .ls-site-header .ls-site-brand`), /justify-self:\s*center/);
  assert.match(body(`${FRAME} .ls-site-header .ls-site-endzone`), /justify-self:\s*end/);
  const layers = `${FRAME} .ls-site-header-surface > [data-layer`;
  assert.match(
    body(`${FRAME} .ls-site-header::before`),
    /content:\s*none/,
    'the old surface is not drawn',
  );
  assert.match(body(`${FRAME} .ls-site-header-surface`), /z-index:\s*-1/);
  assert.match(body(`${FRAME} .ls-site-header-surface`), /pointer-events:\s*none/);
  assert.match(body(`${layers}='flat']`), /background:\s*var\(--ls-bg-page\)/);
  const glass = body(`${layers}='glass']`);
  assert.match(glass, /opacity:\s*0/);
  assert.match(glass, /border-bottom:\s*1px solid var\(--ls-border\)/);
  assert.match(
    css,
    /@supports \(backdrop-filter: blur\(1px\)\)[^{]*\{\s*\.ls-site\[data-ui='v2'\] \.ls-site-header-surface > \[data-layer='glass'\] \{[^}]*color-mix\(\s*in srgb,\s*var\(--ls-bg-surface\) var\(--ls-header-surface-glass\),\s*transparent\s*\)[^}]*backdrop-filter: blur\(var\(--ls-header-surface-blur\)\)/,
    'the glass is translucent white with a blur only where the browser can blur',
  );
  assert.match(glass, /var\(--ls-header-surface-fallback\)/, 'near-opaque white without the blur');
  assert.match(
    body(
      `${FRAME} .ls-site-header[data-scrolled='true'] .ls-site-header-surface > [data-layer='flat']`,
    ),
    /opacity:\s*0/,
  );
  assert.match(
    body(
      `${FRAME} .ls-site-header[data-scrolled='true'] .ls-site-header-surface > [data-layer='glass']`,
    ),
    /opacity:\s*1/,
  );
  assert.match(
    body(
      `${FRAME} .ls-site-header[data-fit='static'] .ls-site-header-surface > [data-layer='glass']`,
    ),
    /opacity:\s*0/,
    'a bar that scrolls away with the page stays flat',
  );
  assert.match(
    css,
    /@media \(prefers-reduced-transparency: reduce\) \{[^@]*background: var\(--ls-bg-surface\);[^@]*backdrop-filter: none/,
  );
  assert.match(
    css,
    /@media \(forced-colors: active\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-site-header-surface/,
  );
  // Where CSS scroll-state exists, the bar's own "stuck" state shows the glass in the very frame it sticks, until the controller (which marks the bar `data-surface='js'`) takes over: the restored scroll of a
  // reload is applied after the frame's scripts and its scroll event comes a frame later, so no script could be that early (painted frames of 8 reloads: 0 wrong).
  assert.match(
    css,
    /@supports \(container-type: scroll-state\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-site-header \{\s*container-type: scroll-state;/,
  );
  assert.match(
    css.replace(/\s+/g, ' '),
    /@container scroll-state\(stuck: top\) \{ \.ls-site\[data-ui='v2'\] \.ls-site-header:not\(\[data-surface='js'\]\) \.ls-site-header-surface > \[data-layer='flat'\] \{ opacity: 0;/,
  );
  assert.match(
    readFileSync(new URL('header-surface.tsx', import.meta.url), 'utf8'),
    /setAttribute\('data-surface', 'js'\)/,
  );
  // Nothing that would make the bar a containing block for its fixed panels or draw it in its own layer: the glass's blur is on the layer, never on the bar.
  assert.doesNotMatch(
    body(`${FRAME} .ls-site-header`) + body(`${FRAME} .ls-site-header[data-scrolled='true']`),
    /backdrop-filter|filter|transform|will-change|opacity/,
  );
  const current = body(`${FRAME} .ls-site-nav a[aria-current='page']`);
  assert.match(current, /background:\s*var\(--ls-tab-on-bg\)/);
  assert.match(current, /color:\s*var\(--ls-tab-on-fg\)/);
  assert.match(
    body(`${FRAME} .ls-site-nav a::before`),
    /display:\s*none/,
    'the old underline layer is not drawn',
  );
  const entry = body(`${FRAME} .ls-site-nav a`);
  assert.match(entry, /border:\s*1px solid transparent/, 'the line is reserved');
  assert.match(
    entry,
    /padding-inline:\s*calc\(var\(--ls-px-14\) - var\(--ls-px-1\)\)/,
    'inside the old size',
  );
  assert.match(
    css,
    /\.ls-site-nav a:hover:not\(\[aria-current\]\) \{[^}]*border-color: var\(--ls-tab-hover-edge\);[^}]*background: var\(--ls-tab-hover-bg\);[^}]*color: var\(--ls-tab-hover-fg\)/,
  );
});

test('the announcement bar: brand fill and on-brand text in the flow (never sticky), all messages in one grid cell, the active one fades in, controls are 44 px', () => {
  const bar = body(`${FRAME} .ls-announce`);
  assert.match(bar, /background:\s*var\(--ls-brand-fill\)/);
  assert.match(bar, /color:\s*var\(--ls-on-brand\)/);
  assert.doesNotMatch(bar, /position:\s*(sticky|fixed)/);
  assert.match(body(`${FRAME} .ls-announce-item`), /grid-area:\s*1 \/ 1/);
  assert.match(body(`${FRAME} .ls-announce-item`), /opacity:\s*0/);
  assert.match(body(`${FRAME} .ls-announce-item[data-active='true']`), /opacity:\s*1/);
  assert.match(body(`${FRAME} .ls-announce-item`), /var\(--ls-dur-crossfade\)/);
  const control = body(`${FRAME} .ls-announce-ctl`);
  assert.match(control, /inline-size:\s*var\(--ls-control-h\)/);
  assert.match(control, /block-size:\s*var\(--ls-control-h\)/);
});

// Owner, 2026-10-21: hover, pressed and keyboard focus of the bar's controls and links are clearly stronger than rest; the printed pick-up ticket is the ticket only.
test('the announcement bar answers the pointer and the keyboard: hover 24 %, pressed 36 %, a white focus ring, a pressed link dims', () => {
  assert.match(
    css,
    /\.ls-announce-ctl:hover \{\s*background: color-mix\(in srgb, var\(--ls-on-brand\) 24%, transparent\)/,
  );
  assert.match(body(`${FRAME} .ls-announce-ctl:active`), /var\(--ls-on-brand\) 36%/);
  assert.match(
    css,
    /\.ls-announce-ctl:focus-visible \{\s*outline: 2px solid var\(--ls-on-brand\);\s*outline-offset: -4px;/,
  );
  assert.match(body(`${FRAME} .ls-announce-item a:active`), /opacity:\s*0\.8/);
});

// Owner, 2026-10-21 (DESIGN.md 18.5.5): small cues that answer a confirmed result, once, from the motion tokens.
test('cart feedback: the badge pops over the pop token, a confirmed total glows over the flash token, a returning line rises, the placeholder waits then fades, the header CTA sweeps once on a fine pointer', () => {
  assert.match(
    body(`${FRAME} .ls-site-cart .ls-bell-count[data-bump='true']`),
    /animation:\s*ls-badge-pop var\(--ls-dur-pop\)/,
  );
  assert.match(
    body(`${FRAME} .ls-flash[data-flash='true']`),
    /animation:\s*ls-flash var\(--ls-dur-flash\)/,
  );
  assert.match(
    body(`${FRAME} .ls-sh-line[data-enter='true']`),
    /animation:\s*ls-line-rise var\(--ls-dur-slow\)/,
  );
  assert.match(
    body(`${FRAME} .ls-sh-skel .ls-sh-card`),
    /animation:\s*ls-fade-in var\(--ls-dur-slow\) var\(--ls-ease-out\) var\(--ls-dur-fast\) backwards/,
  );
  // Migration (Owner, 2026-10-22, group 1): the old assertion pinned the band to the header button only, with the brand tint written in its rule. The requirement that replaced it: every
  // "Đặt lịch" button (the header's and `.ls-cta-sheen`) shares one band, the colour comes from `--ls-sheen-band` (brand tint on an outline button, white on the filled one, or it
  // would not show), the band never takes the pointer, and it crosses once over the sheen token on a fine pointer, by hover or keyboard focus.
  // Migration (Owner, 2026-10-26, "all burgundy buttons"): the band is also the filled variant's own (`.ls-btn-primary`), so the sign-in, registration, "Ghé Lucy Spa", the call buttons and the rest have the
  // hover of the home's "Xem dịch vụ"; a disabled or busy primary has none.
  // Migration (Owner, 2026-11-02): the header's "Đặt lịch" button left the bar, so its selector is gone from the shared band's rules (the band is the sheen class's and the primary variant's).
  const band = body(`${FRAME} .ls-cta-sheen::after, ${FRAME} .ls-btn-primary::after`);
  assert.match(band, /pointer-events:\s*none/, 'the band never takes the pointer');
  assert.match(band, /background:\s*var\(--ls-sheen-band\)/);
  assert.match(
    body(`${FRAME} .ls-cta-sheen, ${FRAME} .ls-btn-primary`),
    /--ls-sheen-band:\s*color-mix\(in srgb, var\(--ls-brand-fill\) 14%, transparent\)/,
  );
  assert.match(
    body(`${FRAME} .ls-cta-sheen.ls-btn-primary, ${FRAME} .ls-btn-primary`),
    /--ls-sheen-band:\s*color-mix\(in srgb, var\(--ls-on-brand\) 22%, transparent\)/,
  );
  assert.match(
    css.replace(/\s+/g, ' '),
    /@media \(hover: hover\) and \(pointer: fine\) \{ \.ls-site\[data-ui='v2'\] \.ls-cta-sheen:hover::after,[\s\S]*?\.ls-btn-primary:focus-visible:not\( ?:disabled, \[aria-disabled='true'\], \[aria-busy='true'\] ?\)::after \{ translate: 400% 0; transition: translate var\(--ls-dur-sheen\)/,
  );
  assert.match(
    body(
      `${FRAME} .ls-btn-primary:is(:disabled, [aria-disabled='true'], [aria-busy='true'])::after`,
    ),
    /display:\s*none/,
    'a disabled or busy primary has no band',
  );
  // Nothing loops: no infinite animation among the new cues.
  assert.doesNotMatch(css.slice(css.indexOf('Interaction: cart feedback')), /infinite/);
});

// Owner, 2026-10-22: the header carries the wordmark alone. The old rules hung the L mark off the text and hid it below 480 px; nothing of that may come back, and the text shows at every width.
test('the header wordmark is text alone at every width: no hanging L mark rule, no width at which the text is hidden', () => {
  assert.doesNotMatch(css, /\.ls-site-brand \.ls-logo-link > :first-child/);
  assert.doesNotMatch(css, /\.ls-site-brand \.ls-logo-mark/);
  assert.match(body(`${FRAME} .ls-site-brand .ls-logo-text`), /display:\s*inline/);
  const link = body(`${FRAME} .ls-site-brand .ls-logo-link`);
  assert.match(link, /min-inline-size:\s*var\(--ls-control-h\)/);
  assert.match(link, /min-block-size:\s*var\(--ls-control-h\)/);
  // Migration (Owner, 2026-10-31, ninth pasted message): the footer has no L mark any more either; its words "LUCY SPA" stand alone, no rule styles a mark.
  assert.doesNotMatch(stripped, /ls-logo-mark|ls-logo-defs/);
});

// Owner, 2026-10-22: each ticket product shows three labelled figures (unit price, quantity, amount). The cells wrap rather than shrink, so 200 % text and a 360 px phone never cut a label, and paper
// (no background fills) keeps a hairline instead of the grey.
test('the ticket product figures: three labelled rows on a phone, three cells that wrap from 640 px, the amount in the title weight, a hairline on paper', () => {
  // A phone reads label-at-start, figure-at-end rows (three cells in a row wrapped two and one at 390 px); from 640 px the cells sit side by side and wrap rather than shrink.
  assert.match(
    body(`${FRAME} .ls-tk-money > div`),
    /display:\s*flex;[\s\S]*justify-content:\s*space-between/,
  );
  assert.doesNotMatch(body(`${FRAME} .ls-tk-money`), /grid-template-columns/);
  assert.match(
    css,
    /@media \(min-width: 640px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-tk-money \{\s*grid-template-columns:\s*repeat\(auto-fit, minmax\(min\(100%, 6\.5rem\), 1fr\)\);/,
  );
  assert.match(body(`${FRAME} .ls-tk-money dt`), /color:\s*var\(--ls-text-muted\)/);
  assert.match(
    body(`${FRAME} .ls-tk-money > div:last-child dd`),
    /font-weight:\s*var\(--ls-weight-title\)/,
  );
  const print = /@media print \{([\s\S]*?)\n\}\n\n\/\* ---- A large text size/.exec(css)?.[1] ?? '';
  assert.match(
    print,
    /\.ls-tk-money \{\s*border: 1px solid var\(--ls-border\);\s*background: none;/,
  );
  assert.match(print, /\.ls-ticket-line \{\s*break-inside: avoid;/);
});

// Owner, 2026-10-22 (interaction group 1, DESIGN.md 18.5.5): the gliding chip mark, the animated FAQ, the arrival cue of a chosen group and the lift of a related card. Each cue uses the
// shared motion tokens, never loops, never takes the pointer, and is zeroed by reduced motion through those tokens (checked in the browser by svc-motion-probe.py).
test('services interaction: the chip mark glides over the glide token only on a change and never takes the pointer; the chosen chip keeps its own fill until the rail has measured', () => {
  assert.match(body(`${FRAME} .ls-pills-mark`), /display:\s*none/, 'no mark without the measure');
  const mark = body(`${FRAME} .ls-sl-chips .ls-rail[data-mark='on'] .ls-pills-mark`);
  assert.match(mark, /pointer-events:\s*none/);
  assert.match(mark, /translate:\s*var\(--ls-mark-x\) var\(--ls-mark-y\)/);
  assert.match(mark, /inline-size:\s*var\(--ls-mark-w\)/);
  assert.doesNotMatch(mark, /transition/, 'a resize or a late font moves the mark at once');
  const glide = body(
    `${FRAME} .ls-sl-chips .ls-rail[data-mark='on'] .ls-pills-mark[data-glide='true']`,
  );
  assert.match(glide, /translate var\(--ls-dur-glide\) var\(--ls-ease-premium\)/);
  assert.doesNotMatch(glide, /(?:^|[\s:])all\b/, 'no blanket transition');
  assert.match(
    body(`${FRAME} .ls-sl-chips .ls-rail:not([data-mark='on']) .ls-pills a[aria-current='true']`),
    /background:\s*var\(--ls-tab-on-bg\)/,
    'before the measure the chosen chip paints its own burgundy fill (the server HTML)',
  );
  // Migration (Owner, 2026-10-24, the demo's tabs). Old requirement: a burgundy mark above the chips carried the chosen chip's words (the chip's own words turned transparent).
  // New requirement (Owner, 2026-10-24, sixth order): the chosen chip is burgundy with WHITE words, the mark is burgundy and sits under the words (the words are above it, z-index 2 against the mark's 1).
  assert.match(
    body(`${FRAME} .ls-sl-chips .ls-pills a[aria-current='true']`),
    /color:\s*var\(--ls-tab-on-fg\)/,
    'its own white words stay on top of the burgundy mark',
  );
  assert.match(
    css,
    /@media \(forced-colors: active\) \{[\s\S]*?\.ls-pills-mark \{\s*display: none;/,
  );
  assert.doesNotMatch(mark, /infinite/);
});

// Owner, 2026-10-30, sixth and seventh pasted messages: the frame of an accordion row is the ITEM's. The grey hover left white strips because the kit pads the item 4 px; the trigger's own border (the first fix) then cut an open row in two.
test("accordion row: the item draws the frame (reserved border, curve, fill, hover); the trigger and the answer draw none; the ring is the item's; an open row is never burgundy; the mark is a minus when open", () => {
  const item = body(`${FRAME} .ls-accordion-item`);
  assert.match(item, /padding-block:\s*0;/);
  assert.match(item, /border:\s*var\(--ls-px-1\) solid var\(--ls-acc-edge\)/);
  assert.match(item, /border-radius:\s*var\(--ls-acc-radius\)/);
  assert.match(item, /background:\s*var\(--ls-acc-fill\)/);
  assert.match(item, /border-color var\(--ls-dur-state\)/);
  assert.doesNotMatch(
    item,
    /overflow/,
    'nothing clips the ring: the height animation clips in `.ls-accordion-fit`',
  );
  const trigger = body(`${FRAME} .ls-accordion-trigger`);
  assert.doesNotMatch(
    trigger,
    /border:|border-color|box-shadow|outline-offset/,
    'the trigger has no frame of its own',
  );
  assert.match(trigger, /background:\s*transparent/);
  assert.doesNotMatch(
    css,
    /\.ls-accordion-trigger\[aria-expanded='true'\] \{\s*border-end/,
    'no square corners tied to the trigger',
  );
  // Hover anywhere in the item (heading, open answer, a link in it): the whole item turns pale pink with the thin burgundy line.
  const hover = css.slice(css.indexOf(`${FRAME} .ls-accordion-item:hover`));
  assert.match(
    hover.slice(0, 260),
    /border-color:\s*var\(--ls-tab-hover-edge\);\s*background:\s*var\(--ls-tab-hover-bg\)/,
  );
  assert.doesNotMatch(
    body(`${FRAME} .ls-accordion-item[data-open]`) || '',
    /--ls-brand-fill/,
    'an open row is not burgundy',
  );
  // The keyboard ring: the item's, outside it with a gap, where `:has` is known; the trigger's inside it otherwise.
  assert.match(css, /@supports selector\(:has\(\*\)\) \{[\s\S]*?outline-offset:\s*2px/);
  assert.match(body(`${FRAME} .ls-accordion-trigger:focus-visible`), /outline-offset:\s*-2px/);
  assert.doesNotMatch(css, /\.ls-accordion-(item|trigger)[^{]*\{[^}]*margin[^}]*-\d/);
  // The mark: the plus loses its upright stroke when the row opens (a minus); the kit's half turn does not apply.
  assert.match(
    body(`${FRAME} .ls-accordion-trigger[aria-expanded='true'] .ls-accordion-plus`),
    /transform:\s*none/,
  );
});

test('services interaction: the FAQ panel animates to its content height, closed it is zero high and hidden after the move; a chosen group rises in once; a related card lifts from its list item', () => {
  const panel = body(`${FRAME} .ls-accordion-panel[data-animated]`);
  assert.match(panel, /grid-template-rows:\s*0fr/);
  assert.match(panel, /visibility:\s*hidden/);
  assert.match(
    panel,
    /transition:\s*grid-template-rows var\(--ls-dur-base\) var\(--ls-ease-out\),\s*visibility 0s linear var\(--ls-dur-base\)/,
    'visibility switches after the height has shrunk',
  );
  const open = body(`${FRAME} .ls-accordion-item[data-open] .ls-accordion-panel[data-animated]`);
  assert.match(open, /grid-template-rows:\s*1fr/);
  assert.match(open, /visibility:\s*visible/);
  assert.match(body(`${FRAME} .ls-accordion-fit`), /min-block-size:\s*0/);
  assert.match(body(`${FRAME} .ls-accordion-fit`), /overflow:\s*hidden/);
  assert.match(
    body(`${FRAME} .ls-accordion-body`),
    /padding:\s*var\(--ls-space-1\) var\(--ls-space-4\) var\(--ls-space-4\)/,
    'the padding is on the inner part, or a closed panel keeps it',
  );
  // Old: `ls-line-rise` (from opacity 0). Requirement (Owner, 2026-10-24, third order): a group change never blanks the content. New: `ls-sl-settle` (the demo's half-visible start).
  assert.match(
    stripped,
    /\.ls-sl-group\[data-enter='true'\],\s*\.ls-site\[data-ui='v2'\] \.ls-sl-front\[data-enter='true'\] \{\s*animation:\s*ls-sl-settle var\(--ls-dur-slow\) var\(--ls-ease-out\) both/,
  );
  // The hover is on the list item, so the card moving away does not take the pointer off it.
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-sd-rel:hover \.ls-sd-rel-card \{\s*translate: 0 calc\(var\(--ls-svc-lift\) \* -1\);/,
  );
  // Old: a 2 px lift, a full-burgundy border and a burgundy name. New (Owner, 2026-10-25): the services card's lift, pale border and zoom over the card tokens; the name keeps its colour.
  assert.match(
    all
      .filter((rule) => rule.selector.replace(/\s+/g, ' ') === `${FRAME} .ls-sd-rel-card`)
      .map((rule) => rule.body)
      .join('\n'),
    /translate var\(--ls-dur-card-lift\) var\(--ls-ease-card\)/,
  );
  assert.doesNotMatch(css, /\.ls-sd-rel-name a:hover/);
  assert.doesNotMatch(
    css.slice(css.indexOf('Interaction: services and the')),
    /infinite|box-shadow/,
  );
});

test('printing the pick-up ticket draws the ticket only: no announcement bar, header, footer or print button, and the phone shell is released', () => {
  const print = /@media print \{([\s\S]*?)\n\}\n\n\/\* ---- A large text size/.exec(css)?.[1] ?? '';
  assert.match(print, /\.ls-tk-print \{\s*display: none;/);
  assert.match(
    print,
    /:has\(\.ls-ticket-page\)\s*:is\(\.ls-announce, \.ls-site-header, \.ls-site-footer\) \{\s*display: none;/,
  );
  assert.match(print, /:has\(\.ls-ticket-page\) \{\s*height: auto;\s*overflow: visible;/);
  assert.match(print, /\.ls-site-scroll \{\s*display: block;\s*overflow: visible;/);
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4, the approved v2 home): the old assertions pinned a hero panel in the page colour (transparent) with the 12 px corner and a crossfade carousel with
// its controls and dots (two carousels that ran by themselves, 700 ms). The requirement that replaced them: two EQUAL cards at every width (white, hairline, radius 16), a picture that changes only
// when the visitor chooses a chip (click, tap or keyboard; a mouse may preview), no autoplay and no carousel controls. The 44 px targets, the reduced-motion rule and the "same primary link" stay.
// Migration (Owner, 2026-10-26, the 01-home PNG): the old assertions pinned two columns on a phone too, a 3 : 2 picture, a left-aligned body whose last-but-one child took the spare height, and a stretched link.
// New: two equal columns from 768 px and one column (services, then cosmetics) on a phone; a 16 : 11 picture (16 : 9 on a phone); the body centred; from 768 px the two cards share the rows of one grid (a
// subgrid) so their headings, lines and links stand level; the link keeps the width of its words. The white hairline card, its corner and the same primary link stay.
test('the hero pair (v2): one column on a phone, two equal columns from 768 px, a white hairline card each, rows shared by a subgrid', () => {
  const pair = body(`${FRAME} .ls-hero-pair`);
  assert.match(pair, /grid-template-columns:\s*minmax\(0, 1fr\)/, 'stacked on a phone');
  assert.match(
    css,
    /@media \(min-width: 768px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-hero-pair \{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/,
  );
  const panel = body(`${FRAME} .ls-hero-panel`);
  assert.match(panel, /background:\s*var\(--ls-bg-surface\)/);
  assert.match(panel, /border:\s*1px solid var\(--ls-border\)/);
  assert.match(panel, /border-radius:\s*var\(--ls-radius-md\)/);
  assert.match(panel, /overflow:\s*hidden/);
  assert.match(
    css,
    /@media \(min-width: 768px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-hero-panel \{[^}]*grid-template-rows:\s*subgrid/,
  );
  assert.match(css, /\.ls-hero-body \{\s*display:\s*contents/);
  // a large text size stacks the cards and gives each its own column back
  assert.match(
    body(`html[data-text-large] ${FRAME} .ls-hero-panel`),
    /grid-template-rows:\s*auto 1fr/,
  );
  assert.match(
    css,
    /\.ls-hero-stack,\s*\.ls-site\[data-ui='v2'\] \.ls-hero-slot \{[^}]*aspect-ratio:\s*16 \/ 9/,
  );
  assert.match(
    css,
    /\.ls-hero-stack,\s*\.ls-site\[data-ui='v2'\] \.ls-hero-slot \{\s*aspect-ratio:\s*16 \/ 11/,
  );
  const heading = body(`${FRAME} .ls-hero-title`);
  assert.match(heading, /color:\s*var\(--ls-brand\)/);
  assert.match(heading, /text-align:\s*center/);
  const link = body(`${FRAME} .ls-hero-cta`);
  assert.match(link, /align-self:\s*center/);
  assert.doesNotMatch(
    link,
    /min-inline-size|width:\s*100%|align-self:\s*stretch/,
    'compact: the width of its words',
  );
});

// Migration (Owner, 2026-10-26): the pictures change through a previous and a next button and dots (no chips, still no autoplay). The shown one fades in on top (over the slow token) while the one it
// replaces stays drawn under it for the length of the fade (the delayed drop), so no frame is blank.
// Migration (Owner, 2026-10-26, third round): the shown picture still fades in over the slow token on top of the old one, but the old one no longer drops through a zero-length transition behind a delay
// (`transition: opacity 0s linear var(--ls-dur-slow)` + `[data-on]`): a trace of the real build showed the compositor refuses it (compositeFailed 8), so it ran on the main thread and the page was repainted on
// every frame of every fade. The component now says which pictures are drawn (`data-layer`: on, under, leaving) and only one rule moves, a plain opacity transition.
// Migration (Owner, 2026-10-26, fourth round): the fade is slower and softer, 800 ms instead of the 320 ms of the slow token, while the still time (5 s) is not lengthened. Old requirement: the opacity
// transition runs over `--ls-dur-slow`. New requirement: it runs over the existing `--ls-dur-hero` token (800 ms, zeroed under reduced motion, no new ad-hoc timing), and the component's
// `HERO_FADE_MS` / `HERO_TRAIL_MS` (apps/web/src/lib/hero-pair-core.ts) agree with it: the replaced picture is kept drawn for the whole fade and a margin, never less.
test('the hero pictures: one stacked cell, the layers are set by the component (data-layer), the only motion is a plain opacity transition of the hero token (800 ms), no zero-length delayed drop, no slide, no scale', () => {
  const img = body(`${FRAME} .ls-hero-img`);
  assert.match(img, /opacity:\s*0/);
  assert.doesNotMatch(img, /transition/, 'a picture that is not drawn does not animate');
  const layered = body(`${FRAME} .ls-hero-img[data-layer]`);
  assert.match(layered, /transition:\s*opacity var\(--ls-dur-hero\) var\(--ls-ease\)/);
  const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
  assert.match(tokens, /--ls-dur-hero:\s*800ms;/);
  const core = readFileSync(
    new URL('../../../apps/web/src/lib/hero-pair-core.ts', import.meta.url),
    'utf8',
  );
  assert.match(core, /export const HERO_FADE_MS = 800;/, 'the component knows the token fade');
  assert.match(
    core,
    /export const HERO_TRAIL_MS = HERO_FADE_MS \+ \d+;/,
    'the trail is the fade and a margin',
  );
  const drawn = body(`${FRAME} .ls-hero-img:is([data-layer='on'], [data-layer='under'])`);
  assert.match(drawn, /opacity:\s*1/);
  assert.doesNotMatch(css, /data-on=/, 'the old data-on flag is gone');
  const hero = all
    .filter((rule) => /\.ls-hero-(img|stack)/.test(rule.selector))
    .map((rule) => rule.body)
    .join('\n');
  assert.doesNotMatch(hero, /translateX|scale\(|animation:/, 'the picture only fades');
  assert.doesNotMatch(
    hero,
    /transition:[^;]*\b0s\b/,
    'no zero-length transition (not composited: it repaints the page every frame)',
  );
  assert.doesNotMatch(stripped, /\.ls-fade/, 'the old fading carousel is gone from the sheet');
});

// Migration (Owner, 2026-10-26): the hero chips (a row of 44 px pills that chose the picture) are retired with their rules; the card's own words are one line. In their place: round 44 px previous and next
// tools and dots whose button is 24 px square (the WCAG 2.2 minimum), the tools answering as every round tool does (a hover only for a fine pointer, the state timing, the press).
// Migration (Owner, 2026-10-26, second order of the day): the pictures now run by themselves, so the controls gain a pause / play tool (a 44 px round tool like the arrows, at the other end of the dots'
// row) and the frame of the pictures is rounded on all four corners by itself; the heading, the line and the link take smaller sizes (the heading and title tokens, never title-xl; the label and copy
// sizes; the medium pill).
// Migration (Owner, 2026-10-26, third round): the dots (with their dark capsule) and the pause / play tool are taken off the pictures, with their rules, their strings and their elements (not hidden:
// nothing invisible may stay in the tab order or take a click; a `display: none` dot kept its colour transition running in the trace). Previous and next stay, in the same place and size.
test('the hero controls: 44 px round previous and next tools only, no dots, no pause tool, no chips, a hover only for a fine pointer', () => {
  assert.doesNotMatch(css, /ls-hero-chip/);
  assert.doesNotMatch(css, /ls-hero-dot|ls-hero-pause/, 'dots and the pause tool are retired');
  const nav = body(`${FRAME} .ls-hero-nav`);
  assert.match(nav, /inline-size:\s*var\(--ls-control-h\)/);
  assert.match(nav, /block-size:\s*var\(--ls-control-h\)/);
  assert.match(nav, /border-radius:\s*var\(--ls-radius-full\)/);
  assert.match(nav, /var\(--ls-dur-state\) var\(--ls-ease-state\)/);
  assert.match(css, /\.ls-hero-nav \{\s*inset-block-start:\s*50%;\s*translate:\s*0 -50%/);
  // above every picture of the stack (their inline z-index runs from 3 to 8)
  assert.match(nav, /z-index:\s*10/);
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-hero-nav:hover/,
  );
  assert.match(
    body(`${FRAME} .ls-hero-nav:focus-visible`),
    /outline:\s*2px solid var\(--ls-focus\)/,
  );
});

test('the hero frame: the picture frame is rounded on all four corners and clips every layer; the words are smaller (heading, copy and medium pill tokens), never title-xl', () => {
  const frame =
    css.match(/\.ls-hero-stack,\s*\.ls-site\[data-ui='v2'\] \.ls-hero-slot \{[^}]*\}/)?.[0] ?? '';
  assert.match(frame, /border-radius:\s*var\(--ls-radius-md\)/);
  assert.match(frame, /overflow:\s*hidden/);
  assert.match(frame, /isolation:\s*isolate/);
  assert.doesNotMatch(css, /\.ls-hero-slot \{\s*border-radius:\s*0/);
  // Migration (Owner, 2026-10-29, second order): the card's title was the heading token on a phone (18 px) and the title token from 768 px; it is the title token at every width (22 px phone, 24 px, 26 px). The line
  // under it was the label size on a phone and the copy size (16 px) from 768 px; it is 15 px from 768 px (14 px on a phone is unchanged).
  assert.match(body(`${FRAME} .ls-hero-title`), /font-size:\s*var\(--ls-type-title\)/);
  assert.match(body(`${FRAME} .ls-hero-line`), /font-size:\s*var\(--ls-type-label\)/);
  assert.match(css, /\.ls-hero-title \{\s*font-size:\s*var\(--ls-type-title\);/);
  assert.match(css, /\.ls-hero-line \{\s*font-size:\s*var\(--ls-px-15\);/);
  const hero = css.slice(css.indexOf('.ls-hero-pair {'), css.indexOf('.ls-band-row {'));
  assert.doesNotMatch(hero, /ls-type-title-xl/);
  assert.match(body(`${FRAME} .ls-hero-cta`), /padding-inline:\s*var\(--ls-space-5\)/);
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4): the old assertions pinned the discovery tile (a round or square photo over a name, 8 px corner, a hover that turned the name burgundy). The
// requirement that replaced it: the home rows are three CARDS (picture, name, group, time and price) with the 16 px corner, one link stretched over the whole card, the picture 4:3 from 768 px,
// and a lift and a zoom for a fine pointer only (never the only way to use it). No solid accent fill on a card.
test('the home row card: the name link covers the card, a flat empty frame, a lift and a zoom only for a fine pointer', () => {
  const tile = body(`${FRAME} .ls-tile`);
  assert.match(tile, /border-radius:\s*var\(--ls-radius-md\)/);
  assert.match(tile, /background:\s*var\(--ls-bg-surface\)/);
  assert.match(body(`${FRAME} .ls-tile-photo img`), /object-fit:\s*cover/);
  assert.match(body(`${FRAME} .ls-tile-name a::after`), /position:\s*absolute;\s*inset:\s*0/);
  // One card standard (Owner, 2026-10-26): the cell is the picture's inset, rounded, placeholder-grey frame; the frame inside is flat and clear.
  const photoCell = body(`${FRAME} .ls-tile-photo`);
  assert.match(photoCell, /background:\s*var\(--ls-card-pic-ph\)/);
  assert.match(photoCell, /margin:\s*var\(--ls-card-pic-inset\)/);
  assert.match(photoCell, /border-radius:\s*var\(--ls-card-pic-radius\)/);
  assert.match(body(`${FRAME} .ls-tile-photo > .ls-image-frame`), /border-radius:\s*0/);
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\) \{\s*\/\*[^*]*\*\/\s*\.ls-site\[data-ui='v2'\] li:hover > \.ls-tile \{[^}]*translateY\(calc\(var\(--ls-svc-lift\) \* -1\)\)[^}]*\}\s*\.ls-site\[data-ui='v2'\] li:hover > \.ls-tile \.ls-tile-photo img \{\s*transform: scale\(var\(--ls-svc-zoom\)\);/,
    'Old: the card itself, a 2 px lift and 1.02. New (Owner, 2026-10-25): the services card (the list item is hovered, 5 px, 1.035)',
  );
  const tileRules = all
    // The bare-link hover (a name in a list, 2026-10-26: #782B37) lists `.ls-tile-name` only to leave the card's name alone; it is not a rule of the card.
    .filter(
      (rule) => /\.ls-tile\b/.test(rule.selector) && !/a:not\(\[class\]\)/.test(rule.selector),
    )
    .map((rule) => rule.body)
    .join('\n');
  // The pale burgundy border of a hovered card is a 24 % mix with white (the services card's); it is no fill.
  assert.doesNotMatch(
    tileRules.replace(/color-mix\(in srgb, var\(--ls-brand-fill\) 24%, white\)/g, ''),
    /var\(--ls-brand-fill\)/,
    'no solid accent fill',
  );
});

// Replaces the "no literal duration" pin of the retired hero sequence (C17): every time in this sheet comes from a token (the one literal is the
// 0 s that lets the slide that leaves wait for the crossfade).
test('every duration of the customer sheet is a token', () => {
  const literal = [...stripped.matchAll(/\b(\d*\.?\d+)(ms|s)\b/g)].filter(
    (match) => Number(match[1]) !== 0,
  );
  assert.deepEqual(
    literal.map((match) => match[0]),
    [],
  );
});

// Migration (2026-10-22): the old test also pinned the carousel tooltips and the centred dots of the two retired autoplay carousels (assertions removed with them, see the hero tests above);
// the product row's ring room is unchanged and stays pinned.
test('review fix: the product row leaves room for the card focus ring', () => {
  assert.match(
    body(`${FRAME} .ls-snap-track`),
    /margin:\s*calc\(var\(--ls-space-2\) \* -1\);\s*padding:\s*var\(--ls-space-2\);\s*scroll-padding-inline:\s*var\(--ls-space-2\)/,
    'the row clips an outside ring, so it carries the ring room and gives it back',
  );
});

// Old assertions (200 % text: the floating contact button capped at 15 vw, its menu icons and labels, the raised booking disc inside its tab) pinned two parts the
// 01-home PNG pair does not draw: the floating contact button and the raised "Đặt lịch" disc (Owner directive 2026-10-20, DESIGN.md 18.4). Neither is rendered
// any more (the phone tab bar is four equal tabs), so their rules were removed with them; the new assertions say so, and the Pause assertion below is unchanged.
// Migration (2026-10-22): the "no Pause without autoplay" assertions pinned the Pause button of the retired carousels; with no autoplay in the sheet there is no Pause rule to pin, and the new
// assertion says that (the booking disc and the floating contact button stay absent).
test('shared chrome: no rule for the raised booking disc or the floating contact button (not drawn), no Pause rule without autoplay', () => {
  // Migration (Step 6, 2026-10-23): the old pattern `\.ls-contact\b` also matched the contact PAGE's own classes (`.ls-contact-text`, `.ls-contact-map`...), which Step 6 styles here.
  // Requirement unchanged: the floating contact button (`.ls-contact`, `.ls-contact-toggle`) and the raised booking disc have no rule. New assertion: those exact classes only.
  assert.doesNotMatch(
    stripped,
    /\.ls-contact(?![\w-])|\.ls-contact-(toggle|label|icon)|data-emphasis/,
  );
  assert.doesNotMatch(stripped, /ls-fade-pause|ls-fade-controls/);
});

test('review fix: the popup close button has no tooltip (the card clipped it into a dark sliver)', () => {
  assert.match(body(`${FRAME} .ls-promo-close .ls-tooltip`), /display:\s*none/);
});

test('MOTION_SPEC.md 6: the popup is a white card, 672 px wide, rising in 280 ms and leaving in 140 ms (tokens), scoped to the customer frame', () => {
  assert.match(
    body(`${FRAME} .ls-promo-dialog`),
    /width:\s*min\(100%, var\(--ls-promo-w\)\);\s*animation:\s*ls-promo-rise var\(--ls-dur-popup-in\)/,
  );
  assert.match(
    body(`${FRAME} .ls-promo-backdrop[data-closing] .ls-promo-dialog`),
    /animation:\s*ls-promo-leave var\(--ls-dur-popup-out\)/,
  );
  assert.match(body(`${FRAME} .ls-promo-backdrop`), /var\(--ls-dur-popup-in\)/);
  assert.match(body(`${FRAME} .ls-promo-backdrop`), /background:\s*var\(--ls-overlay-soft\)/);
  assert.match(
    body(`${FRAME} .ls-promo-backdrop[data-closing]`),
    /ls-promo-fade-out var\(--ls-dur-popup-out\)/,
  );
  // Migration (Owner, 2026-10-21): the card was the cream page colour; the requirement that replaced it is white (#FFFFFF) for every popup and dialog surface.
  assert.match(body(`${FRAME} .ls-promo`), /background:\s*var\(--ls-bg-surface\)/);
  assert.match(
    body(`${FRAME} .ls-promo`),
    /overflow:\s*clip/,
    'not a scroll container: the close button sticks to the dialog',
  );
  assert.match(
    body(`${FRAME} .ls-promo-close`),
    /position:\s*sticky/,
    'the close button stays on the screen when the card scrolls',
  );
  assert.match(
    css,
    /@keyframes ls-promo-rise \{\s*from \{\s*opacity: 0;\s*transform: translateY\(8px\)/,
  );
  assert.match(
    css,
    /@keyframes ls-promo-leave \{\s*to \{\s*opacity: 0;\s*transform: translateY\(8px\)/,
  );
});

test('review fix: the price list reflows at 200 % text (columns may shrink, a row wraps its price under the name)', () => {
  assert.match(
    css,
    /@media \(max-width: 1023px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-home-top \{\s*grid-template-columns: minmax\(0, 1fr\);/,
  );
  assert.match(
    body(`${FRAME} :is(.ls-home-top-col, .ls-home-top-list)`),
    /grid-template-columns:\s*minmax\(0, 1fr\)/,
  );
  const row = body(`${FRAME} .ls-home-top-row`);
  assert.match(row, /display:\s*flex/);
  assert.match(row, /flex-wrap:\s*wrap/);
  assert.match(body(`${FRAME} .ls-home-top-name`), /flex:\s*1 1 6rem/);
});

// Logos are drawn as uploaded (2026-10-20): the old ink filter (brightness(0)) turned a logo with an opaque background into a black block, and a brand mark
// is not recoloured (ui-ux-pro-max: Correct Brand Logos).
// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4): the old assertions pinned a tinted band (`--ls-bg-band`), a flex-wrap row, a 24 px logo and a 28 px link row with a 44 px ::after target. The
// requirement that replaced them: a WHITE card with a hairline, a grid of two (phone) or four (from 768 px) cells, one logo height, the link itself a 44 px target; no logo recolouring and no animation.
// Migration (Owner, 2026-10-26, ninth order, fourth round, DESIGN.md 18.5.1): the row runs. Old requirement (2026-10-22): a grid of two or four cells with hairlines between them, one 28 px logo height, no animation.
// New requirement: still a white card with a hairline and logos as uploaded; but one line (no grid, no hairline between logos), each logo's box sized in units of the `--ls-brand-ink` token by the
// island (the letters of every logo look alike, not the files' boxes), and one linear `transform` animation of the track by half its width (two equal halves: a seamless loop) that waits while it is
// off screen, hovered by a mouse, focused by keyboard or pressed; it does not run under reduced motion or the effects switch, and no gradient, filter or zero-length delay is used.
// Migration (Owner, 2026-10-29, the brand strip, DESIGN.md 18.5.1): the 2026-10-26 requirement was a white card with a hairline, a title, 16 px corners and logos "as uploaded", never recoloured (an ink filter once turned an
// opaque logo into a black block). The requirement that replaced it: a straight-edged band of the brand burgundy across the whole window (no container, no border, no radius, no title) with WHITE logos, which keep their shape,
// transparency and ratio. The recolouring is the one filter `brightness(0) invert(1)` on the logo picture and nowhere else; the old failure (a box) cannot come back because an opaque file is turned into its own white
// silhouette before it is drawn (`whiteSilhouette`, pinned in brand-marquee-core.test.ts) and a file with nothing to tell apart is not drawn. The ring of a focused logo is white on the burgundy. The running loop is unchanged.
test('the brand strip runs: a straight burgundy band across the window, one line of white logos, one linear transform loop that waits and stops as it should', () => {
  const band = body(`${FRAME} .ls-brand-band`);
  assert.doesNotMatch(band, /background|border|radius/, 'the inner block draws no card');
  assert.match(band, /overflow:\s*clip/);
  const strip = body(`${FRAME} .ls-band-brands`);
  assert.match(strip, /background:\s*var\(--ls-brand-fill\)/);
  assert.match(strip, /color:\s*var\(--ls-on-brand\)/);
  assert.match(strip, /margin-block-start:\s*var\(--ls-band-pad\)/);
  assert.doesNotMatch(
    strip,
    /border|radius|max-inline-size|max-width|100vw|margin-inline|padding-inline/,
    'a straight edge, not held by the container, no viewport-width trick',
  );
  assert.equal(body(`${FRAME} .ls-brand-eyebrow`), '', 'the title is gone');
  assert.match(
    body(`${FRAME} .ls-band-brands:not(:has(.ls-brand-viewport))`),
    /display:\s*none/,
    'a strip whose logos all failed leaves no empty burgundy band',
  );
  assert.match(body(`${FRAME} .ls-brand-logo`), /filter:\s*brightness\(0\) invert\(1\)/);
  assert.match(
    body(`${FRAME} .ls-brand-link:focus-visible`),
    /outline:\s*2px solid var\(--ls-on-brand\)/,
    'the ring is white on the burgundy',
  );
  // A track-sized column grew the window with every copy the island added, a loop that crashed the page: the card's column and the window never size to the track.
  assert.match(band, /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(body(`${FRAME} .ls-brand-viewport`), /min-inline-size:\s*0/);
  const brand = all.filter((rule) => /\.ls-brand/.test(rule.selector));
  const text = brand.map((rule) => rule.body).join('\n');
  assert.equal(body(`${FRAME} .ls-brand-row`), '', 'the wrapped grid is gone');
  assert.doesNotMatch(
    brand.map((rule) => rule.selector).join('\n'),
    /nth-child\(4n|\.ls-brand-row/,
    'no cell lines between logos',
  );
  assert.doesNotMatch(text, /border-inline-start|gradient|mask/, 'no divider, no fade');
  assert.equal(
    [...text.matchAll(/filter:\s*([^;]+);/g)].map((match) => match[1]).join('|'),
    'brightness(0) invert(1)',
    'the only filter is the white of the logo picture',
  );
  const track = body(`${FRAME} .ls-brand-track`);
  assert.match(track, /animation:\s*ls-brand-scroll var\(--ls-brand-seconds\) linear infinite/);
  assert.doesNotMatch(track, /animation:[^;]*\b0s\b/, 'no zero-length or delayed animation');
  assert.match(css, /@keyframes ls-brand-scroll \{\s*to \{\s*transform: translateX\(-50%\);/);
  assert.doesNotMatch(
    body(`${FRAME} .ls-brand-viewport`),
    /animation/,
    'only the track moves, by a transform, which the compositor runs',
  );
  const waits = css.match(
    /\.ls-brand-viewport\[data-run='off'\] \.ls-brand-track,[\s\S]*?\{\s*animation-play-state: paused;/,
  )?.[0];
  assert.ok(waits, 'a rule pauses the track');
  assert.match(
    waits,
    /:has\(\.ls-brand-link:focus-visible\)/,
    'keyboard focus (never a mouse click)',
  );
  assert.match(waits, /:active/, 'a finger is down');
  assert.match(
    css,
    /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-brand-viewport:hover \.ls-brand-track \{\s*animation-play-state: paused;/,
    'the pointer pause is for a mouse only',
  );
  assert.match(
    body(`${FRAME} .ls-brand-set`),
    /padding-inline-end:\s*var\(--ls-brand-trim\)/,
    'a list is trimmed to whole device pixels so the loop seam is the same picture',
  );
  const fit = body(`${FRAME} .ls-brand-fit`);
  assert.match(fit, /inline-size:\s*calc\(var\(--ls-brand-ink\) \* var\(--ls-logo-w\)\)/);
  assert.match(fit, /block-size:\s*calc\(var\(--ls-brand-ink\) \* var\(--ls-logo-h\)\)/);
  // Migration (Owner, 2026-10-29): the logo box cuts off the file's blank margins with `overflow: clip` (it was `hidden`, which the page audit counted as clipped text for every logo box and every copy of it).
  assert.match(fit, /overflow:\s*clip/);
  assert.match(body(`${FRAME} .ls-brand-logo`), /position:\s*absolute/);
  const link = body(`${FRAME} .ls-brand-link`);
  assert.match(link, /min-block-size:\s*var\(--ls-control-h\)/);
  assert.match(link, /min-inline-size:\s*var\(--ls-control-h\)/);
  // The row does not run when motion is reduced (system setting or the effects switch): no animation, the copies gone, the real list centred and wrapped (complete, nothing behind a scroll bar).
  const still = css
    .split('@media (prefers-reduced-motion: reduce) {')
    .find((part) => /^\s*\.ls-site\[data-ui='v2'\] \.ls-brand-viewport \{/.test(part));
  assert.ok(still, 'a reduced-motion block for the row');
  assert.match(still, /\.ls-brand-track \{[^}]*animation:\s*none/);
  assert.match(still, /\.ls-brand-set \{[^}]*flex-wrap:\s*wrap/);
  assert.match(
    css,
    /html\[data-ls-motion='reduced'\] \.ls-site\[data-ui='v2'\] \.ls-brand-track,\s*html\[data-ls-fx='off'\] \.ls-site\[data-ui='v2'\] \.ls-brand-track \{[^}]*animation:\s*none/,
  );
  assert.match(
    css,
    /\.ls-brand-set\[aria-hidden='true'\] \{\s*display: none;/,
    'the copies that only close the loop are not drawn when it does not run',
  );
  assert.match(
    body(`${FRAME} .ls-brand-viewport[data-motion='still']`) +
      body(`${FRAME} .ls-brand-viewport[data-motion='still'] .ls-brand-track`),
    /animation:\s*none/,
    'fewer than three brands stay still',
  );
});

test('the reveal: below the fold only, opacity and a short rise on the boutique token, never when motion is off', () => {
  // Held at an opacity no eye can see but that is not 0 (2026-11-30): a fully transparent block is not painted, so its first raster fell in the frames of the first scroll.
  assert.match(
    body(`${FRAME} .ls-reveal-once[data-reveal='hidden']`),
    /opacity:\s*var\(--ls-reveal-hold-opacity\)/,
  );
  assert.match(tokensCss, /--ls-reveal-hold-opacity:\s*0\.002;/);
  const shown = body(`${FRAME} .ls-reveal-once[data-reveal='shown']`);
  assert.match(shown, /var\(--ls-dur-reveal-boutique\)/);
  assert.match(
    shown,
    /transition-delay:\s*calc\(var\(--ls-stagger\) \* var\(--ls-reveal-index, 0\)\)/,
  );
  assert.match(
    css,
    /html\[data-ls-motion='reduced'\] \.ls-site\[data-ui='v2'\] \.ls-reveal-once,[\s\S]*?\{\s*opacity: 1;\s*transform: none;\s*transition: none;/,
  );
});

// New (Owner, 2026-10-29, the contact block, DESIGN.md 18.5.1): one white block with 24 px corners, three columns of address / hours / phone, thin neutral lines that keep a gap above and below, a main line in semibold and a secondary
// line in regular, a size container (stacked, one row per item, three columns), the two links answering by colour only; it replaces the shop band (`ls-visit-band` and its title, photo and button are gone).
test('the contact block: a 24 px white block on three columns by its own width, thin lines, semibold over regular, links that answer by colour only', () => {
  assert.equal(body(`${FRAME} .ls-visit-band`), '', 'the shop band is gone');
  assert.equal(body(`${FRAME} .ls-visit-title`), '');
  assert.equal(body(`${FRAME} .ls-visit-cta`), '');
  const block = body(`${FRAME} .ls-contact-block`);
  assert.match(block, /container:\s*ls-contact \/ inline-size/);
  assert.match(block, /border-radius:\s*var\(--ls-radius-block\)/);
  assert.match(block, /background:\s*var\(--ls-bg-surface\)/);
  assert.doesNotMatch(
    block,
    /border:|box-shadow|transform|transition/,
    'no frame, no lift, no motion',
  );
  const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
  assert.match(tokens, /--ls-radius-block:\s*1\.5rem;/, 'the corner is 24 px, one token');
  assert.match(
    body(`${FRAME} .ls-contact-list`),
    /padding:\s*var\(--ls-space-1\) var\(--ls-space-5\)/,
    "a phone: 20 px (the list's 4 plus the 16 of every item, so all items are one height)",
  );
  assert.match(
    css,
    /@container ls-contact \(min-width: 52rem\) \{[\s\S]*?padding: var\(--ls-px-28\) var\(--ls-px-32\)/,
    'desktop: 28 to 32 px',
  );
  const main = body(`${FRAME} .ls-contact-main`);
  assert.match(main, /font-weight:\s*var\(--ls-weight-strong\)/, 'semibold (600)');
  assert.match(body(`${FRAME} .ls-contact-sub`), /font-weight:\s*400/, 'regular');
  assert.match(
    css,
    /@container ls-contact \(min-width: 52rem\) \{[\s\S]*?grid-auto-flow: column;[\s\S]*?grid-template-rows: subgrid;/,
    'three columns that share two rows',
  );
  assert.match(
    css,
    /\.ls-contact-item \+ \.ls-contact-item \{\s*border-block-start: 0;\s*border-inline-start: 1px solid var\(--ls-border\);/,
    'vertical lines between the columns',
  );
  assert.match(
    body(`${FRAME} .ls-contact-item + .ls-contact-item`),
    /border-block-start:\s*1px solid var\(--ls-border\)/,
    'horizontal lines when stacked',
  );
  assert.match(
    body(`${FRAME} .ls-contact-sub svg`),
    /inline-size:\s*1\.3em/,
    'one icon size that follows the words',
  );
  // The links: ink at rest for the number, `#782B37` on hover, no line, tint or border, a 44 px hit box, a keyboard ring.
  const link = `${FRAME} .ls-contact-list .ls-contact-item a`;
  assert.match(body(`${link}.ls-contact-main`), /color:\s*var\(--ls-text\)/);
  assert.match(body(`${link}.ls-contact-main:hover`), /color:\s*var\(--ls-brand-fill\)/);
  assert.doesNotMatch(
    body(link) + body(`${link}.ls-contact-main:hover`),
    /background|border|text-decoration:\s*underline/,
  );
  assert.match(
    body(link),
    /padding-block:\s*calc\(\(var\(--ls-control-h\) - 1lh\) \/ 2\);\s*margin-block:\s*calc\(\(var\(--ls-control-h\) - 1lh\) \/ -2\)/,
    'a 44 px box of its own that moves nothing (no ::after reaching out: the page audit counted that as overflow)',
  );
  assert.equal(body(`${link}::after`), '');
  assert.match(body(`${link}:focus-visible`), /outline:\s*2px solid var\(--ls-focus\)/);
  // The band sits in the page's rhythm: the gap above is the rows' gap.
  // Migration (Owner, 2026-11-01, second message): the last row no longer keeps `--ls-band-pad` above the footer through `.ls-band-row.ls-band-row-end` (125 px beside the services list's 65); the page's last block is the banner, which
  // owns the services list's 65 px (`--ls-close-below`, see explore-banner-css.test.ts).
  assert.match(body(`${FRAME} .ls-band-contact`), /padding-block:\s*var\(--ls-band-pad\) 0/);
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.3): the old assertions pinned the Newsreader / Noto Serif tokens, the 8 px button corner, the `clamp()` marketing h1 and a heading list that included the
// discovery title. The requirement that replaced them: the marketing token reads the ONE title face (`--ls-family-heading`, Inter), the button corner is the pill token, the page h1 is the `title-xl`
// role of the v2 scale, the band tint is unchanged, only headings read the title face (controls and menus do not) and a round icon button stays round.
test('the v2 tokens: title face, pill button, band tint; headings read the face, controls do not', () => {
  const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
  const scope = /\.ls-site\[data-ui='v2'\] \{([\s\S]*?)\n\}/.exec(
    tokens.slice(tokens.indexOf('Customer boutique scope')),
  )?.[1];
  assert.ok(scope, 'the customer scope block');
  assert.match(scope, /--ls-font-marketing:\s*var\(--ls-family-heading\)/);
  assert.match(scope, /--ls-font-sans:\s*var\(--ls-family-body\)/);
  assert.match(scope, /--ls-radius-button:\s*var\(--ls-radius-full\)/);
  assert.match(scope, /--ls-bg-band:\s*#ececef/);
  assert.match(scope, /--ls-type-marketing-h1:\s*var\(--ls-type-title-xl\)/);
  for (const heading of ['.ls-hero-h1', '.ls-hero-title', '.ls-row-title']) {
    assert.match(body(`${FRAME} ${heading}`), /font-family:\s*var\(--ls-font-marketing\)/, heading);
  }
  assert.doesNotMatch(
    all
      .filter((rule) =>
        /ls-btn|ls-hero-chip|ls-site-nav|ls-site-tool|ls-tab-bar/.test(rule.selector),
      )
      .map((rule) => rule.body)
      .join('\n'),
    /--ls-font-marketing/,
    'buttons, controls and menus read the text face, not the title face',
  );
  assert.match(
    body(`${FRAME} .ls-btn:not(.ls-btn-icon)`),
    /border-radius:\s*var\(--ls-radius-button\)/,
  );
  assert.match(body(`${FRAME} .ls-site-lang-sep`), /inline-size:\s*1px/);
});

// Migration (Owner, 2026-10-31, ninth pasted message): the phone footer shows the words "LUCY SPA" (the L drawing is gone) above the social icons and the Owner blocks; only the tagline stays a desktop line.
// Old (Owner directive 2026-10-20): it hid the logo and the tagline and kept the icons and the blocks.
test('the phone footer keeps the words LUCY SPA, the social icons and the Owner blocks, and hides only the tagline', () => {
  assert.match(stripped, /\.ls-site-footer-brand > \.ls-footer-tagline \{\s*display: none;/);
  assert.doesNotMatch(
    stripped,
    /\.ls-site-footer-brand > :not\(\.ls-site-footer-blocks, \.ls-footer-icons\)/,
  );
});

// New (Step 5, account PNGs 11 to 22, DESIGN.md 18.5.6): the account frame (a 15rem sidebar from 1024 px, the tabs from 768 to 1023 px, the phone picker below 768 px), the cards
// (the deletion area in the soft brand tint, never a filled danger fill), the notification feed and the deleted-account page.
test('the account frame: sidebar from 1024 px, tabs from 768 px, picker on a phone, the card actions on one line', () => {
  assert.match(
    body(`${FRAME} .ls-acct-side`),
    /display:\s*none/,
    'the sidebar is hidden until the wide layout turns it on',
  );
  assert.match(body(`${FRAME} .ls-ac-picker select`), /appearance:\s*none/);
  assert.match(body(`${FRAME} .ls-ac-picker`), /min-block-size:\s*var\(--ls-control-h\)/);
  assert.match(body(`${FRAME} .ls-ac-card-actions > *`), /white-space:\s*nowrap/);
  const danger = body(`${FRAME} .ls-ac-card[data-tone='danger']`);
  assert.match(danger, /background:\s*var\(--ls-brand-soft\)/);
  assert.doesNotMatch(danger, /danger-fill|--ls-danger/, 'the deletion area is the brand tint');
  assert.match(body(`${FRAME} .ls-ac-ack`), /background:\s*var\(--ls-brand-soft\)/);
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.4): the old assertions pinned the account PNGs' decorative pictures (a `.ls-ac-banner` that never took a click, never printed and hid at a large text size).
// The requirement that replaced them: the approved v2 account draws no picture, so no banner rule remains in the sheet; the printed invoice (no site chrome, the browser saves the PDF) and the
// no-gradient rule are unchanged and stay pinned.
test('the account has no decorative picture rule; the invoice prints without chrome', () => {
  assert.doesNotMatch(stripped, /ls-ac-banner|data-banner/);
  assert.match(
    stripped,
    /:has\(\.ls-ac-invoice\)\s*:is\(\.ls-announce, \.ls-site-header, \.ls-site-footer\) \{\s*display: none;/,
  );
  assert.match(
    stripped,
    /:has\(\.ls-ac-invoice\)\s*:is\(\.ls-ac-print, [^)]*\.ls-acct-side\) \{\s*display: none;/,
  );
  assert.match(body(`${FRAME} .ls-ac-invoice`), /display:\s*contents/);
});

// New (2026-10-22, v2 at a large text size): at 200 % text (html[data-text-large]) the two hero cards stack and a row card puts its picture above its words; at 200 % the phone's side-by-side
// layout squeezed the words of a card into a few letters.
test('large text: the hero cards stack and a row card stacks its picture over its words', () => {
  const large = `html[data-text-large] ${FRAME}`;
  assert.match(body(`${large} .ls-hero-pair`), /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(body(`${large} .ls-tiles .ls-tile`), /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(body(`${large} .ls-tiles .ls-tile-photo`), /aspect-ratio:\s*4 \/ 3/);
  // Migration (Owner, 2026-10-23, the services demo). Old: a service row of the list put its price under its name at 200 % text (`html[data-text-large] .ls-sl-row`).
  // Requirement now: the list has cards and group tiles, whose room is measured in rem, so at 200 % a tile has under 16 rem: the tiles go one under the other and the caption leaves the picture
  // (it spilled out of a square tile at 360 and 390 px); the editorial pictures stack. The card columns follow the same container (see services-list-css.test.ts).
  const flat = css.replace(/\s+/g, ' ');
  assert.match(
    flat,
    /@container cat \(max-width: 16rem\) \{ \.ls-site\[data-ui='v2'\] \.ls-sl-tiles \{ grid-template-columns: minmax\(0, 1fr\);/,
  );
  assert.match(
    flat,
    /@container cat \(max-width: 16rem\) \{[^@]*\.ls-sl-tile-text \{ position: static;/,
  );
  // (2026-10-24: the head-wash extra block, whose pictures used to stack here, was removed by the Owner.)
  assert.doesNotMatch(flat, /ls-sl-editorial|ls-sl-ed-/);
});

// New (Owner round 2, 2026-10-22, DESIGN.md 18.0.3): the product page's gliding tab underline, the two-line variant box and the facts list; the account picker shows its place as wrapping text.
test('product page: the tab underline glides by the glide token only, the variant box has two lines, the account picker wraps its text', () => {
  const bar = body(`${FRAME} .ls-pdp-tabs .ls-tablist[data-indicator='on'] .ls-tab-indicator`);
  assert.match(bar, /translate:\s*var\(--ls-tab-x\) 0/);
  assert.match(bar, /inline-size:\s*var\(--ls-tab-w\)/);
  const glide = body(
    `${FRAME} .ls-pdp-tabs .ls-tablist[data-indicator='on'] .ls-tab-indicator[data-glide='true']`,
  );
  assert.match(
    glide,
    /var\(--ls-dur-glide\)/,
    'the glide token: 0 with reduced motion and the effects switch',
  );
  assert.doesNotMatch(glide, /\d+ms/, 'no timing of its own');
  assert.match(
    body(`${FRAME} .ls-pdp-tabs .ls-tab-indicator`),
    /display:\s*none/,
    'no mark until the browser has measured the tab',
  );
  assert.match(
    body(`${FRAME} .ls-pdp-info .ls-segment:has(.ls-segment-detail)`),
    /display:\s*grid/,
  );
  assert.match(body(`${FRAME} .ls-pdp-spec dd`), /overflow-wrap:\s*anywhere/);
  // The select cannot wrap its own text, so the box holds the place as text (which wraps) and the select lies over it, unseen.
  assert.match(body(`${FRAME} .ls-ac-picker-value`), /overflow-wrap:\s*anywhere/);
  assert.match(body(`${FRAME} .ls-ac-picker select`), /opacity:\s*0/);
});

// Owner round 3 (2026-10-22): the AI-illustration tag, the breadcrumb that never cuts its last entry, the sidebar's member and sign-out, the bar's inset = the page gutter.
// Migrated (Owner, 2026-10-24, third order): the first assertions pinned the tag (position absolute, no click). Requirement that replaced them: no label over any customer picture,
// so the stylesheet has no rule for the tag at all and the tile photo's children are positioned without an exception for it.
test('round 3: no illustration tag, whole breadcrumb, sidebar member and sign-out, header inset is the page gutter, large-text rules of the bar are gone', () => {
  assert.doesNotMatch(stripped, /ls-illus-tag/, 'no rule for a label over a picture');
  // Old: the last crumb ended in an ellipsis (overflow hidden + text-overflow). Requirement: the whole path is readable, so it wraps.
  const last = body(`${FRAME} .ls-trail li:last-child > span`);
  assert.doesNotMatch(last, /text-overflow|overflow:\s*hidden/);
  assert.match(last, /overflow-wrap:\s*anywhere/);
  assert.match(body(`${FRAME} .ls-acct-avatar`), /border-radius:\s*var\(--ls-radius-full\)/);
  // Migration (Owner, 2026-10-29, second order): the box was a fixed 2.75rem (44 px); it is now the control height token (44 px on a phone, tablet or touch screen, 40 px with a mouse from 1024 px), so the sign-out row follows it.
  assert.match(body(`${FRAME} .ls-acct-signout`), /min-block-size:\s*var\(--ls-control-h\)/);
  // S4: no PNG-proportion inset (31 px / 43 px) on the bar; the page gutter, like the content and v2's own wrap.
  assert.match(
    stripped,
    /\.ls-site-header \.ls-site-header-row \{\s*padding-inline:\s*var\(--ls-gutter\);/,
  );
  assert.doesNotMatch(stripped, /ls-site-header-row \{\s*padding-inline:\s*min\(var\(--ls-px-43\)/);
  // Migration (Owner, 2026-10-29, second order): the large-text rules of the five-tab bar (no gap, no side padding, so "Trang chủ" stays whole at 200 %) are gone with the bar; the hamburger's panel has its own
  // large-text rule (a wider panel and stacked language pills) pinned in the menu test below.
  assert.equal(body(`html[data-text-large] ${FRAME} .ls-tab-bar a`), '');
});

// Owner order of 2026-11-03 (rewards page at 360 px; policy page at 200 % text).
test('phone card of the rewards page tables: every cell has the same inline inset, the other ls-mem-rows tables keep their own rules (2026-11-03)', () => {
  const flat = stripped.replace(/\s+/g, ' ');
  // Requirement: in the kit's phone card (639 px) the title cell, the middle cells and the last cell share one inset, so the labels and the values line up
  // (a 0 / 8 / 0 px mix put the values 8 px short of the last cell and pushed a longer value under its label).
  assert.ok(
    flat.includes(
      "@media (max-width: 639px) { .ls-site[data-ui='v2'] .ls-ac-card .ls-ac-table.ls-loy-table .ls-table tbody tr :is(th, td) { padding-inline: 0; } }",
    ),
    'the card rule is there, for the rewards page tables only',
  );
  // The tables that share `ls-mem-rows` (bookings, invoices, account home) keep their own card rules: none of them gets this inset rule.
  assert.ok(
    !/ls-mem-rows[^{]*\{[^}]*padding-inline:\s*0;\s*\}\s*\}/.test(
      flat.slice(flat.indexOf('.ls-loy-table'), flat.indexOf('.ls-loy-table') + 300),
    ),
  );
});

test('a large text size stacks the policy contents with the text, so the side column is an ordinary block there: it must not stick over the text (2026-11-03)', () => {
  const flat = stripped.replace(/\s+/g, ' ');
  // Old: the column stayed sticky and nearly window-high while stacked above the text (foundation-v2.css stacks `.ls-info-layout[data-toc='true']` at a large text size) and covered it.
  const at = flat.indexOf(
    "html[data-text-large] .ls-site[data-ui='v2'] .ls-info-layout[data-toc='true'] > .ls-info-side {",
  );
  assert.ok(at > 0, 'the rule exists');
  const rule = flat.slice(at, flat.indexOf('}', at));
  assert.match(rule, /position:\s*static/);
  assert.match(rule, /max-block-size:\s*none/);
  assert.match(rule, /overflow:\s*visible/);
  const foundation = readFileSync(new URL('foundation-v2.css', import.meta.url), 'utf8').replace(
    /\s+/g,
    ' ',
  );
  assert.match(
    foundation,
    /html\[data-text-large\] \[data-ui='v2'\] :is\([^)]*\.ls-info-layout\[data-toc='true'\]\s*\) \{ grid-template-columns: minmax\(0, 1fr\);/,
    'the stacking this rule depends on is still there',
  );
});
