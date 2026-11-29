import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// New (Owner, 2026-10-31, ninth pasted message): the "Ghi nhớ đăng nhập" row is not a button. The kit's hover of a check row (a grey layer in the staff screens, a solid accent block in v2) must not reach it.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';

test('a mouse over the remember row changes nothing: no fill, no colour change, the box keeps its rest colours and the burgundy tick', () => {
  const hover = body(`${FRAME} .ls-au-remember.ls-check-field:hover`);
  assert.match(hover, /background:\s*transparent/);
  assert.match(hover, /color:\s*inherit/);
  assert.match(hover, /--ls-box-fill:\s*var\(--ls-brand-fill\)/);
  assert.match(hover, /--ls-box-mark:\s*var\(--ls-on-brand\)/);
  assert.match(hover, /--ls-box-edge:\s*var\(--ls-border-control\)/);
  assert.match(
    body(`${FRAME} .ls-au-remember.ls-check-field:hover input`),
    /background:\s*var\(--ls-bg-field\)/,
  );
  assert.match(
    body(`${FRAME} .ls-au-remember.ls-check-field:hover input:checked`),
    /background:\s*var\(--ls-box-fill\)/,
  );
  // the kit's 4 px grey ring round a hovered box (which a browser also applies while the pointer is over the label) is not drawn here; the keyboard ring stays the box's own
  assert.match(
    body(`${FRAME} .ls-au-remember input:hover:not(:disabled):not(:focus-visible)`),
    /outline:\s*none/,
  );
  // no transition of its own on the row, and the row is still the whole press target (the kit's `.ls-check-field` keeps its width and cursor)
  assert.doesNotMatch(body(`${FRAME} .ls-au-remember`), /transition/);
});
