import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { installDom } from './dom-harness';

// A panel that is hidden when it opens (its first placement is a frame old) cannot take the focus; the focus is tried again for a few frames until it is inside (reduced motion left it on the trigger).
const dom = installDom();
const { window } = dom;
after(() => window.close());
const frames: (() => void)[] = [];
Object.assign(globalThis, {
  document: window.document,
  requestAnimationFrame: (callback: () => void) => frames.push(callback),
  cancelAnimationFrame: (id: number) => {
    frames[id - 1] = () => undefined;
  },
});
const { focusWhenReady } = await import('./focus-ready');
const tick = () => {
  const next = frames.splice(0);
  for (const callback of next) callback();
};

test('the focus is tried again each frame until it lands inside the panel, and stops there', () => {
  const doc = window.document;
  doc.body.innerHTML =
    '<button id="trigger">t</button><div id="panel"><button id="row">r</button></div>';
  const trigger = doc.getElementById('trigger')!;
  const panel = doc.getElementById('panel')!;
  const row = doc.getElementById('row')!;
  trigger.focus();
  let visible = false;
  const realFocus = row.focus.bind(row);
  let attempts = 0;
  row.focus = () => {
    attempts += 1;
    if (visible) realFocus();
  };
  focusWhenReady(
    () => row,
    () => panel,
  );
  tick();
  assert.equal(doc.activeElement, trigger, 'the first frame found the panel hidden');
  tick();
  visible = true;
  tick();
  assert.equal(doc.activeElement, row, 'the focus is inside once the panel can take it');
  const done = attempts;
  tick();
  tick();
  assert.equal(attempts, done, 'and it stops trying');
});

test('it gives up after a few frames (a panel that never shows) and can be cancelled', () => {
  const doc = window.document;
  doc.body.innerHTML = '<div id="panel"><button id="row">r</button></div>';
  const row = doc.getElementById('row')!;
  let attempts = 0;
  row.focus = () => {
    attempts += 1;
  };
  focusWhenReady(
    () => row,
    () => doc.getElementById('panel'),
    3,
  );
  for (let i = 0; i < 10; i += 1) tick();
  assert.equal(attempts, 3);
  attempts = 0;
  const cancel = focusWhenReady(
    () => row,
    () => doc.getElementById('panel'),
  );
  cancel();
  tick();
  assert.equal(attempts, 0, 'cancelled before the first frame: no attempt');
});
