'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from './cx';
import { nextTabIndex, type TabKey } from './paging-core';

export interface TabItem {
  id: string;
  label: string;
  /** Content of the panel; only the selected tab's panel is rendered. */
  panel: ReactNode;
  disabled?: boolean | undefined;
}

const KEYS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

/**
 * Tabs with roving focus (WAI-ARIA tabs pattern, automatic activation): Left/Right move and select,
 * Home/End jump, disabled tabs are skipped, and Tab leaves the list into the panel. Controlled with
 * `value` + `onChange` (for example from the URL) or uncontrolled with `defaultValue`.
 */
export function Tabs({
  tabs,
  value,
  defaultValue,
  onChange,
  label,
  className,
  indicator = false,
}: {
  tabs: readonly TabItem[];
  value?: string | undefined;
  defaultValue?: string | undefined;
  onChange?: ((id: string) => void) | undefined;
  /** Accessible name of the tab list. */
  label: string;
  className?: string | undefined;
  /**
   * Draws one underline that glides under the chosen tab (the customer product tabs). It is placed from numbers measured here (a ref and
   * custom properties, no state), glides only when the chosen tab changed (a resize or a late font moves it at once), and is a decoration:
   * the stylesheet shows it only inside a surface that asks for it, otherwise the chosen tab keeps its own look.
   */
  indicator?: boolean | undefined;
}) {
  const base = useId();
  const [own, setOwn] = useState(defaultValue ?? tabs.find((tab) => !tab.disabled)?.id);
  const requested = value ?? own;
  // An unknown or disabled selection falls back to the first enabled tab.
  const selectedTab =
    tabs.find((tab) => tab.id === requested && !tab.disabled) ?? tabs.find((tab) => !tab.disabled);
  const selected = selectedTab?.id;
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const list = useRef<HTMLDivElement | null>(null);
  const bar = useRef<HTMLSpanElement | null>(null);
  const placedFor = useRef<string | undefined>(undefined);
  const selectedIndex = tabs.findIndex((tab) => tab.id === selected);
  const tabCount = tabs.length;

  useLayoutEffect(() => {
    const strip = list.current;
    const mark = bar.current;
    if (!indicator || !strip || !mark) return;
    let x = Number.NaN;
    let w = Number.NaN;
    const place = (glide: boolean) => {
      const button = buttons.current[selectedIndex];
      if (!button) return;
      // A measure that finds the same numbers (the observer's first call, a size change of something else) must not end a glide in flight.
      if (button.offsetLeft === x && button.offsetWidth === w) return;
      x = button.offsetLeft;
      w = button.offsetWidth;
      if (glide) mark.dataset['glide'] = 'true';
      else delete mark.dataset['glide'];
      strip.style.setProperty('--ls-tab-x', `${x}px`);
      strip.style.setProperty('--ls-tab-w', `${w}px`);
      strip.dataset['indicator'] = 'on';
    };
    place(placedFor.current !== undefined && placedFor.current !== selected);
    placedFor.current = selected;
    const observer = new ResizeObserver(() => place(false));
    observer.observe(strip);
    for (const button of buttons.current) if (button) observer.observe(button);
    return () => {
      observer.disconnect();
    };
  }, [indicator, selected, selectedIndex, tabCount]);

  // On a narrow screen the strip scrolls: bring the selected tab fully into view (the strip only, never the page).
  useEffect(() => {
    const button = buttons.current[tabs.findIndex((tab) => tab.id === selected)];
    const list = button?.parentElement;
    if (!button || !list || list.scrollWidth <= list.clientWidth) return;
    const listBox = list.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    const left = box.left - listBox.left + list.scrollLeft;
    if (left < list.scrollLeft) list.scrollLeft = left;
    else if (left + box.width > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = left + box.width - list.clientWidth;
    }
  }, [selected]);

  function select(id: string) {
    if (value === undefined) setOwn(id);
    onChange?.(id);
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (!KEYS.includes(event.key)) return;
    const target = nextTabIndex(tabs, index, event.key as TabKey);
    if (target < 0) return;
    event.preventDefault();
    buttons.current[target]?.focus();
    const tab = tabs[target];
    if (tab) select(tab.id);
  }

  return (
    <div className={cx('ls-tabs', className)}>
      <div ref={list} className="ls-tablist" role="tablist" aria-label={label}>
        {tabs.map((tab, index) => {
          const active = tab.id === selected;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              className={cx('ls-tab', active && 'ls-tab-active')}
              aria-selected={active}
              aria-controls={active ? `${base}-panel` : undefined}
              disabled={tab.disabled}
              tabIndex={active ? 0 : -1}
              onClick={() => select(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {tab.label}
            </button>
          );
        })}
        {indicator ? <span ref={bar} className="ls-tab-indicator" aria-hidden="true" /> : null}
      </div>
      {selectedTab ? (
        <div
          role="tabpanel"
          id={`${base}-panel`}
          className="ls-tabpanel"
          aria-labelledby={`${base}-tab-${selectedTab.id}`}
          tabIndex={0}
        >
          {selectedTab.panel}
        </div>
      ) : null}
    </div>
  );
}
