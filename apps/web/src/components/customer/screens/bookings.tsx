'use client';

import type {
  CustomerBookingDetail,
  CustomerBookingListResponse,
  CustomerBookingSummary,
} from '@lucy-spa/contracts';
import {
  Button,
  buttonClass,
  ConfirmDialog,
  DataTable,
  ErrorState,
  Icon,
  Notice,
  Skeleton,
  type DataTableColumn,
  type IconName,
  useExitHold,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { CTA_SHEEN } from '../../../lib/cta';
import { NAV_TRANSITION } from '../../../lib/nav-transition';
import { bookingHref } from '../../../lib/site-nav';
import { BookingLink } from '../../public/booking-link';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { fill } from '../../../i18n/customer';
import { ApiError } from '../../../lib/api/client';
import {
  customerErrorMessage,
  formatDateTime,
  formatDay,
  formatTime,
  formatVndRange,
  statusTone,
} from '../../../lib/customer/booking';
import {
  cachedRead,
  invalidateCachedReads,
  peekCachedRead,
} from '../../../lib/customer/fetch-cache';
import { AcCard } from '../account-ui';
import { AccountScreen } from '../account-frame';
import { useMemberPaging } from '../member-paging';
import { MemberEmpty, RowLink, StatusBadge } from '../member-ui';
import { useCustomer } from '../session';

/**
 * Loads data for a screen; a change of `key` (every input of `load`) loads again. With `cache` (the request's own identity: its path
 * and query, never a short name that two screens could share) reads are shared and reused for a short while (lib/customer/fetch-cache):
 * two components asking for the same thing send one request, and a recent answer paints at once. Without it every mount reads afresh
 * (the shop screens' behaviour, unchanged).
 */
export function useFetch<T>(load: () => Promise<T>, key: string, options: { cache?: string } = {}) {
  const cache = options.cache;
  // The first render matches the server's (nothing loaded): reading the shared cache during render made a part that hydrates after
  // another (streamed Suspense) paint data where the server painted the loading state, a hydration text mismatch (React #418). The
  // recent answer is applied in a layout effect instead: before the browser paints, so still no loading flash.
  const [state, setState] = useState<{ data: T | null; error: unknown }>({
    data: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  useLayoutEffect(() => {
    let active = true;
    const recent = cache ? peekCachedRead<T>(cache) : undefined;
    setState({ data: recent ?? null, error: null });
    if (recent !== undefined) return;
    (cache ? cachedRead(cache, load) : load())
      .then((data) => active && setState({ data, error: null }))
      .catch((error: unknown) => active && setState({ data: null, error }));
    return () => {
      active = false;
    };
    // `key` captures every input of `load`; `cache` follows it.
  }, [key, attempt]);
  return {
    ...state,
    retry: useCallback(() => {
      if (cache) invalidateCachedReads(cache);
      setAttempt((value) => value + 1);
    }, [cache]),
    set: (data: T) => {
      // A screen that writes shows the server's answer; the cached read of the same thing is now old.
      if (cache) invalidateCachedReads(cache);
      setState({ data, error: null });
    },
  };
}

export function LoadState({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useCustomer();
  if (!error) {
    return (
      <div role="status">
        <span className="ls-hint">{t.common.loading}</span>
        <Skeleton lines={3} />
      </div>
    );
  }
  return (
    <ErrorState
      message={customerErrorMessage(error, t)}
      reference={error instanceof ApiError ? error.requestId : null}
      referenceLabel={t.errors.reference}
      onRetry={retry}
      retryLabel={t.common.reload}
    />
  );
}

/** A page whose record is missing: the page says so in its heading and offers the way back to the list, in the page's own frame. */
export function NotFoundPage({
  message,
  backHref,
  backLabel,
}: {
  message: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <AccountScreen title={message} narrow>
      <div>
        <Link href={backHref} className={buttonClass('secondary')} transitionTypes={NAV_TRANSITION}>
          {backLabel}
        </Link>
      </div>
    </AccountScreen>
  );
}

/** The services of a booking in full (they wrap; nothing is cut, C15). */
function servicesText(item: CustomerBookingSummary, locale: 'vi' | 'en'): string {
  return item.serviceNames.map((name) => (locale === 'vi' ? name.vi : name.en)).join(', ');
}

/** A neutral booking state still shows an icon with its word (B18): a finished visit is a tick. */
function BookingStatus({ status }: { status: CustomerBookingSummary['status'] }) {
  const { t } = useCustomer();
  return (
    <StatusBadge tone={statusTone(status)} icon={status === 'COMPLETED' ? 'check' : undefined}>
      {t.bookings.status[status]}
    </StatusBadge>
  );
}

/**
 * The past appointments as one table (the 12 PNG: the day, the services, the time, the state and "Xem chi tiết"); the "Xem chi tiết" link is the whole row's one
 * target (a stretched link), so the row has no second link. A phone shows each as a card (the kit's card rows).
 */
/** U+00A0 written by its code, so no invisible character sits in the source. */
const NO_BREAK_SPACE = String.fromCharCode(0xa0);

function PastBookings({
  items,
  listName,
  pageParam,
}: {
  items: readonly CustomerBookingSummary[];
  listName: string;
  /** The name of this list's page in the address bar (two lists share the screen). */
  pageParam: string;
}) {
  const { t, locale, base } = useCustomer();
  const paging = useMemberPaging(t, listName, pageParam);
  // One branch only: a column that says the same thing on every row is left out.
  const oneBranch = new Set(items.map((item) => item.branch.name)).size <= 1;
  const columns = useMemo<DataTableColumn<CustomerBookingSummary>[]>(() => {
    const all: DataTableColumn<CustomerBookingSummary>[] = [
      {
        key: 'day',
        header: t.bookings.columns.day,
        mobileTitle: true,
        cell: (item) => formatDay(item.startsAt, item.branch.timezone, locale),
      },
      {
        key: 'services',
        header: t.bookings.columns.services,
        cell: (item) => servicesText(item, locale) || '—',
      },
      {
        key: 'time',
        header: t.bookings.columns.time,
        // A no-break space before the dash: beside a long list of services the column broke the time into three lines ("14:00", "–", "15:00"); now it may break once, after the dash, the start and the end each whole.
        cell: (item) =>
          `${formatTime(item.startsAt, item.branch.timezone, locale)}${NO_BREAK_SPACE}– ${formatTime(item.endsAt, item.branch.timezone, locale)}`,
      },
      {
        key: 'branch',
        header: t.bookings.columns.branch,
        hideBelow: 'xl',
        cell: (item) => item.branch.name,
      },
      {
        key: 'status',
        header: t.bookings.columns.status,
        cell: (item) => <BookingStatus status={item.status} />,
      },
      {
        key: 'open',
        header: t.bookings.columns.actions,
        actions: true,
        cell: (item) => (
          <RowLink
            href={`${base}/bookings/${item.id}`}
            label={`${t.bookings.open}: ${formatDateTime(item.startsAt, item.branch.timezone, locale)}, ${servicesText(item, locale)}`}
          >
            {t.bookings.open}
          </RowLink>
        ),
      },
    ];
    return oneBranch ? all.filter((column) => column.key !== 'branch') : all;
  }, [t, locale, base, oneBranch]);
  return (
    <DataTable
      mode="client"
      className={`ls-ac-table ls-mem-rows ls-ac-table-fit${oneBranch ? '' : ' ls-ac-table-branch'}`}
      caption={fill(t.list.table, { list: listName })}
      columns={columns}
      rows={items}
      rowKey={(item) => item.id}
      paging={paging}
    />
  );
}

/** One upcoming appointment as a row of its own: the day and time, the services, the branch, the state and the way to its page. */
function UpcomingItem({ item }: { item: CustomerBookingSummary }) {
  const { t, locale, base } = useCustomer();
  const zone = item.branch.timezone;
  const facts: { icon: IconName; label: string; value: string }[] = [
    { icon: 'calendar', label: t.book.when, value: formatDay(item.startsAt, zone, locale) },
    {
      icon: 'clock',
      label: t.bookings.durationLabel,
      value: `${formatTime(item.startsAt, zone, locale)} – ${formatTime(item.endsAt, zone, locale)}`,
    },
    { icon: 'map-pin', label: t.book.branch, value: item.branch.name },
  ];
  return (
    <li className="ls-ac-booking">
      <div className="ls-ac-booking-main">
        <p className="ls-ac-booking-name">{servicesText(item, locale) || '—'}</p>
        <dl className="ls-ac-next-facts">
          {facts.map((fact) => (
            <div key={fact.icon}>
              <dt>
                <Icon name={fact.icon} size={18} aria-hidden="true" />
                <span className="ls-visually-hidden">{fact.label}</span>
              </dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="ls-ac-booking-side">
        <BookingStatus status={item.status} />
        <Link
          href={`${base}/bookings/${item.id}`}
          className={buttonClass('secondary')}
          aria-label={`${t.bookings.open}: ${formatDateTime(item.startsAt, zone, locale)}, ${servicesText(item, locale)}`}
          transitionTypes={NAV_TRANSITION}
        >
          {t.bookings.open}
        </Link>
      </div>
    </li>
  );
}

/** "Lịch hẹn của tôi": upcoming and past, both from the server. The page's one action is "Đặt lịch" at the trailing edge of the title row. */
export function CustomerBookingsScreen() {
  const { api, t, locale } = useCustomer();
  const list = useFetch(() => api.get<CustomerBookingListResponse>('/api/v1/me/bookings'), 'list', {
    cache: '/api/v1/me/bookings',
  });
  const bookAction = (
    <BookingLink locale={locale} className={buttonClass('primary', 'md', CTA_SHEEN)}>
      {t.home.bookCta}
    </BookingLink>
  );
  // With nothing booked and nothing past the page's one way on is the "Đặt lịch" under the empty message: the same button above it, at the corner of the title, was a second copy (Owner, 2026-10-26).
  // While the list is loading or failed, and whenever there is something to list, the title row keeps it: the way to book is always on the page.
  const nothingYet =
    !!list.data && list.data.upcoming.length === 0 && list.data.history.length === 0;
  return (
    <AccountScreen
      title={t.bookings.title}
      description={t.bookings.intro}
      actions={nothingYet ? undefined : bookAction}
    >
      {list.data && list.data.upcoming.length === 0 && list.data.history.length === 0 ? (
        <MemberEmpty
          icon="calendar-check"
          title={t.bookings.emptyTitle}
          actionHref={bookingHref(locale)}
          actionLabel={t.home.bookCta}
        >
          {t.bookings.emptyAll}
        </MemberEmpty>
      ) : list.data ? (
        <>
          <AcCard title={t.bookings.upcomingTitle} icon="calendar">
            {list.data.upcoming.length === 0 ? (
              <p className="ls-ac-quiet">{t.bookings.emptyUpcoming}</p>
            ) : (
              <ul className="ls-ac-bookings">
                {list.data.upcoming.map((item) => (
                  <UpcomingItem key={item.id} item={item} />
                ))}
              </ul>
            )}
          </AcCard>
          <AcCard title={t.bookings.pastTitle} icon="clock">
            {list.data.history.length === 0 ? (
              <p className="ls-ac-quiet">{t.bookings.emptyHistory}</p>
            ) : (
              <PastBookings
                items={list.data.history}
                listName={t.bookings.history}
                pageParam="historyPage"
              />
            )}
          </AcCard>
        </>
      ) : (
        <LoadState error={list.error} retry={list.retry} />
      )}
    </AccountScreen>
  );
}

/** One own booking; cancellation until service START (O3), decided by the server. */
export function CustomerBookingDetailScreen({ id }: { id: string }) {
  const { api, t, locale, base } = useCustomer();
  const detail = useFetch(() => api.get<CustomerBookingDetail>(`/api/v1/me/bookings/${id}`), id, {
    cache: `/api/v1/me/bookings/${id}`,
  });
  const [cancelling, setCancelling] = useState(false);
  const heldCancelling = useExitHold(cancelling);
  const [message, setMessage] = useState<{
    tone: 'success' | 'danger' | 'warning';
    text: string;
  } | null>(null);

  if (!detail.data) {
    if (detail.error instanceof ApiError && detail.error.code === 'NOT_FOUND') {
      return (
        <NotFoundPage
          message={t.bookings.notFound}
          backHref={`${base}/bookings`}
          backLabel={t.bookings.title}
        />
      );
    }
    return (
      <AccountScreen
        title={t.bookings.detailTitle}
        backLabel={t.bookings.back}
        parentLabel={t.bookings.tabLabel}
        hold={{ lead: 1, action: 'badge' }}
        narrow
      >
        <LoadState error={detail.error} retry={detail.retry} />
      </AccountScreen>
    );
  }
  const booking = detail.data;
  const zone = booking.branch.timezone;
  const cancelled = booking.status === 'CANCELLED';
  const recipient = (key: string) => {
    const entry = booking.recipients.find((item) => item.key === key);
    if (!entry) return '';
    return entry.relation === 'SELF'
      ? t.book.self
      : `${entry.displayName ?? ''} (${t.book.relations[entry.relation]})`;
  };
  const totalMinutes = booking.lines.reduce((sum, line) => sum + line.durationMinutes, 0);
  const staffNames = [
    ...new Set(
      booking.lines.map(
        (line) =>
          `${line.employee.displayName}${line.assignmentMode === 'ANY' ? ` (${t.bookings.anyAssigned})` : ''}`,
      ),
    ),
  ];

  async function cancel(reason?: string) {
    try {
      const result = await api.post<CustomerBookingDetail>(`/api/v1/me/bookings/${id}/cancel`, {
        ...(reason ? { reason } : {}),
      });
      detail.set(result);
      invalidateCachedReads('/api/v1/me/bookings');
      setCancelling(false);
      setMessage(
        result.cancelledLate
          ? { tone: 'warning', text: `${t.bookings.cancelled} ${t.bookings.cancelledLate}` }
          : { tone: 'success', text: t.bookings.cancelled },
      );
    } catch (error) {
      if (error instanceof ApiError && error.code === 'BOOKING_CANCEL_NOT_ALLOWED') {
        // The booking moved on while the dialog was open: show the reason on the page and reload the record.
        setCancelling(false);
        setMessage({ tone: 'danger', text: customerErrorMessage(error, t) });
        detail.retry();
        return;
      }
      throw error;
    }
  }

  const lineColumns: DataTableColumn<CustomerBookingDetail['lines'][number]>[] = [
    {
      key: 'service',
      header: t.bookings.services,
      mobileTitle: true,
      cell: (line) => (locale === 'vi' ? line.serviceNameVi : line.serviceNameEn),
    },
    {
      key: 'recipient',
      header: t.bookings.recipient,
      cell: (line) => recipient(line.recipientKey),
    },
    {
      key: 'time',
      header: t.book.when,
      cell: (line) =>
        `${formatTime(line.startsAt, zone, locale)} – ${formatTime(line.endsAt, zone, locale)}`,
    },
    {
      key: 'duration',
      header: t.bookings.durationLabel,
      cell: (line) => fill(t.book.duration, { minutes: line.durationMinutes }),
    },
    {
      key: 'price',
      header: t.bookings.priceLabel,
      numeric: true,
      cell: (line) =>
        `${formatVndRange(line.priceMinVnd, line.priceMaxVnd, locale)}${line.pricingUnit === 'PER_NAIL' ? ` ${t.book.perNail}` : ''}`,
    },
  ];
  const infoRows: { icon: IconName; label: string; value: string }[] = [
    { icon: 'map-pin', label: t.book.branch, value: booking.branch.name },
    {
      icon: 'calendar',
      label: t.bookings.dayLabel,
      value: formatDay(booking.startsAt, zone, locale),
    },
    {
      icon: 'clock',
      label: t.bookings.slotLabel,
      value: `${formatTime(booking.startsAt, zone, locale)} – ${formatTime(booking.endsAt, zone, locale)}`,
    },
    { icon: 'user', label: t.bookings.staff, value: staffNames.join(', ') },
  ];

  return (
    <AccountScreen
      title={t.bookings.detailTitle}
      description={t.bookings.codeLine.replace('{code}', booking.code)}
      actions={<BookingStatus status={booking.status} />}
      backLabel={t.bookings.back}
      parentLabel={t.bookings.tabLabel}
    >
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      <AcCard title={t.bookings.servicesBooked} icon="sparkles">
        <DataTable
          mode="client"
          className="ls-ac-table"
          caption={t.bookings.services}
          columns={lineColumns}
          rows={booking.lines}
          rowKey={(line) => String(line.sequence)}
          paging={{ off: 'the services of one booking: a handful of lines' }}
        />
      </AcCard>
      <AcCard title={t.bookings.infoTitle} icon="calendar-check">
        <dl className="ls-ac-facts">
          {infoRows.map((row) => (
            <div key={row.icon}>
              <dt>
                <Icon name={row.icon} size={20} aria-hidden="true" />
                <span>{row.label}</span>
              </dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </AcCard>
      <div className="ls-ac-split">
        <AcCard title={t.bookings.summaryTitle} icon="clipboard">
          <dl className="ls-ac-facts" data-plain="true">
            <div>
              <dt>{t.bookings.countLabel}</dt>
              <dd>{booking.lines.length}</dd>
            </div>
            <div>
              <dt>{t.bookings.totalDuration}</dt>
              <dd>{fill(t.book.duration, { minutes: totalMinutes })}</dd>
            </div>
            <div>
              <dt>{t.bookings.statusLabel}</dt>
              <dd>
                <BookingStatus status={booking.status} />
              </dd>
            </div>
            <div>
              <dt>{t.bookings.code}</dt>
              <dd translate="no">{booking.code}</dd>
            </div>
          </dl>
        </AcCard>
        <AcCard title={t.bookings.noteTitle} icon="info">
          {cancelled && !message ? (
            <p className="ls-mem-status-line">
              <Icon name="x-circle" size={20} aria-hidden="true" />
              {t.bookings.cancelledLine}
            </p>
          ) : null}
          <p className="ls-ac-quiet">{t.book.priceNote}</p>
          {booking.canCancel ? (
            <div className="ls-ac-actions-row">
              <Button variant="danger-outline" onClick={() => setCancelling(true)}>
                {t.bookings.cancelOpen}
              </Button>
            </div>
          ) : cancelled ? (
            <div className="ls-ac-actions-row">
              <BookingLink locale={locale} className={buttonClass('primary')}>
                {t.bookings.bookAgain}
              </BookingLink>
            </div>
          ) : null}
        </AcCard>
      </div>
      {heldCancelling ? (
        <ConfirmDialog
          open={cancelling}
          title={t.bookings.cancelTitle}
          description={t.bookings.cancelIntro}
          facts={[
            { label: t.bookings.code, value: booking.code },
            { label: t.book.when, value: formatDateTime(booking.startsAt, zone, locale) },
          ]}
          tone="danger"
          confirmLabel={t.bookings.cancelConfirm}
          busyLabel={t.bookings.cancelling}
          cancelLabel={t.bookings.keep}
          reasonField={{ label: t.bookings.cancelReason }}
          referenceLabel={t.errors.reference}
          describeError={(error) => ({
            message: customerErrorMessage(error, t),
            reference: error instanceof ApiError ? error.requestId : null,
          })}
          onCancel={() => setCancelling(false)}
          onConfirm={(reason) => cancel(reason)}
        />
      ) : null}
    </AccountScreen>
  );
}
