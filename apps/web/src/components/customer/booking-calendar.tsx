'use client';

import { IconButton } from '@lucy-spa/ui';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Locale } from '../../i18n/locales';
import {
  addMonths,
  clampDate,
  monthOf,
  monthWeeks,
  moveFocus,
  parseDate,
} from '../../lib/customer/calendar-core';

/** The weekday heads, Monday first (the PNG's "T2 ... CN" in Vietnamese). */
const WEEKDAYS: Record<Locale, readonly string[]> = {
  vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

const longDate = (locale: Locale) =>
  new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

function monthTitle(month: string, locale: Locale): string {
  const parts = parseDate(`${month}-01`);
  if (!parts) return month;
  if (locale === 'vi') return `Tháng ${parts.month}, ${parts.year}`;
  return new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(parts.year, parts.month - 1, 1)));
}

/**
 * The month calendar of the booking's third step (25 PNG pair): one month, Monday first, only the days the branch takes can be chosen
 * (`first` to `last`). It is a grid of buttons (the ARIA date-picker pattern): the arrow keys, Home/End and Page Up/Down move the focus by a day, a week,
 * a week's edge and a month; Enter or Space choose; a chosen day is `aria-pressed`. The month name is announced when it changes. Which times a day
 * has is the next block's business: the calendar only chooses the day.
 */
export function BookingCalendar({
  value,
  first,
  last,
  locale,
  label,
  previousLabel,
  nextLabel,
  onChoose,
}: {
  /** The chosen day, "YYYY-MM-DD", or ''. */
  value: string;
  first: string;
  last: string;
  locale: Locale;
  /** The accessible name of the calendar ("Chọn ngày"). */
  label: string;
  previousLabel: string;
  nextLabel: string;
  onChoose: (date: string) => void;
}) {
  // The month the visitor paged to; null follows the chosen day (or the first bookable day).
  const [paged, setPaged] = useState<string | null>(null);
  const [focusDate, setFocusDate] = useState<string | null>(null);
  const grid = useRef<HTMLTableElement>(null);
  const shown = paged ?? monthOf(value || first);
  const weeks = monthWeeks(`${shown}-01`, first, last);
  const cells = weeks.flat();
  const usable = (date: string) =>
    cells.some((cell) => cell.date === date && !cell.disabled && !cell.outside);
  // The one tab stop: the focus day, else the chosen day, else the first day that can be chosen in the month.
  const stop =
    [focusDate, value].find((date) => date && usable(date)) ??
    cells.find((cell) => !cell.disabled && !cell.outside)?.date ??
    null;
  const canPrevious = monthOf(first) < shown;
  const canNext = monthOf(last) > shown;
  const format = longDate(locale);

  // After the arrow keys moved the focus day, the button of that day takes the real focus (a DOM action, so an effect).
  useEffect(() => {
    if (focusDate) grid.current?.querySelector<HTMLElement>(`[data-date="${focusDate}"]`)?.focus();
  }, [focusDate, shown]);

  function onKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-date]')?.dataset[
      'date'
    ];
    if (!current) return;
    const target = moveFocus(current, event.key, first, last);
    if (target === null) return;
    event.preventDefault();
    setPaged(monthOf(target));
    setFocusDate(target);
  }

  return (
    <div className="ls-cal" role="group" aria-label={label}>
      <div className="ls-cal-head">
        <IconButton
          icon="chevron-left"
          variant="ghost"
          label={previousLabel}
          disabled={!canPrevious}
          onClick={() => {
            setPaged(
              clampDate(addMonths(`${shown}-01`, -1), `${monthOf(first)}-01`, last).slice(0, 7),
            );
            setFocusDate(null);
          }}
        />
        <p className="ls-cal-title" role="status">
          {monthTitle(shown, locale)}
        </p>
        <IconButton
          icon="chevron-right"
          variant="ghost"
          label={nextLabel}
          disabled={!canNext}
          onClick={() => {
            setPaged(addMonths(`${shown}-01`, 1).slice(0, 7));
            setFocusDate(null);
          }}
        />
      </div>
      <div
        ref={grid}
        className="ls-cal-grid"
        role="grid"
        aria-label={monthTitle(shown, locale)}
        onKeyDown={onKeyDown}
      >
        <div role="row" className="ls-cal-row">
          {WEEKDAYS[locale].map((name) => (
            <span key={name} role="columnheader" className="ls-cal-weekday">
              {name}
            </span>
          ))}
        </div>
        <div role="rowgroup">
          {weeks.map((week) => (
            <div key={week[0]?.date} role="row" className="ls-cal-row">
              {week.map((cell) => {
                const chosen = cell.date === value;
                return (
                  <span
                    key={cell.date}
                    role="gridcell"
                    className="ls-cal-cell"
                    data-outside={cell.outside ? 'true' : undefined}
                  >
                    {cell.outside ? (
                      <span aria-hidden="true">{cell.day}</span>
                    ) : (
                      <button
                        type="button"
                        className="ls-cal-day"
                        data-date={cell.date}
                        data-chosen={chosen ? 'true' : undefined}
                        disabled={cell.disabled}
                        aria-pressed={chosen}
                        aria-label={format.format(new Date(`${cell.date}T12:00:00Z`))}
                        tabIndex={cell.date === stop ? 0 : -1}
                        onClick={() => {
                          setPaged(null);
                          setFocusDate(null);
                          onChoose(cell.date);
                        }}
                      >
                        {cell.day}
                      </button>
                    )}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
