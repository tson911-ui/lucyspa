import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules, selectors } from './css-rules-test-helper';

// chrome-v2.css (DESIGN.md 6.5, 8.5, D2; redesign group 1, C8 and C9): the customer site chrome in the v2 look. Same guards as components-v2.css.
const css = readFileSync(new URL('chrome-v2.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const body = (selector: string) => all.find((rule) => rule.selector === selector)?.body ?? '';

test('chrome-v2.css: every selector sits under the v2 attribute, tokens only, no shadow, gradient or literal spacing', () => {
  assert.ok(all.length > 10, `rules found: ${all.length}`);
  const loose = all.flatMap((rule) =>
    selectors(rule.selector).filter(
      (part) => !part.startsWith("[data-ui='v2']") && !part.startsWith("html:has([data-ui='v2']"),
    ),
  );
  assert.deepEqual(loose, [], 'a selector outside the v2 scope would change the staff screens');
  // The only non-prefixed selector is the document background behind the phone shell, and it needs a v2 frame inside it.
  assert.doesNotMatch(stripped, /#[0-9a-f]{3,8}\b/i, 'no hex color');
  assert.doesNotMatch(stripped, /\b(?:rgb|rgba|hsl|hsla)\(/i, 'no color function');
  assert.doesNotMatch(stripped, /gradient\(/, 'no gradient');
  assert.doesNotMatch(stripped, /!important/, 'no !important');
  for (const rule of all) {
    for (const match of rule.body.matchAll(/box-shadow:\s*([^;]+);/g)) {
      assert.equal(match[1]!.trim(), 'none', `${rule.selector}: box-shadow`);
    }
    for (const match of rule.body.matchAll(
      /(?:^|[\s;])(margin|padding|gap|row-gap|column-gap)[\w-]*:\s*([^;]+);/g,
    )) {
      const value = match[2]!.replace(/var\([^)]*\)/g, 'var');
      assert.doesNotMatch(value, /(?:^|[\s(,+\-*/])-?\d*\.?\d+(?:px|rem|em)\b/, rule.selector);
    }
  }
});

test('header: the 96 % blur surface and a hairline, no shadow, no fade, opaque without blur, under reduced transparency and in forced colors', () => {
  const surface = body("[data-ui='v2'] .ls-site-header::before");
  // One surface rule (Owner, 2026-10-18): the top bar is white (the raised surface) on the grey page, also at the top of the page.
  assert.match(surface, /background:\s*var\(--ls-bg-raised\)/);
  assert.match(surface, /opacity:\s*1/, 'visible at the top too');
  assert.match(surface, /z-index:\s*-1/, 'behind the logo, the menu and the tools');
  assert.match(surface, /border-bottom:\s*1px solid var\(--ls-border\)/);
  assert.match(surface, /box-shadow:\s*none/);
  assert.match(surface, /transition:\s*translate var\(--ls-dur-header\)/, 'only the shrink moves');
  assert.match(
    css,
    /@supports \(backdrop-filter: blur\(1px\)\)[^{]*\{\s*\[data-ui='v2'\] \.ls-site-header::before \{\s*background: color-mix\(in srgb, var\(--ls-bg-raised\) var\(--ls-header-glass-mix\), transparent\)/,
  );
  assert.match(css, /@media \(prefers-reduced-transparency: reduce\)[\s\S]*backdrop-filter: none/);
  assert.match(css, /@media \(forced-colors: active\)[\s\S]*background: Canvas/);
  const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
  assert.match(tokens, /--ls-header-glass-mix:\s*96%/);
  assert.match(tokens, /--ls-header-blur:\s*16px/);
});

test('menu: 12 / 500 ink links; the current page is a grey pill, hover fades a lighter grey in (opacity only), never an underline (2026-10-18)', () => {
  const link = body("[data-ui='v2'] .ls-site-nav a");
  assert.match(link, /color:\s*var\(--ls-text\)/);
  assert.match(link, /font-size:\s*var\(--ls-type-caption\)/);
  assert.match(link, /font-weight:\s*var\(--ls-weight-label\)/);
  assert.match(link, /min-height:\s*var\(--ls-control-h-compact\)/);
  // A touch or coarse pointer gets the full 44 px target (H3).
  assert.match(
    css,
    /@media \(pointer: coarse\) \{\s*\[data-ui='v2'\] \.ls-site-nav a \{\s*min-height: var\(--ls-control-h\);/,
  );
  // The states are one pattern with the account tabs and the chips (foundation-v2.css): a ::before layer whose OPACITY fades (DESIGN 11.1).
  const foundation = readFileSync(new URL('foundation-v2.css', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  assert.match(
    foundation,
    /\.ls-site-nav, \.ls-subnav, \.ls-pills\) a::before \{[^}]*opacity:\s*0;[^}]*transition:\s*opacity var\(--ls-dur-fast\)/,
  );
  assert.match(
    foundation,
    /a\[aria-current='page'\]::before \{[^}]*background:\s*var\(--ls-pressed-bg\);[^}]*opacity:\s*1;/,
  );
  assert.match(
    foundation,
    /a\[aria-current='page'\] \{[^}]*font-weight:\s*var\(--ls-weight-title\)/,
  );
  assert.doesNotMatch(css, /\.ls-site-nav[^{]*\{[^}]*text-decoration:\s*underline/);
  // The sliding highlight is gone from the stylesheet.
  assert.doesNotMatch(css, /ls-nav-pill|data-under|data-pill/);
});

test('tools: bare ink circles, hover is the solid accent on a fine pointer only, the call to action shows from 640 px', () => {
  const tools = all.find((rule) => rule.selector.includes("[data-ui='v2'] .ls-site-tool"))?.body;
  assert.ok(tools);
  assert.match(tools, /background:\s*transparent/);
  assert.match(tools, /color:\s*var\(--ls-text\)/);
  const hover = css.match(
    /@media \(hover: hover\) and \(pointer: fine\) \{\s*\[data-ui='v2'\] \.ls-site-tool:hover,[\s\S]*?\}\s*\}/,
  );
  assert.ok(hover);
  assert.match(hover[0], /background:\s*var\(--ls-hover-bg\)/);
  assert.match(hover[0], /color:\s*var\(--ls-hover-text\)/);
  assert.match(
    css,
    /@media \(min-width: 640px\) \{\s*\[data-ui='v2'\] \.ls-site-cta \{\s*display: block;/,
  );
  assert.match(css, /--ls-tool-zoom:\s*1/);
});

test('footer: the alternate band under a hairline, two columns on a phone and twelve from 1024 px, 14 / 600 titles, a 12 px legal line', () => {
  const footer = body("[data-ui='v2'] .ls-site-footer");
  assert.match(footer, /background:\s*var\(--ls-bg-sunken\)/);
  assert.match(footer, /border-top:\s*1px solid var\(--ls-border\)/);
  assert.match(footer, /margin-top:\s*0/);
  assert.match(
    body("[data-ui='v2'] .ls-site-footer-grid"),
    /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/,
  );
  assert.match(
    css,
    /@media \(min-width: 1024px\) \{\s*\[data-ui='v2'\] \.ls-site-footer-grid \{\s*grid-template-columns: repeat\(12, minmax\(0, 1fr\)\)/,
  );
  const title = all.find((rule) => rule.selector.includes('.ls-site-footer-title'))?.body ?? '';
  assert.match(title, /font-size:\s*var\(--ls-type-label\)/);
  assert.match(title, /font-weight:\s*var\(--ls-weight-title\)/);
  assert.match(
    body("[data-ui='v2'] .ls-site-footer-base"),
    /font-size:\s*var\(--ls-type-caption\)/,
  );
  const direction = readFileSync(new URL('customer.css', import.meta.url), 'utf8');
  assert.doesNotMatch(direction, /\.ls-site-footer::before/, 'no wave on the footer');
  assert.doesNotMatch(direction, /background:\s*var\(--ls-c-footer-bg\)/, 'no brand-red footer');
});

// Owner, 2026-10-24. Old: a footer link's hover drew a 1 px hairline that slid in under it (its ::after), the legal row's bare links also took the generic hover underline, and the "Chính sách"
// button underlined on hover. Requirement that replaced it: no footer link shows a line at hover or press (a colour step only), the keyboard focus is the ring only, the vertical bar between the
// legal links stays, and no site-wide underline reset is added. New: the hairline rules are gone, the legal row is outside the bare-link rule, the button has no decoration.
test('footer links: no line on hover or press (no hairline, no bare-link underline); the colour step stays and the policy button and legal row are gone', () => {
  const foundation = readFileSync(new URL('foundation-v2.css', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  const boutique = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  const flat = (s: string) => s.replace(/\s+/g, ' ');
  // the hairline: no footer rule gives an ::after a 1 px filled bar that scales in
  assert.doesNotMatch(
    flat(foundation),
    /\.ls-site-footer-(list|legal) a[^{]*::after \{[^}]*(block-size:\s*1px|scaleX)/,
  );
  assert.doesNotMatch(flat(foundation), /ls-site-footer-legal a\):hover::after/);
  assert.doesNotMatch(flat(boutique), /ls-site-footer-legal a\)[^{]*::after \{ transform: scaleX/);
  // the bare-link hover underline, its thickening and its press dim all leave the footer's legal row alone
  const bare = flat(foundation).match(/a:not\(\[class\]\):not\( :is\([^)]*\) a \)/g) ?? [];
  assert.equal(bare.length, 3, 'the three bare-link rules');
  for (const rule of bare) assert.match(rule, /\.ls-site-footer-legal/);
  // Migration (Owner, 2026-10-31, ninth pasted message): the "Chính sách" button and the legal row of the base (with the bar between its two links) left the footer; the terms and privacy links are two ordinary links of "Thông tin".
  // What stays: the colour step of every footer link. What must not return: the button, its rules, the legal row's bar.
  assert.doesNotMatch(flat(boutique), /ls-footer-policy|ls-site-footer-legal li/);
  assert.match(flat(boutique), /\.ls-site-footer a:hover \{ color: var\(--ls-brand-fill\);/);
  // no site-wide reset: nothing sets `a { text-decoration: none }` for every link
  assert.doesNotMatch(
    flat(foundation + boutique),
    /(^|[},] ?)a(:hover)? \{[^}]*text-decoration:\s*none/,
  );
});

test('footer icons: a 32 px gap leaves 12 px between their 48 px targets (at least 8)', () => {
  const site = readFileSync(new URL('site.css', import.meta.url), 'utf8');
  assert.match(site, /\.ls-footer-icons \{[^}]*gap:\s*var\(--ls-space-7\)/);
});

// Migration (Owner, 2026-10-29, second order): this test also pinned the phone tab bar (its box without a border, the hairline above it, the raised booking disc and its ring). The bar is gone (the entries are the
// hamburger's panel), so only the contact button and the popup are pinned here, and no rule of this sheet may name the bar.
test('contact button and popup: no shadow, a flat accent disc, the dialog radius; no tab bar rule', () => {
  assert.doesNotMatch(css, /ls-tab-bar/);
  assert.match(body("[data-ui='v2'] .ls-contact-toggle"), /box-shadow:\s*none/);
  assert.match(body("[data-ui='v2'] .ls-promo"), /background:\s*var\(--ls-bg-raised\)/);
  const radius = all.find((rule) => rule.selector.includes('.ls-promo-dialog'))?.body ?? '';
  assert.match(radius, /border-radius:\s*var\(--ls-radius-lg\)/);
});
