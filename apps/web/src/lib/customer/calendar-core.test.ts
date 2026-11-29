import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays,
  addMonths,
  clampDate,
  monthWeeks,
  moveFocus,
  parseDate,
  weekdayIndex,
} from './calendar-core';

// The calendar of the booking's third step: calendar arithmetic only, on business dates, so a browser's time zone can never move a day.

test('a date is read strictly and its weekday is Monday-first', () => {
  assert.deepEqual(parseDate('2026-10-21'), { year: 2026, month: 10, day: 21 });
  assert.equal(parseDate('2026-02-30'), null);
  assert.equal(parseDate('2026-2-3'), null);
  assert.equal(weekdayIndex('2026-10-19'), 0, 'Monday');
  assert.equal(weekdayIndex('2026-10-25'), 6, 'Sunday');
  assert.equal(weekdayIndex('2024-02-29'), 3, 'a leap day, Thursday');
});

test('days and months carry over, a short month pulls the day back', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2024-02-28', 2), '2024-03-01');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(addMonths('2026-12-15', 1), '2027-01-15');
  assert.equal(addMonths('2026-01-15', -2), '2025-11-15');
});

test('the month grid: Monday first, whole weeks, outside days marked, days outside the bookable range disabled', () => {
  const weeks = monthWeeks('2026-10-21', '2026-10-21', '2026-11-05');
  // 1 October 2026 is a Thursday: the first row starts on Monday 28 September.
  assert.equal(weeks[0]?.[0]?.date, '2026-09-28');
  assert.equal(weeks[0]?.[0]?.outside, true);
  assert.equal(weeks[0]?.[3]?.date, '2026-10-01');
  assert.equal(weeks[0]?.[3]?.outside, false);
  assert.equal(weeks.length, 5);
  for (const week of weeks) assert.equal(week.length, 7);
  const cells = weeks.flat();
  assert.equal(
    cells.find((cell) => cell.date === '2026-10-20')?.disabled,
    true,
    'before the first bookable day',
  );
  assert.equal(
    cells.find((cell) => cell.date === '2026-10-21')?.disabled,
    false,
    'the first bookable day',
  );
  assert.equal(cells.find((cell) => cell.date === '2026-10-31')?.disabled, false);
  // The grid never shows a day after the last bookable one as available: November's days are outside this month and 5 November is not in the grid.
  assert.equal(
    cells.some((cell) => cell.date === '2026-11-05'),
    false,
  );
  assert.equal(monthWeeks('2026-02-10', '2026-01-01', '2026-12-31').length, 5);
  assert.equal(
    monthWeeks('2026-08-10', '2026-01-01', '2026-12-31').length,
    6,
    'August 2026 spans six weeks',
  );
  assert.deepEqual(monthWeeks('nope', '2026-01-01', '2026-12-31'), []);
});

test('the focus moves like a calendar and never leaves the bookable range', () => {
  const first = '2026-10-21';
  const last = '2026-12-20';
  assert.equal(moveFocus('2026-10-28', 'ArrowRight', first, last), '2026-10-29');
  assert.equal(moveFocus('2026-10-28', 'ArrowDown', first, last), '2026-11-04');
  assert.equal(moveFocus('2026-10-28', 'ArrowUp', first, last), first, 'clamped at the first day');
  assert.equal(moveFocus('2026-10-28', 'Home', first, last), '2026-10-26');
  assert.equal(moveFocus('2026-10-28', 'End', first, last), '2026-11-01');
  assert.equal(moveFocus('2026-10-28', 'PageDown', first, last), '2026-11-28');
  assert.equal(moveFocus('2026-12-10', 'PageDown', first, last), last, 'clamped at the last day');
  assert.equal(moveFocus('2026-10-28', 'a', first, last), null);
  assert.equal(clampDate('2026-01-01', first, last), first);
});
