// The month grid of the booking calendar (25 PNG pair). Dates are the branch's business dates, "YYYY-MM-DD": only calendar arithmetic is done here
// (the weekday of a date, the days of a month), through UTC so the browser's time zone can never move a day.

export interface MonthCell {
  /** "YYYY-MM-DD". */
  date: string;
  day: number;
  /** Outside the shown month (the grey days that complete the first and last week). */
  outside: boolean;
  /** Before the first or after the last day that can be booked. */
  disabled: boolean;
}

const pad = (value: number, size = 2) => String(value).padStart(size, '0');

export function parseDate(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
    ? { year, month, day }
    : null;
}

export const formatDate = (year: number, month: number, day: number): string => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

/** A date moved by whole days (a negative number goes back); months and years carry over. */
export function addDays(value: string, days: number): string {
  const parts = parseDate(value);
  if (!parts) return value;
  return formatDate(parts.year, parts.month, parts.day + days);
}

/** A date moved by whole months; the day is kept, or pulled back to the last day of a shorter month (31 January + 1 month = 28 or 29 February). */
export function addMonths(value: string, months: number): string {
  const parts = parseDate(value);
  if (!parts) return value;
  const first = new Date(Date.UTC(parts.year, parts.month - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return formatDate(first.getUTCFullYear(), first.getUTCMonth() + 1, Math.min(parts.day, last));
}

/** 0 = Monday ... 6 = Sunday (the week of the PNG starts on Monday). */
export function weekdayIndex(value: string): number {
  const parts = parseDate(value);
  if (!parts) return 0;
  return (new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() + 6) % 7;
}

export const monthOf = (value: string): string => value.slice(0, 7);

export const clampDate = (value: string, first: string, last: string): string =>
  value < first ? first : value > last ? last : value;

/**
 * The weeks of the month holding `anchor`, Monday first, six rows at most; a day before `first` or after `last` is disabled. A bookable range that
 * ends inside the month disables the days after it, so no cell leads to a date the branch does not take.
 */
export function monthWeeks(anchor: string, first: string, last: string): MonthCell[][] {
  const parts = parseDate(anchor);
  if (!parts) return [];
  const start = `${pad(parts.year, 4)}-${pad(parts.month)}-01`;
  const offset = weekdayIndex(start);
  const daysInMonth = new Date(Date.UTC(parts.year, parts.month, 0)).getUTCDate();
  const rows = Math.ceil((offset + daysInMonth) / 7);
  const weeks: MonthCell[][] = [];
  for (let row = 0; row < rows; row += 1) {
    const week: MonthCell[] = [];
    for (let column = 0; column < 7; column += 1) {
      const date = addDays(start, row * 7 + column - offset);
      week.push({
        date,
        day: Number(date.slice(8, 10)),
        outside: monthOf(date) !== monthOf(start),
        disabled: date < first || date > last,
      });
    }
    weeks.push(week);
  }
  return weeks;
}

/** Where the arrow keys, Home/End and Page Up/Down take the focus from `date`, kept inside the bookable range. */
export function moveFocus(date: string, key: string, first: string, last: string): string | null {
  const target =
    key === 'ArrowLeft'
      ? addDays(date, -1)
      : key === 'ArrowRight'
        ? addDays(date, 1)
        : key === 'ArrowUp'
          ? addDays(date, -7)
          : key === 'ArrowDown'
            ? addDays(date, 7)
            : key === 'Home'
              ? addDays(date, -weekdayIndex(date))
              : key === 'End'
                ? addDays(date, 6 - weekdayIndex(date))
                : key === 'PageUp'
                  ? addMonths(date, -1)
                  : key === 'PageDown'
                    ? addMonths(date, 1)
                    : null;
  return target === null ? null : clampDate(target, first, last);
}
