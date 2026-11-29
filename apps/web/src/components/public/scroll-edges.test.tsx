import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChipRail } from './chip-rail';

const source = readFileSync(new URL('scroll-edges.ts', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

// Owner, 2026-10-21: on /services a tap on any link did not navigate in about one load in four. The cause was the chip rail's
// scroll-edge hook: it measured in a useEffect and called setState with the result. When that effect ran in the passive-effect flush
// of an idle-priority hydration commit, React kept an idle-lane update it never finished and a transition lane behind it: tens of
// thousands of empty commits a second, and no navigation ever committed. The position lives in the DOM, so it is an external store:
// a store update is always synchronous. The browser proof is `node scripts/nav-stall-check.mjs` (it fails on the old hook); jsdom has no
// idle-priority hydration, so a unit test can only pin the design and the server markup.
test('useScrollEdges reads the DOM as an external store: no useState or useEffect (the setState-in-an-effect version stalled navigation)', () => {
  assert.match(source, /useSyncExternalStore\(/);
  assert.doesNotMatch(source, /\buseState\b/, 'no state copy of a DOM measurement');
  assert.doesNotMatch(source, /\buseEffect\b/, 'no effect that measures and sets state');
  assert.doesNotMatch(source, /\bsetEdge\b/);
  assert.match(
    source,
    /addEventListener\('scroll'/,
    'the row is listened to by the store, not by an onScroll prop',
  );
  assert.match(
    source,
    /\(\) => NOTHING_TO_SCROLL\)/,
    'the server snapshot is "nothing to scroll": both arrows hidden, as drawn before',
  );
});

// Owner, 2026-10-22 (interaction group 1): the chosen chip is marked by a shape that glides to it. The shape's place is a measurement of the DOM, so it is the second state in this rail,
// and the first one stalled navigation. This pins the safe shape: the measure runs in a LAYOUT effect (synchronous, never left in an idle lane), a state is set only when the chip or a
// number changed (so a measure that finds nothing new commits nothing), and the server markup draws no mark and no data-mark (the chosen chip paints its own fill until the browser has
// measured). The browser proofs are `scripts/nav-stall-check.mjs` and the commit counts of .local/boutique/step4/svc-commit-probe.py.
test('the chip rail mark measures in a layout effect and sets state only on a change; the server markup has no mark', () => {
  const rail = readFileSync(new URL('chip-rail.tsx', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  assert.match(rail, /useLayoutEffect\(/);
  assert.doesNotMatch(rail, /\buseEffect\b/, 'no passive effect that sets state');
  assert.match(
    rail,
    /setMark\(\(old\) =>/,
    'the state is set from the previous one, so equal numbers keep it',
  );
  assert.match(rail, /new ResizeObserver\(/);
  assert.match(rail, /observer\.disconnect\(\)/, 'the observer is released with the effect');
  const markup = renderToStaticMarkup(
    <ChipRail label="Nhóm dịch vụ" previous="Trước" next="Sau">
      <span aria-current="true">Tất cả</span>
      <span>Gội đầu</span>
    </ChipRail>,
  );
  assert.doesNotMatch(markup, /ls-pills-mark|data-mark/);
});

test('the chip rail server markup has both edges set and both arrows hidden until the browser has measured', () => {
  const markup = renderToStaticMarkup(
    <ChipRail label="Nhóm dịch vụ" previous="Trước" next="Sau">
      <span>Tất cả</span>
      <span>Gội đầu</span>
    </ChipRail>,
  );
  assert.match(markup, /class="ls-rail" data-start="true" data-end="true"/);
  assert.equal(markup.match(/class="ls-rail-arrow"[^>]*hidden=""/g)?.length, 2);
  assert.doesNotMatch(markup, /onScroll|onscroll/);
  assert.match(markup, /<nav class="ls-pills" aria-label="Nhóm dịch vụ">/);
});
