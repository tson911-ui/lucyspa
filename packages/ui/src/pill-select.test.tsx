import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { installDom } from './dom-harness';

// PillSelect (Owner, 2026-10-24: the approved filter demo, for the whole customer interface): a disclosure button, a dialog named after the control, a radio group of real radios; a filter
// stays open for "Xong", a form value closes at once; Escape closes and gives the focus back; the chosen value shows at once and a new `value` replaces it; no role the control does not have.
const dom = installDom();
const { window } = dom;
after(() => window.close());
const { act, useState } = await import('react');
const { createRoot } = await import('react-dom/client');
const { PillChips, PillSelect } = await import('./pill-select');

const OPTIONS = [
  { value: '', label: 'Tất cả thương hiệu' },
  { value: 'A', label: 'BELIF' },
  { value: 'B', label: 'Lucy' },
];

function mount(node: React.ReactNode) {
  const container = window.document.createElement('div');
  window.document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(node));
  return {
    container,
    rerender: (next: React.ReactNode) => act(() => root.render(next)),
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

const trigger = (container: HTMLElement) =>
  container.querySelector<HTMLButtonElement>('button.ls-ps-trigger')!;
const radios = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
];
const click = (element: Element) =>
  act(() => {
    element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  });

test('closed: a disclosure button named by the control; the panel is not in the page; no menu or listbox role anywhere', () => {
  const view = mount(
    <PillSelect
      label="Thương hiệu"
      value=""
      noneValue=""
      options={OPTIONS}
      onChange={() => undefined}
    />,
  );
  const button = trigger(view.container);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(button.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(
    button.getAttribute('aria-label'),
    'Thương hiệu',
    'nothing chosen: the control name',
  );
  assert.equal(button.textContent, 'Thương hiệu');
  assert.equal(button.hasAttribute('data-selected'), false);
  assert.equal(view.container.querySelector('.ls-ps-panel'), null);
  assert.doesNotMatch(view.container.innerHTML, /role="(menu|menuitem|listbox|option|combobox)"/);
  view.unmount();
});

test('a chosen value is on the trigger (the name says both), tinted, and the panel opens on it with radios in a radio group', () => {
  const view = mount(
    <PillSelect
      label="Thương hiệu"
      value="B"
      noneValue=""
      options={OPTIONS}
      onChange={() => undefined}
    />,
  );
  const button = trigger(view.container);
  assert.equal(button.textContent, 'Lucy');
  assert.equal(button.getAttribute('aria-label'), 'Thương hiệu: Lucy');
  assert.equal(button.getAttribute('data-selected'), 'true');
  click(button);
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  const panel = view.container.querySelector('.ls-ps-panel')!;
  assert.equal(panel.getAttribute('role'), 'dialog');
  assert.equal(panel.getAttribute('aria-label'), 'Thương hiệu');
  assert.equal(button.getAttribute('aria-controls'), panel.id);
  assert.equal(
    panel.querySelector('[role="radiogroup"]')?.getAttribute('aria-label'),
    'Thương hiệu',
  );
  assert.deepEqual(
    radios(view.container).map((radio) => [radio.value, radio.checked]),
    [
      ['', false],
      ['A', false],
      ['B', true],
    ],
  );
  assert.equal(
    view.container.querySelectorAll('.ls-ps-check').length,
    3,
    'a tick is drawn for the chosen row, not colour alone',
  );
  view.unmount();
});

test('filter: choosing applies at once and keeps the panel open; "Đặt lại" returns to the none value; "Xong" closes and gives the focus back', () => {
  const calls: string[] = [];
  const view = mount(
    <PillSelect
      label="Thương hiệu"
      value=""
      noneValue=""
      resetLabel="Đặt lại"
      doneLabel="Xong"
      options={OPTIONS}
      onChange={(value) => calls.push(value)}
    />,
  );
  const button = trigger(view.container);
  click(button);
  assert.equal(view.container.querySelector('.ls-ps-reset'), null, 'nothing to reset yet');
  click(radios(view.container)[1]!);
  assert.deepEqual(calls, ['A']);
  assert.equal(button.getAttribute('aria-expanded'), 'true', 'a filter stays open to compare');
  assert.equal(button.textContent, 'BELIF', 'the choice shows before the parent answers');
  assert.equal(radios(view.container)[1]!.checked, true);
  click(view.container.querySelector('.ls-ps-reset')!);
  assert.deepEqual(calls, ['A', '']);
  assert.equal(button.textContent, 'Thương hiệu');
  act(() => button.focus());
  click(view.container.querySelector('.ls-ps-done')!);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(window.document.activeElement, button);
  view.unmount();
});

test('field: choosing closes the panel at once, returns the focus, and a hidden input carries the value for a form', () => {
  const calls: string[] = [];
  const view = mount(
    <form>
      <PillSelect
        variant="field"
        label="Chi nhánh"
        name="branch"
        value="A"
        options={OPTIONS.slice(1)}
        onChange={(value) => calls.push(value)}
      />
    </form>,
  );
  const button = trigger(view.container);
  assert.equal(
    view.container.querySelector<HTMLInputElement>('input[type="hidden"][name="branch"]')?.value,
    'A',
  );
  click(button);
  assert.equal(
    view.container.querySelector('.ls-ps-heading'),
    null,
    'a form value has no heading, no reset, no "Xong"',
  );
  assert.equal(view.container.querySelector('.ls-ps-done'), null);
  click(radios(view.container)[1]!);
  assert.deepEqual(calls, ['B']);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(window.document.activeElement, button);
  assert.equal(
    view.container.querySelector<HTMLInputElement>('input[type="hidden"][name="branch"]')?.value,
    'B',
  );
  view.unmount();
});

test('field: a press on the row already in use closes the panel too (a radio that is on fires no change; a select closes on it)', () => {
  const calls: string[] = [];
  const view = mount(
    <PillSelect
      variant="field"
      label="Quan hệ"
      value="A"
      options={OPTIONS.slice(1)}
      onChange={(value) => calls.push(value)}
    />,
  );
  const button = trigger(view.container);
  click(button);
  click(radios(view.container)[0]!);
  assert.deepEqual(calls, [], 'nothing changed');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(window.document.activeElement, button);
  view.unmount();
});

test('Escape closes the panel and returns the focus to the trigger; ArrowDown opens it; a press outside closes it', () => {
  const view = mount(
    <PillSelect
      label="Thương hiệu"
      value=""
      noneValue=""
      options={OPTIONS}
      onChange={() => undefined}
    />,
  );
  const button = trigger(view.container);
  act(() => {
    button.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
  });
  assert.equal(button.getAttribute('aria-expanded'), 'true', 'ArrowDown opens');
  act(() => {
    window.document.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
  });
  assert.equal(button.getAttribute('aria-expanded'), 'false', 'Escape closes');
  assert.equal(window.document.activeElement, button);
  click(button);
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  act(() => {
    window.document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  });
  assert.equal(button.getAttribute('aria-expanded'), 'false', 'a press outside closes');
  view.unmount();
});

test("focus leaving the control closes the panel (Tab out), but the blur a press inside the panel causes does not (a tap on a row's words must reach the click)", () => {
  const view = mount(
    <>
      <PillSelect
        label="Thương hiệu"
        value=""
        noneValue=""
        options={OPTIONS}
        onChange={() => undefined}
      />
      <button id="elsewhere" type="button">
        x
      </button>
    </>,
  );
  const button = trigger(view.container);
  const elsewhere = view.container.querySelector<HTMLElement>('#elsewhere')!;
  const leave = (from: Element) =>
    act(() => {
      from.dispatchEvent(
        new window.FocusEvent('focusout', { bubbles: true, relatedTarget: elsewhere }),
      );
    });
  click(button);
  // a press inside the panel: the browser moves the focus to an ancestor outside the control (the page's main), then the click arrives
  act(() => {
    view.container
      .querySelector('.ls-ps-text')!
      .dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  });
  leave(radios(view.container)[0]!);
  assert.equal(button.getAttribute('aria-expanded'), 'true', 'a press inside does not close');
  act(() => {
    window.dispatchEvent(new window.Event('pointerup'));
  });
  leave(radios(view.container)[0]!);
  assert.equal(button.getAttribute('aria-expanded'), 'false', 'Tab out closes');
  view.unmount();
});

test('a quick second choice never shows the first one back: the shown value follows the last choice until the parent value changes', () => {
  function Harness() {
    const [value, setValue] = useState('');
    return (
      <>
        <PillSelect
          label="Thương hiệu"
          value={value}
          noneValue=""
          options={OPTIONS}
          onChange={() => undefined}
        />
        <button id="parent" type="button" onClick={() => setValue('A')}>
          p
        </button>
      </>
    );
  }
  const view = mount(<Harness />);
  const button = trigger(view.container);
  click(button);
  click(radios(view.container)[2]!);
  click(radios(view.container)[1]!);
  assert.equal(button.textContent, 'BELIF', 'the last choice');
  click(view.container.querySelector('#parent')!);
  assert.equal(button.textContent, 'BELIF');
  view.unmount();
});

test('a sub-choice is drawn one step in, with its count; two columns from eight choices; a disabled trigger cannot open', () => {
  const many = Array.from({ length: 9 }, (_, index) => ({
    value: String(index),
    label: `Hãng ${index}`,
  }));
  const view = mount(
    <PillSelect
      label="Danh mục"
      value=""
      options={[
        { value: 'a', label: 'Chăm sóc da', count: 46 },
        { value: 'b', label: 'Serum', indent: true },
      ]}
      onChange={() => undefined}
    />,
  );
  click(trigger(view.container));
  assert.equal(view.container.querySelectorAll('.ls-ps-option-child').length, 1);
  assert.equal(view.container.querySelector('.ls-ps-count')?.textContent, '46');
  assert.equal(view.container.querySelector('.ls-ps-options')?.getAttribute('data-columns'), 'one');
  view.unmount();
  const wide = mount(
    <PillSelect label="Thương hiệu" value="" options={many} onChange={() => undefined} />,
  );
  click(trigger(wide.container));
  assert.equal(wide.container.querySelector('.ls-ps-options')?.getAttribute('data-columns'), 'two');
  wide.unmount();
  const off = mount(
    <PillSelect label="x" value="" options={OPTIONS} disabled onChange={() => undefined} />,
  );
  assert.equal(trigger(off.container).disabled, true);
  off.unmount();
});

test('chips: one removable chip each, named for a reader, and one clear-all; nothing at all when nothing is applied', () => {
  const removed: string[] = [];
  let cleared = 0;
  const view = mount(
    <PillChips
      label="Bộ lọc đang chọn"
      clearLabel="Xóa bộ lọc"
      onClear={() => (cleared += 1)}
      chips={[
        {
          key: 'brand',
          text: 'Lucy',
          removeLabel: 'Bỏ lọc Thương hiệu: Lucy',
          onRemove: () => removed.push('brand'),
        },
      ]}
    />,
  );
  const chip = view.container.querySelector<HTMLButtonElement>('.ls-ps-chip')!;
  assert.equal(chip.getAttribute('aria-label'), 'Bỏ lọc Thương hiệu: Lucy');
  assert.equal(chip.textContent, 'Lucy');
  click(chip);
  click(view.container.querySelector('.ls-ps-clear')!);
  assert.deepEqual(removed, ['brand']);
  assert.equal(cleared, 1);
  view.rerender(<PillChips label="x" clearLabel="y" onClear={() => undefined} chips={[]} />);
  assert.equal(view.container.innerHTML, '');
  view.unmount();
});
