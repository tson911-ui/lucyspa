import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// New (Owner, 2026-10-30, third order): the sign-in / register card. DESIGN.md 18.5.1 "Thirteenth order". The motion itself is pinned in apps/web (auth-switch-motion); this pins what the stylesheet owns.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';

// Migration (Owner, 2026-10-30, the order of the reference picture: "a small horizontal card, a straight divider, only the outer corners rounded, a light shadow"): the card clips its children with `clip-path` (the compositor keeps that clip for a moving child),
// so the shadow lives on its shell; the corner is 20 px; the panel is one flat block (no curved layers, no radius of its own), 41 % of the card, its words 288 px wide.
test('the card is a white block clipped by one rounded shape (overflow and clip-path), its shadow on the shell; it says which layout it has through `--ls-sw-axis`', () => {
  const card = body(`${FRAME} .ls-sw-card`);
  assert.match(card, /--ls-sw-axis:\s*y/);
  assert.match(card, /background:\s*var\(--ls-bg-surface\)/);
  assert.match(card, /border-radius:\s*var\(--ls-radius-auth\)/);
  assert.match(card, /overflow:\s*hidden/);
  assert.match(card, /clip-path:\s*inset\(0 round var\(--ls-radius-auth\)\)/);
  assert.match(card, /isolation:\s*isolate/);
  assert.doesNotMatch(card, /box-shadow/);
  const shell = body(`${FRAME} .ls-sw-shell`);
  // Migration (Owner, 2026-10-30, fifth pasted message): the shell carries NO shadow or glow any more (it carried the card's rose glow); it only keeps the corner so the card's own edge is the one shape.
  assert.doesNotMatch(shell, /box-shadow/);
  assert.match(shell, /border-radius:\s*var\(--ls-radius-auth\)/);
  assert.match(tokens, /--ls-radius-auth:\s*1\.25rem;/);
  // From 1024 px the panel is beside the forms; at a large text size it is above them again.
  assert.match(
    stripped,
    /@media \(min-width: 1024px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-sw-card \{\s*--ls-sw-axis:\s*x;/,
  );
  assert.match(body(`html[data-text-large] ${FRAME} .ls-sw-card`), /--ls-sw-axis:\s*y/);
});

test('the panel is one flat block of the accent colour with white words, 41 % of the card beside the forms: a straight divider, no curve, no radius of its own', () => {
  assert.match(tokens, /--ls-sw-panel:\s*41;/);
  assert.doesNotMatch(tokens, /--ls-sw-curve/);
  assert.doesNotMatch(stripped, /ls-sw-bg|data-curve|--ls-sw-curve/);
  const panel = body(`${FRAME} .ls-sw-panel`);
  assert.match(panel, /color:\s*var\(--ls-on-brand\)/);
  assert.match(panel, /background:\s*var\(--ls-brand-fill\)/);
  assert.doesNotMatch(panel, /border-radius|gradient|box-shadow/);
  const flat = stripped.replace(/\s+/g, ' ');
  // From 1024 px the panel is out of the grid flow, the card's own height from edge to edge (`inset-block: 0`).
  assert.match(
    flat,
    /\.ls-sw-panel \{ position: absolute; inset-block: 0; inset-inline-end: 0; inline-size: calc\(var\(--ls-sw-panel\) \* 1%\);/,
  );
});

test('the forms stand on the two sides (sign-in left, registration right) and the registration fields lay out by the room of the form, not of the window', () => {
  const flat = stripped.replace(/\s+/g, ' ');
  assert.match(flat, /\.ls-sw-page\[data-page='login'\] \{ justify-self: start;/);
  assert.match(flat, /\.ls-sw-page\[data-page='register'\] \{ justify-self: end;/);
  // Migration (Owner, 2026-10-30, fourth order of the day): the form's area is no longer the whole white part but the least of it and the form's own width (26 rem, registration 34 rem) plus its
  // 40 px of padding, centred in the white part by a margin that is half of what is left (percentages are the card's width, so the room follows the card's real size).
  assert.match(flat, /--ls-sw-white: calc\(100% - var\(--ls-sw-panel\) \* 1%\);/);
  assert.match(
    flat,
    /\.ls-sw-page \{ --ls-sw-fw: var\(--ls-sw-form-w\); inline-size: min\(var\(--ls-sw-white\), calc\(var\(--ls-sw-fw\) \+ 2 \* var\(--ls-sw-pad\)\)\);/,
  );
  assert.match(
    flat,
    /\.ls-sw-page\[data-page='register'\] \{ --ls-sw-fw: var\(--ls-sw-form-w-wide\);/,
  );
  assert.match(
    flat,
    /margin-inline-start: calc\( \(var\(--ls-sw-white\) - min\(var\(--ls-sw-white\), var\(--ls-sw-fw\) \+ 2 \* var\(--ls-sw-pad\)\)\) \/ 2 \);/,
  );
  const page = body(`${FRAME} .ls-sw-page`);
  assert.match(page, /container-type:\s*inline-size/);
  assert.match(page, /container-name:\s*auth-card/);
  // Without script (the first markup) the stylesheet alone puts the panel on the side of the mode and shows the curve that faces the forms.
  assert.match(
    flat,
    /\.ls-sw-card:not\(\[data-sw-js\]\)\[data-mode='register'\] \.ls-sw-panel \{ inset-inline: 0 auto;/,
  );
});

test('the stylesheet moves nothing of the card: no transition of the panel, the backgrounds or the forms (the one GSAP timeline owns transform and opacity), only the button has state transitions', () => {
  for (const selector of [
    '.ls-sw-panel',
    '.ls-sw-bg',
    '.ls-sw-page',
    '.ls-sw-copy',
    '.ls-sw-card',
  ]) {
    const rule = all.filter(
      (r) =>
        r.selector.replace(/\s+/g, ' ').startsWith(`${FRAME} ${selector}`) &&
        !r.selector.includes(':hover'),
    );
    for (const r of rule) {
      // Migration (Owner, 2026-10-30): the eye of a password field inside the form changes its colour on hover over the state duration (a colour, never a movement); the rest of the card does not animate by itself.
      if (r.selector.includes('.ls-password-toggle')) continue;
      // Migration (Owner, 2026-10-30, the coloured glow): a field's edge and glow answer focus over the state duration (a colour and a shadow, never a movement).
      if (
        /\.ls-input:not\(\.ls-password-input\)|\.ls-sw-page \.ls-password:(?:not|has)/.test(
          r.selector.replace(/\s+/g, ' '),
        )
      )
        continue;
      assert.doesNotMatch(
        r.body,
        /transition|animation/,
        `${r.selector} does not animate by itself`,
      );
    }
  }
  // Migration (Owner, 2026-10-30, the switch link under the submit): the panel has no button any more (the `.ls-sw-switch` rules are gone).
  assert.doesNotMatch(stripped, /\.ls-sw-switch/);
});

test('at a large text size the phone page caps its side margin by the window, so the fields keep their room (the rem margin doubles at 200 %)', () => {
  assert.match(
    stripped.replace(/\s+/g, ' '),
    /@media \(max-width: 1023\.98px\) \{ html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-au\[data-chrome='compact'\] \.ls-container \{ padding-inline: min\(var\(--ls-space-6\), 5vw\); \} \}/,
  );
});

test('below 1024 px the card clips the incoming form vertically while it changes (so it never draws over the line and the list under it), and nothing at rest', () => {
  assert.match(
    stripped,
    /\.ls-sw-card\[data-busy\] \{[^}]*overflow:\s*visible clip;[^}]*overflow-clip-margin:/,
  );
});

// Migration (Owner, 2026-10-30, fourth order of the day: "the card is too wide and too tall"; then the second order on the size, with a registration of five fields): the 72 rem card and its 40 rem least height became a card of at most 60 rem (960 px)
// whose height is its content's with a least height that is the natural height of the closed registration form (`--ls-sw-min-h`, measured; no height that could cut a form), a form area of 26 rem (registration 32.5 rem: two columns
// need 30 rem), 28 px of padding and a 20 rem panel text.
test('the motion tokens: 720 ms between the two sides (zero under reduced motion), a short sideways travel for a form, and a card whose height is its content (a 500 px least, no fixed height)', () => {
  assert.match(tokens, /--ls-dur-auth-switch:\s*720ms;/);
  assert.match(tokens, /--ls-dur-auth-switch:\s*0ms;/);
  assert.match(tokens, /--ls-sw-shift:\s*1\.75rem;/);
  // Migration (Owner, 2026-10-30, fourth pasted message): 32.5 rem = 520 px: the registration with the link line under its submit is 514 px high and both modes keep one size.
  // Migration (Owner, 2026-10-31, eighth pasted message): 35.5 rem = 568 px: the registration with the legal line (links at the control height) under the link line is about 567 px high, both modes keep one size.
  assert.match(tokens, /--ls-sw-min-h:\s*35\.5rem;/);
  // Migration (Owner, 2026-10-30, the third message of the day): 50 rem (800 px), the sign-in form 19 rem (304 px), the registration form 26.5 rem, the panel's words 16 rem, the single column of a phone 22.5 rem.
  assert.match(tokens, /--ls-sw-max-w:\s*50rem;/);
  assert.match(tokens, /--ls-sw-form-w:\s*19rem;/);
  assert.match(tokens, /--ls-sw-form-w-wide:\s*26\.5rem;/);
  assert.match(tokens, /--ls-sw-col-w:\s*22\.5rem;/);
  assert.match(tokens, /--ls-sw-pad:\s*1\.5rem;/);
  assert.match(tokens, /--ls-sw-title:\s*1\.5rem;/);
  // Migration (Owner, 2026-10-30, the panel's typography after the blue reference): the panel's words are a 15 rem (240 px) cluster, a 20 px title (`--ls-sw-panel-title`) and a 40 px button (`--ls-sw-panel-btn-h`); the form's own title keeps 1.5 rem.
  assert.doesNotMatch(tokens, /--ls-sw-copy-w/); // Migration (Owner, 2026-10-30, fifth pasted message): the title takes the panel's width, only the sentence is a narrow block (--ls-sw-text-w)
  assert.match(tokens, /--ls-sw-panel-title:\s*1\.25rem;/);
  assert.doesNotMatch(tokens, /--ls-sw-panel-btn-h/); // the panel has no button any more
  // (the width limit is the shell's: the card fills it)
  assert.match(stripped, /\.ls-sw-shell \{[^}]*max-inline-size:\s*var\(--ls-sw-max-w\)/);
  assert.doesNotMatch(stripped, /\.ls-sw-card \{[^}]*(?<!min-)block-size:\s*\d/);
  assert.match(
    stripped,
    /@media \(min-width: 1024px\) \{\s*\.ls-site\[data-ui='v2'\] \.ls-sw-card \{[^}]*min-block-size:\s*var\(--ls-sw-min-h\)/,
  );
});

// Owner, 2026-10-30 (third message of the day), after the reference picture: a centred head, pill inputs with the icon 16 px from the edge, a bare 18 px eye without a disc, a short centred submit on a desktop (as wide as the field below 1024 px).
test('the form side: a centred head, pill inputs, the eye without its disc, a short centred submit from 1024 px', () => {
  assert.match(body(`${FRAME} .ls-sw-page .ls-au-head`), /text-align:\s*center/);
  const flat = stripped.replace(/\s+/g, ' ');
  assert.ok(
    flat.includes(
      `${FRAME} .ls-sw-page .ls-input-icon .ls-input, ${FRAME} .ls-sw-page .ls-input-icon .ls-password { border-radius: var(--ls-radius-full); }`,
    ),
  );
  assert.match(
    body(`${FRAME} .ls-sw-page .ls-input-icon-glyph`),
    /inset-inline-start:\s*var\(--ls-space-4\)/,
  );
  const eye = body(`${FRAME} .ls-sw-page .ls-password .ls-password-toggle`);
  assert.match(eye, /background:\s*transparent/);
  assert.match(eye, /transition:\s*color var\(--ls-dur-state\)/);
  assert.doesNotMatch(eye, /box-shadow|border:/);
  assert.match(
    body(`${FRAME} .ls-sw-page .ls-password .ls-password-toggle svg`),
    /inline-size:\s*var\(--ls-sw-icon\)/,
  );
  assert.match(
    body(`${FRAME} .ls-sw-page .ls-password .ls-password-toggle:hover:not(:disabled)`),
    /background:\s*transparent/,
  );
  assert.match(
    flat,
    /@media \(min-width: 1024px\) \{ \.ls-site\[data-ui='v2'\] \.ls-sw-page \.ls-au-actions \{ justify-items: center; \} \.ls-site\[data-ui='v2'\] \.ls-sw-page \.ls-au-actions \.ls-btn \{ inline-size: auto; min-inline-size: 50%;/,
  );
});

// Owner, 2026-10-30 (third message of the day), after the Dribbble sample: below 1024 px there is no card: the shadow, the border and the corner are not drawn, the heading is the greeting, and a line under the form leads to the other mode.
// Migration (Owner, 2026-10-31, eighth pasted message): the site's announcement and bar are not RENDERED on these routes (`ChromeGate`; the rule that hid them with `display: none` is deleted), the panel is a transparent block that holds the one LUCY (burgundy) and its words are not
// drawn, and the short `.ls-au-mini` LUCY is gone (one wordmark at every width, inside the panel).
test('below 1024 px: no card, no site chrome rule; one centred column whose first row is the burgundy LUCY, the greeting as the heading, a line to the other mode', () => {
  const flat = stripped.replace(/\s+/g, ' ');
  const at = flat.indexOf(
    "@media (max-width: 1023.98px) { .ls-site[data-ui='v2']:has(.ls-au[data-chrome='compact']) { --ls-bg-page",
  );
  assert.ok(at > 0, 'the phone block exists');
  const phone = flat.slice(at, at + 4200);
  assert.doesNotMatch(flat, /\.ls-announce, \.ls-site-header\) \{ display: none; \}/);
  assert.match(
    phone,
    /\.ls-sw-shell \{ max-inline-size: var\(--ls-sw-col-w\); border-radius: 0; box-shadow: none; \}/,
  );
  assert.match(
    phone,
    /\.ls-sw-card \{ border: 0; border-radius: 0; background: transparent; overflow: visible; clip-path: none; \}/,
  );
  assert.match(
    phone,
    /\.ls-sw-panel \{ padding: 0 0 var\(--ls-space-4\); background: none; color: var\(--ls-brand-fill\); \}/,
  );
  assert.match(phone, /\.ls-sw-panel \.ls-sw-copy \{ display: none; \}/);
  assert.match(phone, /\.ls-sw-h-desktop, [^{]*\.ls-sw-intro-desktop \{ display: none; \}/);
  // Migration (Owner, 2026-11-02, fourteenth pasted message): the one-column LUCY takes its own token (about 10 % above the header's word, which keeps `--ls-type-wordmark`).
  assert.match(
    phone,
    /\.ls-sw-brand \{ color: var\(--ls-brand-fill\); font-size: var\(--ls-type-wordmark-auth\); \}/,
  );
  assert.match(phone, /\.ls-sw-brand:focus-visible \{ outline-color: var\(--ls-focus\); \}/);
  // Migration (Owner, 2026-10-30, fourth pasted message): the line to the other mode is under the submit of each form at EVERY width (the panel's button is withdrawn), so it is no longer a phone-only rule; only the short LUCY is hidden from 1024 px.
  assert.doesNotMatch(phone.slice(0, phone.indexOf('@media (min-width: 1024px)')), /\.ls-sw-alt/);
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \.ls-sw-alt \{ display: block; margin: 0; color: var\(--ls-text-muted\); font-size: var\(--ls-type-label\); text-align: center; \}/,
  );
  assert.match(
    flat,
    /\.ls-sw-alt a \{ display: inline-flex; align-items: center; min-block-size: var\(--ls-control-h\);/,
  );
  assert.doesNotMatch(flat, /ls-au-mini/);
});

// Migration (Owner, 2026-10-30, fifth pasted message): no blur, glow, halo or coloured shadow anywhere in the auth block, at rest, on hover or on focus: no token of a glow is defined, no auth rule draws a box-shadow (but `none`), the submit's band of light is not drawn
// there, and no filter or backdrop filter sits on the card. The shared header's glass blur is another block and is not touched.
test('the auth block is flat: no glow tokens, no shadow, no band of light on its submit, no filter', () => {
  assert.doesNotMatch(tokens, /--ls-shadow-auth|--ls-glow-/);
  assert.doesNotMatch(stripped, /--ls-shadow-auth|--ls-glow-/);
  const authRules = all.filter((r) => /\.ls-sw-|\.ls-au-/.test(r.selector));
  for (const r of authRules) {
    assert.doesNotMatch(r.body, /box-shadow:(?!\s*none)/, `${r.selector} draws no shadow`);
    assert.doesNotMatch(r.body, /(?:^|[;\s])(?:backdrop-)?filter:/, `${r.selector} has no filter`);
    assert.doesNotMatch(
      r.body,
      /text-shadow|drop-shadow/,
      `${r.selector} has no text or drop shadow`,
    );
  }
  assert.match(
    stripped.replace(/\s+/g, ' '),
    /\.ls-sw-page \.ls-btn-primary::after \{ display: none; \}/,
  );
});

// Migration (Owner, 2026-10-31, eighth pasted message): the panel's sentence is NO LONGER justified (the stretched gaps between words were the fault of the fifth message's block): centred text, normal word and letter spacing, balanced lines
// (`pretty` before it where balance is missing), no hyphenation, in a block 16 rem wide (a proposal measured over the ten sentences); the title stays one centred line above it.
test('the panel sentence is centred text of normal spacing in balanced lines, never justified; the title is a centred line', () => {
  const text = body(`${FRAME} .ls-sw-text`);
  assert.match(text, /max-inline-size:\s*var\(--ls-sw-text-w\)/);
  assert.match(text, /text-align:\s*center/);
  assert.match(text, /text-wrap:\s*pretty;\s*text-wrap:\s*balance/);
  assert.match(text, /word-spacing:\s*normal/);
  assert.match(text, /letter-spacing:\s*normal/);
  assert.match(text, /hyphens:\s*manual/);
  assert.doesNotMatch(stripped, /text-align-last|text-justify|text-align:\s*justify/);
  assert.match(tokens, /--ls-sw-text-w:\s*16rem;/);
  const copy = body(`${FRAME} .ls-sw-copy`);
  assert.match(copy, /justify-items:\s*center/);
  assert.match(body(`${FRAME} .ls-sw-title`), /text-wrap:\s*balance/);
});

// New (Owner, 2026-10-31, eighth pasted message): LUCY is part of the panel's cluster (LUCY, greeting, sentence), white Inter 600 centred, a link with its own ring on the burgundy, outside the words that change; the words of both modes share one cell so the wordmark does not step.
// Migration (Owner, 2026-10-31, ninth pasted message): the wordmark is Inter 700 with 0.08em tracking (`--ls-wordmark-weight`, `--ls-wordmark-tracking`) at 32 px (`--ls-sw-brand` 2 rem, on the type scale like the header's word: the DOM audit refused 31 px).
test('the panel is one centred cluster: a white 700 wordmark link above the words, the words of both modes in one grid cell, the panel above the forms', () => {
  const panel = body(`${FRAME} .ls-sw-panel`);
  assert.match(panel, /align-content:\s*center/);
  assert.match(panel, /justify-items:\s*center/);
  assert.match(panel, /gap:\s*var\(--ls-sw-brand-gap\)/);
  assert.match(panel, /z-index:\s*1/);
  const brand = body(`${FRAME} .ls-sw-brand`);
  assert.match(brand, /color:\s*var\(--ls-on-brand\)/);
  assert.match(brand, /font-weight:\s*var\(--ls-wordmark-weight\)/);
  assert.match(brand, /letter-spacing:\s*var\(--ls-wordmark-tracking\)/);
  assert.match(brand, /text-decoration:\s*none/);
  assert.match(brand, /min-block-size:\s*2\.75rem/);
  assert.match(
    body(`${FRAME} .ls-sw-brand:focus-visible`),
    /outline:\s*2px solid var\(--ls-on-brand\)/,
  );
  assert.match(body(`${FRAME} .ls-sw-words`), /grid-area:\s*1 \/ 1/);
  assert.match(body(`${FRAME} .ls-sw-words[data-shown='false']`), /visibility:\s*hidden/);
  // Migration (Owner, 2026-11-02, fourteenth pasted message): the panel's LUCY is about 10 % larger (32 px to 35.2 px).
  assert.match(tokens, /--ls-sw-brand:\s*2\.2rem;/);
  assert.match(tokens, /--ls-sw-brand-gap:\s*var\(--ls-space-5\);/);
  // the desktop panel keeps its absolute, card-high frame and has no padding or alignment of the old words of its own
  const desktop = stripped.replace(/\s+/g, ' ');
  assert.doesNotMatch(desktop, /\.ls-sw-copy \{ align-content: center; padding:/);
});
