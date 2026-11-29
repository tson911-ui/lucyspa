import { STUCK_ON_PX, SURFACE_ON_PX, surfaceNext } from '@lucy-spa/ui';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  HEADER_PREPAINT_CODE,
  HEADER_PREPAINT_ON_PX,
  HEADER_PREPAINT_STUCK_PX,
} from './header-prepaint';

// New (Owner, 2026-10-29, the header surface): the inline script that gives the bar its state before the first paint and the controller that keeps it afterwards must agree, or a page that opens scrolled
// would draw one state and then switch. The script's thresholds are those of the pure rule, and its code, run against a stand-in page, sets the attribute exactly where the rule says it is on.
test('the first-paint script uses the thresholds of the surface rule', () => {
  assert.equal(HEADER_PREPAINT_ON_PX, SURFACE_ON_PX);
  assert.equal(HEADER_PREPAINT_STUCK_PX, STUCK_ON_PX);
});

function run(scrolled: number, headerTop: number, scroller: boolean) {
  const attributes = new Map<string, string>();
  const listeners: { type: string; fn: () => void }[] = [];
  const header = {
    getBoundingClientRect: () => ({ top: headerTop }),
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
  };
  const shell = {
    scrollTop: scrolled,
    getBoundingClientRect: () => ({ top: 0 }),
  };
  const fakeWindow = {
    scrollY: scroller ? 0 : scrolled,
    addEventListener: (type: string, fn: () => void) => listeners.push({ type, fn }),
    removeEventListener: () => undefined,
    __lsHeaderStop: undefined as undefined | (() => void),
  };
  const fakeDocument = {
    querySelector: (selector: string) =>
      selector === '.ls-site-header' ? header : scroller ? shell : null,
  };
  const style = (element: unknown) =>
    element === shell ? { overflowY: 'auto' } : { top: '0px', overflowY: 'visible' };
  new Function('document', 'window', 'getComputedStyle', HEADER_PREPAINT_CODE)(
    fakeDocument,
    fakeWindow,
    style,
  );
  return { attributes, listeners, fakeWindow };
}

test('the first-paint script sets data-scrolled where the rule does, on the window and on the phone shell', () => {
  for (const scroller of [false, true]) {
    for (const [scrolled, gap] of [
      [0, 0],
      [SURFACE_ON_PX - 1, 0],
      [SURFACE_ON_PX, 0],
      [600, 0],
      [600, 14],
      [30, STUCK_ON_PX],
    ] as const) {
      const { attributes } = run(scrolled, gap, scroller);
      assert.equal(
        attributes.get('data-scrolled') === 'true',
        surfaceNext(false, scrolled, gap),
        `scrolled ${scrolled}, gap ${gap}, ${scroller ? 'shell' : 'window'}`,
      );
    }
  }
});

test('the script keeps listening to the scroll until the controller takes over, then lets go', () => {
  const { listeners, fakeWindow } = run(0, 0, false);
  assert.equal(listeners.length, 1);
  assert.equal(listeners[0]!.type, 'scroll');
  assert.equal(typeof fakeWindow.__lsHeaderStop, 'function');
});
