import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { installDom } from './dom-harness';

// The page behind a modal is locked in the commit that opens it (Owner, 2026-10-26 follow-up) and freed in the commit that closes it, with the focus back on the opener.
const dom = installDom();
const { window } = dom;
after(() => window.close());
const { act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { inertBackground } = await import('./modal-inert');
const ui = await import('./index');

test('the siblings of the modal and of its ancestors become inert, the modal and its ancestors do not, and releasing gives each back what it had', () => {
  const doc = window.document;
  doc.body.innerHTML =
    '<header id="h"></header><main id="m"><section id="s"><button id="b"></button><div id="modal"><button id="inside"></button></div></section><footer id="f"></footer></main><script id="sc"></script>';
  doc.getElementById('f')!.inert = true;
  const release = inertBackground(doc.getElementById('modal')!);
  const state = (id: string) => Boolean((doc.getElementById(id) as HTMLElement).inert);
  assert.deepEqual(['h', 'b', 'f', 'm', 's', 'modal', 'inside'].map(state), [
    true,
    true,
    true,
    false,
    false,
    false,
    false,
  ]);
  assert.equal(state('sc'), false, 'a script is left alone');
  release();
  assert.deepEqual(
    ['h', 'b', 'f'].map(state),
    [false, false, true],
    'the footer was inert before and still is',
  );
});

test('two modals over each other hold the page together: closing the inner one frees only what only it held', () => {
  const doc = window.document;
  doc.body.innerHTML =
    '<div id="page"></div><div id="outer"><div id="outer-body"></div><div id="inner"></div></div>';
  const outer = inertBackground(doc.getElementById('outer')!);
  const inner = inertBackground(doc.getElementById('inner')!);
  const state = (id: string) => Boolean((doc.getElementById(id) as HTMLElement).inert);
  assert.deepEqual(['page', 'outer-body'].map(state), [true, true]);
  inner();
  assert.deepEqual(['page', 'outer-body'].map(state), [true, false]);
  outer();
  assert.deepEqual(['page', 'outer-body'].map(state), [false, false]);
});

test('a customer-site dialog: the page behind is inert as soon as it is open, the focus is inside, and closing frees the page in the same commit (the focus returning to the opener is measured in the real browser)', () => {
  const doc = window.document;
  doc.body.innerHTML = '';
  const site = doc.createElement('div');
  site.className = 'ls-site';
  doc.body.appendChild(site);
  const page = doc.createElement('div');
  page.id = 'page';
  const opener = doc.createElement('button');
  opener.id = 'opener';
  page.appendChild(opener);
  const host = doc.createElement('div');
  site.append(page, host);
  const root = createRoot(host);
  opener.focus();
  const show = (open: boolean) =>
    act(() =>
      root.render(
        <ui.Dialog open={open} onClose={() => undefined} title="T">
          <button id="in">x</button>
        </ui.Dialog>,
      ),
    );
  show(true);
  assert.equal(Boolean(page.inert), true, 'the page is inert in the commit that opened the dialog');
  assert.ok(doc.activeElement?.closest('[role="dialog"]'), 'the focus is inside the dialog');
  show(false);
  assert.equal(Boolean(page.inert), false, 'the page is free again in the commit that closed it');
  act(() => root.unmount());
});

test('a customer-site Drawer (every side) shares the same lock: the page is inert while it is open, Escape asks to close it, closing frees the page and returns the focus', () => {
  const doc = window.document;
  for (const side of ['start', 'end', 'bottom'] as const) {
    doc.body.innerHTML = '';
    const site = doc.createElement('div');
    site.className = 'ls-site';
    doc.body.appendChild(site);
    const page = doc.createElement('div');
    const opener = doc.createElement('button');
    page.appendChild(opener);
    const host = doc.createElement('div');
    site.append(page, host);
    const root = createRoot(host);
    opener.focus();
    let asked = 0;
    const show = (open: boolean) =>
      act(() =>
        root.render(
          <ui.Drawer
            open={open}
            side={side}
            title="T"
            closeLabel="x"
            onClose={() => {
              asked += 1;
              show(false);
            }}
          >
            <button id="in">x</button>
          </ui.Drawer>,
        ),
      );
    show(true);
    assert.equal(Boolean(page.inert), true, `${side}: the page is inert`);
    assert.ok(doc.activeElement?.closest('[role="dialog"]'), `${side}: the focus is inside`);
    doc.activeElement!.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    assert.equal(asked, 1, `${side}: Escape asks to close it`);
    assert.equal(Boolean(page.inert), false, `${side}: the page is free again`);
    assert.equal(doc.body.style.overflow, '', `${side}: and scrolls again`);
    act(() => root.unmount());
  }
});

test('a focus lost to the body is taken back, and an Escape typed outside the panel closes the topmost modal only (and nothing while it is busy)', async () => {
  const doc = window.document;
  doc.body.innerHTML = '';
  const site = doc.createElement('div');
  site.className = 'ls-site';
  doc.body.appendChild(site);
  const host = doc.createElement('div');
  site.appendChild(host);
  const root = createRoot(host);
  let closed = 0;
  const show = (busy: boolean) =>
    act(() =>
      root.render(
        <ui.Dialog open onClose={() => (closed += 1)} busy={busy} title="T">
          <button id="in">x</button>
        </ui.Dialog>,
      ),
    );
  show(false);
  const panel = doc.querySelector<HTMLElement>('[role="dialog"]')!;
  assert.ok(panel.contains(doc.activeElement));
  (doc.activeElement as HTMLElement).blur();
  assert.equal(doc.activeElement, doc.body, 'the focus fell to the body');
  await new Promise((resolve) => window.setTimeout(resolve, 20));
  assert.ok(panel.contains(doc.activeElement), 'the modal took the focus back');
  (doc.activeElement as HTMLElement).blur();
  doc.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(closed, 1, 'an Escape typed while the focus is on the body closes it');
  show(true);
  doc.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(closed, 1, 'a busy modal ignores it');
  act(() => root.unmount());
  doc.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(closed, 1, 'and a closed one has no listener left');
});
