import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// New (Owner, 2026-11-01): the banner "Khám phá Lucy Spa tại đây" that closes the home page: a picture across the whole window with square edges, the heading and the two links centred on it, a least height
// so it never becomes a hero, nothing animated. Second message of the day: the cosmetics list has its own banner variant, and both pages take the closing rhythm of the services list.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';

test('the banner runs the whole width with square edges and a modest height: no corner, no max width, a 16 rem least height (15 rem on a phone)', () => {
  const banner = body(`${FRAME} .ls-ex-banner`);
  assert.match(banner, /position:\s*relative/);
  assert.match(banner, /place-items:\s*center/);
  assert.match(banner, /min-block-size:\s*16rem/);
  assert.match(banner, /overflow:\s*hidden/);
  assert.doesNotMatch(banner, /border-radius|max-inline-size|width:\s*\d/);
  const photo = body(`${FRAME} .ls-ex-photo`);
  assert.match(photo, /position:\s*absolute/);
  assert.match(photo, /inset:\s*0/);
  assert.match(photo, /border-radius:\s*0/);
  assert.match(photo, /aspect-ratio:\s*auto/);
  assert.match(
    stripped,
    /@media \(max-width: 32\.5rem\)\s*\{[^@]*\.ls-ex-banner\s*\{\s*min-block-size:\s*15rem/,
  );
});

test('the heading and the two links are centred and equal; no gradient, shadow, animation, transform or parallax belongs to the banner', () => {
  assert.match(
    body(`${FRAME} .ls-ex-actions`),
    /display:\s*flex[\s\S]*flex-wrap:\s*wrap[\s\S]*justify-content:\s*center/,
  );
  assert.match(body(`${FRAME} .ls-ex-link`), /min-inline-size:\s*9rem/);
  assert.match(body(`${FRAME} .ls-ex-title`), /font-size:\s*var\(--ls-type-title\)/);
  const mine = all
    .filter((rule) => /\.ls-ex-/.test(rule.selector))
    .map((rule) => rule.body)
    .join('\n');
  assert.doesNotMatch(
    mine,
    /gradient|box-shadow|animation|transition|transform|background-attachment|scroll-timeline/,
  );
});

test('the footer draws no language switch any more (Owner, 2026-11-01): no rule is left for it', () => {
  assert.doesNotMatch(css, /ls-footer-lang/);
});

// New (Owner, 2026-11-01, second message): the services list is the standard for the rhythm at the foot of a page, measured on the real page (28 px from the content to the questions' title, 65 px from the last
// row to the strip, 0 from the strip to the footer, the same at 1440, 768 and 390). The home page and the cosmetics list use the same two numbers through two tokens, and the services list is not edited.
test('the closing rhythm is two tokens equal to what the services list is made of; the services list keeps its own rules', () => {
  const px = (name: string) =>
    Number(new RegExp(`--ls-px-${name}:\\s*([\\d.]+)rem`).exec(tokens)?.[1] ?? Number.NaN);
  assert.match(tokens, /--ls-close-above:\s*var\(--ls-px-28\);/);
  assert.match(tokens, /--ls-close-below:\s*var\(--ls-px-65\);/);
  // 28 = the services' questions margin above (10) + the gap its list leaves above them (18): the title is 28 px under the content
  assert.equal(px('28'), px('10') + px('18'));
  // 65 = the questions' foot (45) + the strip's head (20), the services list's own two numbers
  assert.equal(px('65'), px('45') + px('20'));
  assert.match(body(`${FRAME} .ls-sl-faq`), /margin:\s*var\(--ls-px-10\) 0 var\(--ls-px-45\)/);
  assert.match(body(`${FRAME} .ls-sl-strip-band`), /margin-block-start:\s*var\(--ls-px-20\)/);
});

test('the closing band and the banner take the tokens: no padding below, no margins that add up, no row gap', () => {
  assert.match(body(`${FRAME} .ls-band-close`), /padding-block:\s*var\(--ls-close-above\) 0/);
  assert.match(body(`${FRAME} .ls-band-close .ls-sl-faq`), /margin:\s*0/);
  assert.match(body(`${FRAME} .ls-band-close .ls-sl-faq-title`), /margin-block-start:\s*0/);
  assert.match(body(`${FRAME} .ls-ex-banner`), /margin-block-start:\s*var\(--ls-close-below\)/);
  // the products list's foot gives its gap away: nothing under the list, the commitment carries its own gap above
  assert.match(body(`${FRAME} .ls-pl-body`), /padding-block:\s*var\(--ls-space-2\) 0/);
  assert.match(body(`${FRAME} .ls-pl-commit`), /padding-block:\s*var\(--ls-space-8\) 0/);
  // no negative margin hides a gap, and the old end-of-row rule is gone
  assert.doesNotMatch(css, /ls-band-row-end/);
  const mine = all
    .filter((rule) => /\.ls-(band-close|ex-)/.test(rule.selector))
    .map((rule) => rule.body)
    .join('\n');
  assert.doesNotMatch(mine, /margin[a-z-]*:\s*-/);
});

test('the cosmetics banner: its own variant, words above the picture below 60 rem and at a large text size, over its empty left from 60 rem; nothing dark laid on the picture', () => {
  const v = `${FRAME} .ls-ex-banner[data-variant='cosmetics']`;
  assert.match(body(v), /display:\s*flex[\s\S]*flex-direction:\s*column/);
  assert.match(body(v), /padding:\s*0/);
  // the words come first, the picture under them (a phone, a tablet, a large text size)
  assert.match(body(`${v} .ls-ex-body`), /order:\s*1/);
  assert.match(body(`${v} .ls-ex-photo`), /order:\s*2/);
  assert.match(body(`${v} .ls-ex-photo`), /position:\s*relative/);
  // Migration (Owner, 2026-11-01, "the banner is too tall"): the stacked picture was 4 : 3 (phone) and 2 : 1 (tablet), and from 60 rem a 3 : 1 frame between 20 and 28 rem (448 px at 1440). The
  // services strip is the standard now: the whole 3 : 1 picture under a compact line of words below 60 rem (nothing cropped), a frame exactly as tall as the strip (`--ls-banner-h`, 245 px) from 60 rem
  // (so no min / max height, no ratio, and `object-position` 100% 30% picks the band of the picture with the bottles and the cream).
  assert.match(body(`${v} .ls-ex-photo`), /aspect-ratio:\s*3 \/ 1/);
  assert.match(body(`${v} .ls-ex-photo img`), /object-position:\s*100% 50%/);
  assert.match(body(`${v} .ls-ex-body`), /padding:\s*var\(--ls-space-4\) var\(--ls-gutter\)/);
  assert.match(
    stripped,
    /@media \(min-width: 32\.5625rem\)\s*\{\s*\.ls-site\[data-ui='v2'\] \.ls-ex-banner\[data-variant='cosmetics'\] \.ls-ex-body\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\) auto/,
  );
  // from 60 rem: a frame as tall as the services strip, the picture behind the words, kept to the right, the words starting at 14 % or at the content edge
  const over = stripped.slice(stripped.indexOf('@media (min-width: 48rem) {\n  .ls-site'));
  assert.match(
    over,
    /inline-size:\s*100%;\s*(\/\*[^*]*\*\/\s*)?block-size:\s*var\(--ls-banner-h\)/,
  );
  assert.doesNotMatch(
    over.slice(0, over.indexOf('html[data-text-large]')),
    /min-block-size|max-block-size|aspect-ratio:\s*3 \/ 1/,
  );
  assert.match(over, /object-position:\s*100% 30%/);
  // the one height token is the strip's own least height
  assert.match(tokens, /--ls-banner-h:\s*15\.3125rem;/);
  assert.match(body(`${FRAME} .ls-sl-strip`), /min-block-size:\s*15\.3125rem/);
  assert.match(
    over,
    /padding-inline:\s*max\(14%, calc\(\(100% - var\(--ls-site-max\)\) \/ 2 \+ var\(--ls-gutter\)\)\) 0/,
  );
  // a large text size keeps the words above the picture (3 : 1 once the window is wide) at every width
  assert.match(
    over,
    /html\[data-text-large\]\s+\.ls-site\[data-ui='v2'\]\s+\.ls-ex-banner\[data-variant='cosmetics'\]\s+\.ls-ex-photo\s*\{\s*position:\s*relative;[^}]*aspect-ratio:\s*3 \/ 1/,
  );
  // the line takes the page's text colour: the muted grey measured 3.68 : 1 against the wall's shadow behind it
  assert.match(body(`${FRAME} .ls-ex-lead`), /color:\s*var\(--ls-text\)/);
  const mine = all
    .filter((rule) => /data-variant='cosmetics'|\.ls-ex-lead/.test(rule.selector))
    .map((rule) => rule.body)
    .join('\n');
  assert.doesNotMatch(mine, /gradient|box-shadow|animation|transition|transform|rgba\(|opacity/);
});
