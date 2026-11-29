import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { flipSignature, planFlip, type FlipBox } from './flip-core';

// The layout move of a list that changes in place (Owner, 2026-10-26, tenth-order completion pass): the arithmetic (pure) and the pins that keep the tracker honest (no clone, GSAP
// core only, customer frame only, nothing under reduced motion).
const view = { top: 0, height: 900 };
const box = (x: number, y: number, height = 300): FlipBox => ({ x, y, height });
const map = (entries: Record<string, FlipBox>) => new Map(Object.entries(entries));

test('a card in both lists that moved glides from where it was (old minus new); one that did not move is left alone', () => {
  const plan = planFlip(
    map({ a: box(0, 100), b: box(400, 100), c: box(800, 100) }),
    map({ a: box(0, 100), b: box(0, 100 + 320), c: box(400, 100) }),
    view,
  );
  assert.deepEqual(plan.moves, [
    { key: 'b', dx: 400, dy: -320 },
    { key: 'c', dx: 400, dy: 0 },
  ]);
  assert.deepEqual(plan.entering, []);
});

test('a move under the rounding of a layout read (2 px) is no move', () => {
  const plan = planFlip(map({ a: box(10, 100) }), map({ a: box(11, 101) }), view);
  assert.deepEqual(plan.moves, []);
});

test('a new card that is on screen comes in; one below the window just appears (no flight, no hidden hole); cards that left plan nothing', () => {
  const plan = planFlip(
    map({ a: box(0, 100), gone: box(400, 100) }),
    map({ a: box(0, 100), fresh: box(400, 100), far: box(0, 4000) }),
    view,
  );
  assert.deepEqual(plan.entering, ['fresh']);
  assert.deepEqual(plan.moves, []);
});

test('a card that was or is far off screen, or that would fly more than a window and a fifth, is not animated', () => {
  const plan = planFlip(
    map({ near: box(0, 100), was: box(0, 5000), long: box(0, 1100) }),
    map({ near: box(0, 700), was: box(0, 100), long: box(0, -200) }),
    view,
  );
  assert.deepEqual(plan.moves, [{ key: 'near', dx: 0, dy: -600 }]);
});

test('the first draw (nothing before) and a window with no height plan nothing', () => {
  assert.deepEqual(planFlip(new Map(), map({ a: box(0, 0) }), view), { moves: [], entering: [] });
  assert.deepEqual(planFlip(map({ a: box(0, 0) }), map({ a: box(9, 9) }), { top: 0, height: 0 }), {
    moves: [],
    entering: [],
  });
});

test('a card that only touches the window (above its top edge by less than the reach) still counts as on screen; the window scrolled down moves the window, not the cards', () => {
  const scrolled = { top: 2000, height: 900 };
  const plan = planFlip(map({ a: box(0, 1600) }), map({ a: box(400, 1600) }), scrolled);
  assert.deepEqual(plan.moves, [{ key: 'a', dx: -400, dy: 0 }]);
});

test('the signature is the keys in order with the extra part: the same set in another order is another signature', () => {
  assert.equal(flipSignature(['a', 'b'], '1'), '1|a,b');
  assert.notEqual(flipSignature(['a', 'b']), flipSignature(['b', 'a']));
});

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');

test('the tracker draws nothing, clones nothing, moves nothing but transform and opacity through the kit, and is for the customer frame only', () => {
  const source = read('flip-group.tsx');
  assert.match(source, /return null;/);
  assert.doesNotMatch(source, /cloneNode|createElement|appendChild|insertAdjacent|innerHTML/);
  assert.doesNotMatch(source, /from 'gsap|import\('gsap|ScrollTrigger/);
  assert.match(source, /useMotion\(\)/);
  assert.match(source, /if \(!motion\.enabled\) return undefined;/);
  assert.match(source, /document\.querySelector\('\.ls-site'\)/);
  assert.match(source, /justTraversed\(\)/);
  assert.match(source, /duration\('enter'\)/);
  assert.match(source, /offsetLeft/);
  assert.match(source, /offsetTop/);
  // Properties tweened: x, y, opacity (the kit's guard drops the rest).
  assert.doesNotMatch(source, /\bscale:|\bwidth:|\bautoAlpha:/);
});

test('the lists that glide mark their cards and place the tracker; nothing in POS or admin does', () => {
  const services = readFileSync(
    new URL('../../../apps/web/src/components/public/services-list.tsx', import.meta.url),
    'utf8',
  );
  assert.match(services, /data-flip-key=\{item\.code\}/);
  assert.match(services, /<FlipTracker/);
  const products = readFileSync(
    new URL('../../../apps/web/src/components/public/products-view.tsx', import.meta.url),
    'utf8',
  );
  assert.match(products, /data-flip-key=\{card\.code\}/);
  assert.match(products, /<FlipTracker/);
  // The account, cart and booking lists that change in place (state chips, a removed line, the category chips and search, the guests, the notification feed).
  const web = (name: string) =>
    readFileSync(new URL(`../../../apps/web/src/components/${name}`, import.meta.url), 'utf8');
  // Migration (Owner, 2026-11-01): the booking's service rows moved out of `book.tsx` into `booking-services.tsx` (the picker), so the rows are marked there while `book.tsx` keeps the tracker (it reads every
  // `data-flip-key` of the page, wherever the rows are drawn) and the guests' rows. The requirement is the same: every list that changes in place marks its rows and the screen places the tracker.
  const lists: [string, RegExp][] = [
    ['shop/orders-screens.tsx', /data-flip-key=\{item\.id\}/],
    ['shop/cart-screen.tsx', /data-flip-key=\{line\.variantId\}/],
    ['customer/booking-services.tsx', /data-flip-key=\{service\.id\}/],
    ['customer/screens/book.tsx', /data-flip-key=\{person\.key\}/],
    ['notifications/inbox.tsx', /data-flip-key=\{item\.id\}/],
  ];
  for (const [file, key] of lists) {
    const source = web(file);
    assert.match(source, key, `${file} marks its rows`);
    if (file !== 'customer/booking-services.tsx') {
      assert.match(source, /<FlipTracker/, `${file} places the tracker`);
    }
  }
  assert.match(web('customer/screens/book.tsx'), /signature=\{flipSignature\(\s*pick\.visible/);
});
