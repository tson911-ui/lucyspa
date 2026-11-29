import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { BookingCalendar } from './booking-calendar';

// The calendar of the booking's third step (25 PNG pair): a grid of buttons, only the bookable days can be chosen, the chosen day is pressed.

const props = {
  first: '2026-10-21',
  last: '2026-12-20',
  locale: 'vi' as const,
  label: 'Chọn ngày',
  previousLabel: 'Tháng trước',
  nextLabel: 'Tháng sau',
  onChoose: () => undefined,
};

test('the month, the Monday-first heads, only the bookable days enabled, the chosen day pressed and the one tab stop on it', () => {
  const html = renderToStaticMarkup(<BookingCalendar {...props} value="2026-10-28" />);
  assert.match(html, /role="group"[^>]*aria-label="Chọn ngày"/);
  assert.match(html, /Tháng 10, 2026/);
  for (const head of ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']) {
    assert.match(html, new RegExp(`<span[^>]*role="columnheader"[^>]*>${head}</span>`), head);
  }
  // Before the first bookable day: disabled; the first bookable day: enabled.
  assert.match(html, /<button[^>]*data-date="2026-10-20"[^>]*disabled=""/);
  assert.doesNotMatch(html, /<button[^>]*data-date="2026-10-21"[^>]*disabled=""/);
  // The chosen day is pressed and is the only one in the tab order; each day's name is its full date.
  assert.match(
    html,
    /<button[^>]*aria-pressed="true"[^>]*data-date="2026-10-28"|<button[^>]*data-date="2026-10-28"[^>]*aria-pressed="true"/,
  );
  assert.equal(html.match(/tabindex="0"/g)?.length, 1);
  assert.match(html, /aria-label="Thứ Tư, 28 tháng 10,? (năm )?2026"/);
  // The first bookable month has no earlier month to go to; the next one is there.
  assert.match(html, /<button[^>]*aria-label="Tháng trước"[^>]*disabled=""/);
  assert.doesNotMatch(html, /<button[^>]*aria-label="Tháng sau"[^>]*disabled=""/);
  // Days of the neighbouring months are drawn faded and are not buttons.
  assert.doesNotMatch(html, /data-date="2026-09-30"/);
});

test('with no day chosen the first bookable day takes the tab stop; English heads and month name', () => {
  const html = renderToStaticMarkup(<BookingCalendar {...props} locale="en" value="" />);
  assert.match(html, /October 2026/);
  assert.match(html, /role="columnheader"[^>]*>Mon<\/span>/);
  assert.match(
    html,
    /tabindex="0"[^>]*>21<\/button>|data-date="2026-10-21"[^>]*tabindex="0"|tabindex="0"[^>]*data-date="2026-10-21"/,
  );
  assert.equal(html.match(/tabindex="0"/g)?.length, 1);
});
