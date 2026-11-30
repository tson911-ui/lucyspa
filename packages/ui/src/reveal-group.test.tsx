import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { installDom } from './dom-harness';

// Scroll smoothness (2026-11-30): an item that waits below the fold is held at an opacity no eye can see but that is not 0, because a fully transparent box is not painted and its first raster then
// fell in the frames of the visitor's first scroll (measured on lucyspa.vn).
const dom = installDom();
const { window } = dom;
after(() => window.close());
const { holdOpacity } = await import('./reveal-group');

test('the hold opacity is read from the token and is never 0 when the token is missing or unreasonable', () => {
  const doc = window.document;
  doc.body.innerHTML =
    '<div id="a"></div><div id="b" style="--ls-reveal-hold-opacity: 0.004"></div><div id="c" style="--ls-reveal-hold-opacity: 0.5"></div>';
  assert.equal(holdOpacity(doc.getElementById('a')!), 0.002);
  assert.equal(holdOpacity(doc.getElementById('b')!), 0.004);
  assert.equal(holdOpacity(doc.getElementById('c')!), 0.002);
});

test('RevealGroup hides with the hold opacity, never with opacity 0', () => {
  const source = readFileSync(new URL('reveal-group.tsx', import.meta.url), 'utf8');
  assert.match(source, /kit\.gsap\.set\(waiting, \{ opacity: hold, y: distance \}\)/);
  assert.doesNotMatch(source, /gsap\.set\(waiting, \{ opacity: 0\b/);
});
