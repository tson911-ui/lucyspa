'use client';

import { Button } from './button';
import { cx } from './cx';
import { Icon } from './icons';
import { Select } from './form';
import { PillSelect } from './pill-select';
import {
  PAGE_SIZES,
  clampPage,
  fillTemplate,
  pageRange,
  pageSizeChoices,
  pagerState,
  totalPages,
} from './paging-core';

export interface PaginationLabels {
  /** Accessible name of the pager, e.g. "Pages of Employees". */
  nav: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  /** With `{page}`, e.g. "Page {page}". */
  pageNumber: string;
  /** With `{from}`, `{to}` and `{total}`, e.g. "Showing {from}-{to} of {total}". */
  summary: string;
  /**
   * With `{page}` and `{pages}`, e.g. "Page {page} / {pages}". The v2 pager shows it on a phone in place of the numbered pages
   * (DESIGN.md 8.8); without it the numbers stay.
   */
  pageOf?: string | undefined;
  /** Accessible name of the page-size select. */
  pageSize: string;
  /** With `{size}`, e.g. "{size} per page". */
  pageSizeOption: string;
  /**
   * The language of the numbers in the summary (`vi` groups 1.234, `en` 1,234; WIG locale: Intl.NumberFormat, never raw digits).
   * Without it the counts are plain digits.
   */
  locale?: 'vi' | 'en' | undefined;
}

const counters = new Map<string, Intl.NumberFormat>();
/** The summary's numbers in the list's language, one cached formatter per language. */
function count(value: number, locale: 'vi' | 'en' | undefined): string {
  if (!locale) return String(value);
  let format = counters.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-GB');
    counters.set(locale, format);
  }
  return format.format(value);
}

/**
 * Numbered pages for a list. Works for `page` + `total` from a server and for a list already loaded in
 * the browser (the caller passes `total = rows.length`). The row-count line is always drawn; the
 * page buttons only when there is more than one page, and the page-size select only when the total
 * exceeds the smallest size.
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizes = PAGE_SIZES,
  labels,
  className,
  pillSize = false,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Omit to hide the page-size select (for example when the server fixes the size). */
  onPageSizeChange?: ((pageSize: number) => void) | undefined;
  pageSizes?: readonly number[] | undefined;
  labels: PaginationLabels;
  className?: string | undefined;
  /** The customer site's page-size control (the approved filter style, `PillSelect`) instead of the native select; staff screens keep the select. */
  pillSize?: boolean | undefined;
}) {
  const pages = totalPages(total, pageSize);
  const current = clampPage(page, pages);
  const { from, to } = pageRange(current, pageSize, total);
  const state = pagerState(current, pages);
  const choices = pageSizeChoices(pageSize, pageSizes);
  const showSize = onPageSizeChange !== undefined && total > Math.min(...choices);
  return (
    <div className={cx('ls-pagination', className)}>
      <p className="ls-pagination-summary">
        {fillTemplate(labels.summary, {
          from: count(from, labels.locale),
          to: count(to, labels.locale),
          total: count(total, labels.locale),
        })}
      </p>
      {showSize && pillSize ? (
        <PillSelect
          className="ls-pagination-size"
          label={labels.pageSize}
          value={String(pageSize)}
          showChosen
          closeOnChoose
          align="end"
          options={choices.map((size) => ({
            value: String(size),
            label: fillTemplate(labels.pageSizeOption, { size }),
          }))}
          onChange={(value) => onPageSizeChange(Number(value))}
        />
      ) : showSize ? (
        <Select
          className="ls-pagination-size"
          aria-label={labels.pageSize}
          value={String(pageSize)}
          options={choices.map((size) => ({
            value: String(size),
            label: fillTemplate(labels.pageSizeOption, { size }),
          }))}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        />
      ) : null}
      {state.visible ? (
        <nav className="ls-pagination-nav" aria-label={labels.nav}>
          <button
            type="button"
            className="ls-page-btn ls-page-edge"
            aria-label={labels.first}
            disabled={state.previousDisabled}
            onClick={() => onPageChange(1)}
          >
            «
          </button>
          <button
            type="button"
            className="ls-page-btn"
            aria-label={labels.previous}
            disabled={state.previousDisabled}
            onClick={() => onPageChange(current - 1)}
          >
            <Icon name="chevron-left" />
          </button>
          {labels.pageOf ? (
            <span className="ls-pagination-of">
              {fillTemplate(labels.pageOf, { page: current, pages })}
            </span>
          ) : null}
          {state.items.map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} className="ls-page-gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={cx('ls-page-btn ls-page-num', item === current && 'ls-page-current')}
                aria-current={item === current ? 'page' : undefined}
                aria-label={fillTemplate(labels.pageNumber, { page: item })}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            className="ls-page-btn"
            aria-label={labels.next}
            disabled={state.nextDisabled}
            onClick={() => onPageChange(current + 1)}
          >
            <Icon name="chevron-right" />
          </button>
          <button
            type="button"
            className="ls-page-btn ls-page-edge"
            aria-label={labels.last}
            disabled={state.nextDisabled}
            onClick={() => onPageChange(pages)}
          >
            »
          </button>
        </nav>
      ) : null}
    </div>
  );
}

export interface CursorPaginationLabels {
  nav: string;
  /** "Load more" (append mode) */
  loadMore: string;
  previous: string;
  next: string;
  loading: string;
}

/**
 * Pager for keyset (cursor) APIs, which know neither the page number nor the total. Without
 * `onPrevious` it is a single "Load more" button that appends rows; with it, Previous/Next step
 * through pages of rows the caller already fetched or can fetch again.
 */
export function CursorPagination({
  hasNext,
  hasPrevious = false,
  loading = false,
  onNext,
  onPrevious,
  summary,
  labels,
  className,
}: {
  hasNext: boolean;
  hasPrevious?: boolean | undefined;
  loading?: boolean | undefined;
  onNext: () => void;
  onPrevious?: (() => void) | undefined;
  /** Optional row-count text, e.g. "20 shown". */
  summary?: string | undefined;
  labels: CursorPaginationLabels;
  className?: string | undefined;
}) {
  if (!onPrevious && !hasNext && !summary) return null;
  return (
    <div className={cx('ls-pagination', className)}>
      {summary ? <p className="ls-pagination-summary">{summary}</p> : null}
      {onPrevious || hasNext ? (
        <nav className="ls-pagination-nav" aria-label={labels.nav}>
          {onPrevious ? (
            <Button variant="secondary" disabled={!hasPrevious || loading} onClick={onPrevious}>
              {labels.previous}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            loading={loading}
            disabled={!hasNext}
            onClick={onNext}
            aria-label={loading ? labels.loading : undefined}
          >
            {onPrevious ? labels.next : labels.loadMore}
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
