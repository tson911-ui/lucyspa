import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { installDom } from './dom-harness';

// The phone's bottom sheet (a Popover below the phone width) on the customer site (Owner, 2026-10-27): the page behind is inert and does not scroll while it is open, a press beside it only dismisses it,
// and the click that ends the gesture does not reach what lies under it. A floating panel above the phone width swallows that click too. On the staff screens nothing of this applies.
const dom = installDom();
const { window } = dom;
after(() => window.close());
const { act, createRef } = await import('react');
const { createRoot } = await import('react-dom/client');
const { Popover } = await import('./popover');

function phone(on: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: on && query.includes('max-width'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
    }),
  });
}

function setup(customer: boolean) {
  const doc = window.document;
  doc.body.innerHTML = '';
  const site = doc.createElement('div');
  if (customer) site.className = 'ls-site';
  doc.body.appendChild(site);
  const page = doc.createElement('main');
  const link = doc.createElement('a');
  link.href = '#behind';
  page.appendChild(link);
  const host = doc.createElement('div');
  site.append(page, host);
  const root = createRoot(host);
  const anchorRef = createRef<HTMLButtonElement>();
  let closed = 0;
  const render = (open: boolean) =>
    act(() =>
      root.render(
        <div>
          <button ref={anchorRef} id="trigger">
            t
          </button>
          <Popover
            open={open}
            anchorRef={anchorRef}
            role="dialog"
            label="x"
            onClose={() => {
              closed += 1;
              render(false);
            }}
          >
            <button id="inside">in</button>
          </Popover>
        </div>,
      ),
    );
  return { doc, page, link, render, root, closes: () => closed };
}

const pointer = (target: Element) =>
  act(() => {
    target.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true }));
  });
const click = (target: Element) => {
  const event = new window.MouseEvent('click', { bubbles: true, cancelable: true });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
};

test('a sheet on the customer site: the page behind is inert and the trigger stays live; a press beside it does nothing, the click dismisses it and is swallowed; closing gives the page back', () => {
  phone(true);
  const s = setup(true);
  s.render(true);
  const panel = s.doc.querySelector('.ls-popover')!;
  assert.ok(
    panel.classList.contains('ls-popover-sheet'),
    'below the phone width the panel is a sheet',
  );
  assert.equal(Boolean(s.page.inert), true, 'the page behind is inert while the sheet is open');
  assert.equal(
    Boolean((s.doc.getElementById('trigger') as HTMLElement).inert),
    false,
    'the trigger stays live',
  );
  assert.equal(s.doc.body.style.overflow, 'hidden', 'the page does not scroll');
  assert.equal(panel.getAttribute('aria-modal'), 'true');
  pointer(s.page);
  assert.equal(s.closes(), 0, 'the press beside the sheet does not close it: the click does');
  const event = click(s.page);
  assert.equal(s.closes(), 1);
  assert.equal(event.defaultPrevented, true, 'and the click is swallowed');
  assert.equal(Boolean(s.page.inert), false, 'closing gives the page back');
  assert.equal(s.doc.body.style.overflow, '', 'and the scroll');
  act(() => s.root.unmount());
});

test('a floating panel above the phone width is not modal, but the click after a press outside is swallowed once; a press inside is never', () => {
  phone(false);
  const s = setup(true);
  s.render(true);
  const panel = s.doc.querySelector('.ls-popover')!;
  assert.equal(panel.classList.contains('ls-popover-sheet'), false);
  assert.equal(Boolean(s.page.inert), false, 'no lock on a desktop panel');
  pointer(s.doc.getElementById('inside')!);
  assert.equal(s.closes(), 0, 'a press inside keeps it open');
  pointer(s.link);
  assert.equal(s.closes(), 1, 'a press outside dismisses it');
  const event = click(s.link);
  assert.equal(
    event.defaultPrevented,
    true,
    'and the click on the link under the pointer is swallowed',
  );
  assert.equal(click(s.link).defaultPrevented, false, 'only that one');
  act(() => s.root.unmount());
});

test('the staff screens keep the plain popover: no lock, no swallowed click', () => {
  phone(true);
  const s = setup(false);
  s.render(true);
  assert.equal(Boolean(s.page.inert), false);
  assert.equal(s.doc.body.style.overflow, '');
  pointer(s.link);
  assert.equal(s.closes(), 1, 'a press outside closes it at once');
  assert.equal(click(s.link).defaultPrevented, false);
  act(() => s.root.unmount());
});
