'use client';

import type {
  OnlineOrderListItem,
  OnlineOrderListResponse,
  OnlineOrderResponse,
  OnlineOrderState,
  OnlinePaymentResponse,
} from '@lucy-spa/contracts';
import {
  Band,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  CursorPagination,
  DescriptionList,
  EmptyState,
  FlipTracker,
  Icon,
  Notice,
  Spinner,
  Stack,
  buttonClass,
  flipSignature,
  type BadgeTone,
  type IconName,
  useExitHold,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Locale } from '../../i18n/locales';
import { getShopText } from '../../i18n/online-shop';
import { getSiteText } from '../../i18n/site';
import { ApiError } from '../../lib/api/client';
import { customerErrorMessage, formatDateTime } from '../../lib/customer/booking';
import { appendPage, formatVnd } from '../../lib/customer/invoice';
import { fill } from '../../lib/fill';
import { CTA_SHEEN } from '../../lib/cta';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import {
  POLL_INTERVAL_MS,
  announceCartChange,
  cameBackFromBank,
  formatClock,
  formatCountdown,
  nationalPhone,
  secondsLeft,
  shopErrorMessage,
  shouldPoll,
} from '../../lib/shop/online';
import { useUrlChoice, useUrlPage } from '../customer/member-paging';
import { expectedRange } from '../customer/member-format';
import { AccountScreen, AccountSidebar } from '../customer/account-frame';
import { PageBack } from '../navigation/page-back';
import { Breadcrumb } from '../public/breadcrumb';
import { useQrImage } from '../workforce/use-qr-image';
import { useCustomer } from '../customer/session';
import { LoadState, NotFoundPage, useFetch } from '../customer/screens/bookings';
import { OrderFulfilment } from './order-fulfilment';
import { onlineFulfilmentDictionary } from '../../i18n/online-fulfilment';
import { promiseNumbers } from '../../lib/shop/online';
import { ShopSkeleton } from './shop-skeleton';
import { useOnlineSales } from './shop-data';

/** The shop works in Vietnam: every date of an order is read in this zone. */
const SHOP_ZONE = 'Asia/Ho_Chi_Minh';

const orderName = (item: OnlineOrderListItem, locale: Locale) =>
  locale === 'vi' ? item.firstLineNameVi : item.firstLineNameEn;

/** One date format for every account list: the day only ("14/10/2026"), in the shop's zone. Formatters are built once per language. */
const DATE_FORMATS = new Map<Locale, Intl.DateTimeFormat>();
function orderDate(iso: string, locale: Locale): string {
  let format = DATE_FORMATS.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: SHOP_ZONE,
    });
    DATE_FORMATS.set(locale, format);
  }
  return format.format(new Date(iso));
}

/** The status badge of an order: the status tone with its own icon and the word, never colour alone (C5, B18). */
const STATE_ICON: Record<OnlineOrderState, IconName> = {
  AWAITING_PAYMENT: 'clock',
  PAID: 'wallet',
  READY_TO_SHIP: 'wallet',
  WAITING_GOODS: 'clock',
  SHIPPED: 'truck',
  DELIVERY_FAILED: 'alert-triangle',
  COMPLETED: 'check-circle',
  CANCELLED: 'x-circle',
};
const STATE_TONE: Record<OnlineOrderState, BadgeTone> = {
  AWAITING_PAYMENT: 'warning',
  PAID: 'info',
  READY_TO_SHIP: 'info',
  WAITING_GOODS: 'info',
  SHIPPED: 'info',
  DELIVERY_FAILED: 'danger',
  COMPLETED: 'success',
  CANCELLED: 'neutral',
};

/** The list's filter groups (the 17 PNG's chips): every order, waiting for payment, being handled or on the way, delivered, cancelled. */
export const ORDER_GROUPS = ['all', 'awaiting', 'processing', 'done', 'cancelled'] as const;
type OrderGroup = (typeof ORDER_GROUPS)[number];
export function matchesGroup(state: OnlineOrderState, group: OrderGroup): boolean {
  switch (group) {
    case 'all':
      return true;
    case 'awaiting':
      return state === 'AWAITING_PAYMENT';
    case 'processing':
      return (
        state === 'PAID' ||
        state === 'READY_TO_SHIP' ||
        state === 'WAITING_GOODS' ||
        state === 'SHIPPED' ||
        state === 'DELIVERY_FAILED'
      );
    case 'done':
      return state === 'COMPLETED';
    default:
      return state === 'CANCELLED';
  }
}

export function OrderStateBadge({ state, label }: { state: OnlineOrderState; label: string }) {
  return (
    <Badge tone={STATE_TONE[state]} icon={STATE_ICON[state]}>
      {label}
    </Badge>
  );
}

/**
 * "Đơn hàng online": the member's online orders, newest first, 20 a page, as the kit's customer table (8.4): the code (the row's link;
 * no one-item row menu repeating it), the day it was placed, the goods (they wrap, never cut), the total and the status badge with its
 * icon. A top-level account page: no back control. No order yet: an empty state with a heading, a sentence and one way on.
 */
export function OnlineOrdersScreen() {
  const { api, t, locale, base } = useCustomer();
  const s = getShopText(locale);
  // The "Xem thêm" pages live in the address bar (wig: list state in the URL), as on the invoice list: Back from an order or a reload
  // shows the same rows again. The state filter (`status`) is in the address too, so a reload, Back and Forward keep the chosen chip; it is a view of the rows already
  // loaded (it never changes what is asked of the server), so a chip with no row yet says that more orders can be loaded.
  const [loaded, setLoaded] = useUrlPage('loaded');
  const [group, setGroup] = useUrlChoice<OrderGroup>('status', ORDER_GROUPS, 'all');
  const first = useFetch(
    () => api.get<OnlineOrderListResponse>('/api/v1/me/online-orders'),
    'orders',
  );
  const [more, setMore] = useState<{
    items: OnlineOrderListItem[];
    cursor: string | null | undefined;
    /** Further pages fetched with "Xem thêm". */
    pages: number;
  }>({ items: [], cursor: undefined, pages: 0 });
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // `undefined` = no further page fetched yet: continue from the first response.
  const next = !first.data ? null : more.cursor === undefined ? first.data.nextCursor : more.cursor;

  async function loadMore(fromButton: boolean) {
    if (loading || !next) return;
    setLoading(true);
    setFailure(null);
    try {
      const page = await api.get<OnlineOrderListResponse>(
        `/api/v1/me/online-orders?cursor=${encodeURIComponent(next)}`,
      );
      setMore((current) => ({
        items: appendPage(current.items, page.orders),
        cursor: page.nextCursor,
        pages: current.pages + 1,
      }));
      if (fromButton) setLoaded(more.pages + 2, true);
    } catch (error) {
      setFailure(customerErrorMessage(error, t));
    } finally {
      setLoading(false);
    }
  }

  // Coming back to the list: the pages the address names are fetched again, one after another (a cursor list has no page numbers).
  useEffect(() => {
    if (first.data && next && !loading && failure === null && 1 + more.pages < loaded) {
      void loadMore(false);
    }
  }, [first.data, next, loading, failure, more.pages, loaded]);

  if (!first.data) {
    return (
      <AccountScreen title={s.orders.title} description={s.orders.intro}>
        <LoadState error={first.error} retry={first.retry} />
      </AccountScreen>
    );
  }
  const shown = appendPage(first.data.orders, more.items);
  const visible = shown.filter((item) => matchesGroup(item.state, group));

  return (
    <AccountScreen title={s.orders.title} description={s.orders.intro}>
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      {shown.length === 0 ? (
        <EmptyState
          icon="cart"
          title={s.orders.emptyTitle}
          action={
            <Link
              className={buttonClass('primary', 'md', CTA_SHEEN)}
              href={`/${locale}/products`}
              transitionTypes={NAV_TRANSITION}
            >
              {s.orders.emptyAction}
            </Link>
          }
        >
          {s.orders.emptyBody}
        </EmptyState>
      ) : (
        <>
          {/* A chip or "Xem thêm" changes which rows are shown: the rows that stay glide, new ones rise in (a layout move, nothing is cloned). */}
          <FlipTracker
            signature={flipSignature(
              visible.map((item) => item.id),
              group,
            )}
          />
          <div className="ls-ac-chips" role="group" aria-label={s.orders.filterLabel}>
            {ORDER_GROUPS.map((key) => (
              <button
                key={key}
                type="button"
                className="ls-ac-chip"
                aria-pressed={group === key}
                onClick={() => setGroup(key)}
              >
                {s.orders.filters[key]}
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="ls-ac-quiet" role="status">
              {next ? s.orders.filterEmptyMore : s.orders.filterEmpty}
            </p>
          ) : (
            <ul className="ls-ac-orders" aria-label={s.orders.title}>
              {visible.map((item) => (
                <li key={item.id} className="ls-ac-order" data-flip-key={item.id}>
                  <div className="ls-ac-order-main">
                    <p className="ls-ac-order-code">
                      <span>{s.orders.columns.code}: </span>
                      <strong translate="no">{item.code}</strong>
                    </p>
                    <p className="ls-ac-order-date">
                      {fill(s.orders.placedOnDay, { date: orderDate(item.placedAt, locale) })}
                    </p>
                    <p className="ls-ac-order-items">
                      {item.lineCount > 1
                        ? fill(s.orders.moreItems, {
                            name: orderName(item, locale),
                            count: item.lineCount - 1,
                          })
                        : orderName(item, locale)}
                    </p>
                  </div>
                  <div className="ls-ac-order-side">
                    <OrderStateBadge state={item.state} label={s.orders.state[item.state]} />
                    <p className="ls-ac-order-total">
                      <span>{s.orders.columns.total}</span>
                      <strong>{formatVnd(item.totalVnd, locale)}</strong>
                    </p>
                    <Link
                      href={`${base}/orders/${item.id}`}
                      className={buttonClass('secondary')}
                      aria-label={`${s.orders.open}: ${item.code}`}
                      transitionTypes={NAV_TRANSITION}
                    >
                      {s.orders.open}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {next ? (
        <CursorPagination
          hasNext
          loading={loading}
          onNext={() => void loadMore(true)}
          labels={{
            nav: s.orders.list.nav,
            loadMore: s.orders.loadMore,
            previous: s.orders.list.previous,
            next: s.orders.list.next,
            loading: s.orders.list.loading,
          }}
        />
      ) : null}
    </AccountScreen>
  );
}

/**
 * What happened to the order, as a vertical list (DESIGN.md 9.2): each step has an icon and a word, so nothing rests on color alone.
 * Only moments the order really has are listed: it was placed, paid, shipped, delivered.
 */
export function OrderTimeline({ order, locale }: { order: OnlineOrderResponse; locale: Locale }) {
  const o = getShopText(locale).orders;
  const f = onlineFulfilmentDictionary(locale).customer;
  const steps = [
    { key: 'placed', icon: 'cart' as const, label: o.placedAt, at: order.placedAt },
    ...(order.paidAt
      ? [{ key: 'paid', icon: 'wallet' as const, label: o.paidAt, at: order.paidAt }]
      : []),
    ...(order.shipment
      ? [
          {
            key: 'shipped',
            icon: 'truck' as const,
            label: f.shippedAt,
            at: order.shipment.shippedAt,
          },
        ]
      : []),
    ...(order.deliveredAt
      ? [
          {
            key: 'delivered',
            icon: 'check-circle' as const,
            label: f.deliveredAt,
            at: order.deliveredAt,
          },
        ]
      : []),
  ];
  return (
    <ol className="ls-timeline">
      {steps.map((step) => (
        <li key={step.key}>
          <span className="ls-timeline-icon">
            <Icon name={step.icon} size={20} aria-hidden="true" />
          </span>
          <span className="ls-timeline-text">
            <span className="ls-timeline-label">{step.label}</span>
            <span className="ls-timeline-date">{formatDateTime(step.at, SHOP_ZONE, locale)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** What the page was opened by: PayOS bringing the customer back, or the checkout failing to open the payment page. */
interface Arrival {
  returned: boolean;
  cancelled: boolean;
  payFailed: boolean;
}

function readArrival(): Arrival {
  const search = window.location.search;
  const params = new URLSearchParams(search);
  return {
    returned: cameBackFromBank(search),
    cancelled: params.get('cancelled') === '1' || params.get('cancel') === 'true',
    payFailed: params.get('payFailed') === '1',
  };
}

/**
 * Whether the payment time of an unpaid order is over. One timer set for the deadline (not a tick every second), so the page itself does
 * not re-render while the countdown runs (rbp orders-screens.tsx:283-293); the ticking lives in `OrderCountdown`.
 */
function usePaymentTimeOver(order: OnlineOrderResponse | null): boolean {
  const waiting = order?.state === 'AWAITING_PAYMENT';
  const deadline = order?.deadlineAt ?? null;
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!waiting) return undefined;
    const left = secondsLeft(deadline, Date.now());
    if (left === null) return undefined;
    if (left === 0) {
      setOver(true);
      return undefined;
    }
    setOver(false);
    const timer = window.setTimeout(() => setOver(true), left * 1000);
    return () => window.clearTimeout(timer);
  }, [waiting, deadline]);
  return waiting && over;
}

/**
 * The payment sentence of an unpaid order with its live countdown ("Hãy thanh toán trước 14:35. Còn lại 04:59."): the only part of the
 * page that ticks, once a second, in tabular digits so the line never jitters; under five minutes it turns to the warning tone with an
 * icon (the parent marks the paragraph).
 */
export function OrderCountdown({
  template,
  deadlineAt,
  locale,
}: {
  /** With {time} and {left}. */
  template: string;
  deadlineAt: string | null;
  locale: Locale;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = secondsLeft(deadlineAt, now);
  const urgent = left !== null && left < 300;
  return (
    <span className="ls-order-countdown" data-urgent={urgent ? 'true' : undefined}>
      {urgent ? <Icon name="alert-triangle" size={16} aria-hidden="true" /> : null}
      {fill(template, {
        time: deadlineAt ? formatClock(deadlineAt, locale) : '',
        left: left === null ? '' : formatCountdown(left),
      })}
    </span>
  );
}

/**
 * One online order of the signed-in member: the state, what is bought, the amounts, the address and, while unpaid, the deadline
 * with the "Thanh toán" and "Hủy đơn" buttons. When PayOS brings the customer back the order is read from the provider once and
 * then every 5 seconds for about two minutes (while it is still unpaid), without hiding the page.
 */
export function OnlineOrderDetailScreen({ id }: { id: string }) {
  const { api, t, locale, base } = useCustomer();
  const s = getShopText(locale);
  const o = s.orders;
  const detail = useFetch(() => api.get<OnlineOrderResponse>(`/api/v1/me/online-orders/${id}`), id);
  const { sales } = useOnlineSales();
  // How the customer arrived (back from PayOS, a cancelled payment, a failed link), read once from the address while the first render
  // runs, not in an effect after it (react-best-practices rerender-derived-state-no-effect). The notices it drives appear only after
  // the order is read in the browser, so the server's empty reading never differs on screen.
  const [arrival] = useState<Arrival | null>(() =>
    typeof window === 'undefined' ? null : readArrival(),
  );
  const [checking, setChecking] = useState(false);
  const [paidNow, setPaidNow] = useState(false);
  const [paying, setPaying] = useState(false);
  const [asking, setAsking] = useState(false);
  const heldAsking = useExitHold(asking);
  const [failure, setFailure] = useState<string | null>(null);
  const [cancelledNow, setCancelledNow] = useState(false);
  // "Xem đơn hàng" on the page after a payment: the customer has seen the thanks and now reads the order itself.
  const [celebrated, setCelebrated] = useState(false);
  const order = detail.data;
  const previous = useRef<OnlineOrderResponse['state'] | null>(null);
  const started = useRef<number>(0);
  const timeOver = usePaymentTimeOver(order);

  const accept = useCallback(
    (next: OnlineOrderResponse) => {
      if (previous.current === 'AWAITING_PAYMENT' && next.state !== 'AWAITING_PAYMENT') {
        if (next.state !== 'CANCELLED') setPaidNow(true);
      }
      previous.current = next.state;
      detail.set(next);
    },
    // `detail.set` only replaces state, so the first one stays valid.
    [],
  );

  // The first load: remember the state the order was seen in.
  useEffect(() => {
    if (order && previous.current === null) previous.current = order.state;
  }, [order]);

  // Coming back from the bank: read the PayOS request once now.
  const refreshed = useRef(false);
  useEffect(() => {
    if (!order || !arrival?.returned || refreshed.current) return;
    if (order.state !== 'AWAITING_PAYMENT') {
      refreshed.current = true;
      return;
    }
    refreshed.current = true;
    started.current = Date.now();
    setChecking(true);
    api
      .post<OnlineOrderResponse>(`/api/v1/me/online-orders/${id}/refresh`, {})
      .then(accept)
      .catch(() => undefined)
      .finally(() => setChecking(false));
  }, [order, arrival, api, id, accept]);

  // ... then every 5 seconds for about two minutes, as a passive read (it never keeps the session alive).
  const state = order?.state ?? null;
  useEffect(() => {
    if (!arrival?.returned || state !== 'AWAITING_PAYMENT') return undefined;
    if (started.current === 0) started.current = Date.now();
    const timer = window.setInterval(() => {
      if (
        !shouldPoll({
          state: 'AWAITING_PAYMENT',
          returned: true,
          elapsedMs: Date.now() - started.current,
        })
      ) {
        window.clearInterval(timer);
        setChecking(false);
        return;
      }
      api
        .get<OnlineOrderResponse>(`/api/v1/me/online-orders/${id}`, {}, { passive: true })
        .then(accept)
        .catch(() => undefined);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [arrival, state, api, id, accept]);

  // The deadline reached: read the order once more, it was cancelled by the system or the payment arrived at the last second.
  useEffect(() => {
    if (!timeOver) return;
    api
      .get<OnlineOrderResponse>(`/api/v1/me/online-orders/${id}`, {}, { passive: true })
      .then(accept)
      .catch(() => undefined);
  }, [timeOver, api, id, accept]);

  if (!order) {
    if (detail.error instanceof ApiError && detail.error.code === 'NOT_FOUND') {
      return (
        <NotFoundPage message={o.notFound} backHref={`${base}/orders`} backLabel={o.allOrders} />
      );
    }
    // The order record lives in the account frame like every other account page (v2, bug A2): one title scale, the same Back link, the same sidebar.
    return (
      <AccountScreen
        title={o.detailTitle}
        backLabel={o.backLabel}
        parentLabel={o.crumbOrders}
        hold={{ lead: 2, leadWide: 1 }}
      >
        {detail.error ? (
          <LoadState error={detail.error} retry={detail.retry} />
        ) : (
          <ShopSkeleton kind="order" label={t.common.loading} />
        )}
      </AccountScreen>
    );
  }

  const awaiting = order.state === 'AWAITING_PAYMENT';
  const timeIsUp = awaiting && timeOver;
  const canPay = order.can.pay && !timeIsUp;
  const canCancel = order.can.cancel && !timeIsUp;
  const hasShipping = BigInt(order.shippingFeeVnd) > 0n;

  async function pay() {
    if (paying) return;
    setPaying(true);
    setFailure(null);
    try {
      const payment = await api.post<OnlinePaymentResponse>(`/api/v1/me/online-orders/${id}/pay`, {
        locale,
      });
      if (payment.checkoutUrl) {
        window.location.assign(payment.checkoutUrl);
        return;
      }
      setFailure(o.payFailed);
    } catch (error) {
      setFailure(shopErrorMessage(error, s.errors, (e) => customerErrorMessage(e, t)));
    }
    setPaying(false);
  }

  async function cancel() {
    const next = await api.post<OnlineOrderResponse>(`/api/v1/me/online-orders/${id}/cancel`, {});
    previous.current = next.state;
    detail.set(next);
    setCancelledNow(true);
    setAsking(false);
    announceCartChange();
  }

  const stateLine = o.stateHint[order.state];
  // The badge and the sentence come from one state, so they never disagree: past the payment time the badge says so too.
  const closed = order.state === 'CANCELLED';
  const browse = timeIsUp || closed;
  // Which of the three pages of the PNG set this is: waiting for the payment (31), the page the customer lands on after paying (32: PayOS
  // brought them back, or the payment was seen here, and the order really is paid), or the order itself (18, Step 6).
  const celebrate =
    (paidNow || arrival?.returned === true) &&
    order.paidAt !== null &&
    !awaiting &&
    !closed &&
    !celebrated;
  const mode: 'success' | 'pay' | 'detail' = celebrate
    ? 'success'
    : awaiting && !timeIsUp
      ? 'pay'
      : 'detail';
  const notices = (
    <>
      {cancelledNow ? <Notice tone="info">{o.cancelledDone}</Notice> : null}
      {arrival?.payFailed && awaiting && !failure ? (
        <Notice tone="warning">{o.payFailed}</Notice>
      ) : null}
      {arrival?.cancelled && awaiting && !failure ? (
        <Notice tone="info">{o.cancelledBack}</Notice>
      ) : null}
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
    </>
  );
  const cancelDialog = heldAsking ? (
    <ConfirmDialog
      open={asking}
      title={o.cancelTitle}
      description={o.cancelBody}
      tone="danger"
      confirmLabel={o.cancelConfirm}
      busyLabel={o.cancelBusy}
      cancelLabel={o.keep}
      referenceLabel={t.errors.reference}
      describeError={(error) => ({
        message: shopErrorMessage(error, s.errors, (e) => customerErrorMessage(e, t)),
        reference: error instanceof ApiError ? error.requestId : null,
      })}
      onConfirm={cancel}
      onCancel={() => setAsking(false)}
    />
  ) : null;

  if (mode === 'success') {
    return (
      <OrderFrame title={o.successTitle} lead={o.successLead} mark="check">
        {notices}
        <SuccessPanel
          order={order}
          locale={locale}
          onView={() => {
            setCelebrated(true);
            window.scrollTo({ top: 0 });
          }}
        />
        {cancelDialog}
      </OrderFrame>
    );
  }

  if (mode === 'pay') {
    return (
      <OrderFrame title={o.payTitle} lead={o.payLead}>
        {notices}
        <PayPanel
          order={order}
          locale={locale}
          checking={checking}
          paying={paying}
          canPay={canPay}
          canCancel={canCancel}
          onPay={() => void pay()}
          onCancel={() => setAsking(true)}
        />
        <section className="ls-sh-card ls-os-info" aria-labelledby="order-info-title">
          <div className="ls-os-info-head">
            <h2 id="order-info-title" className="ls-sh-card-title">
              {o.orderInfo}
            </h2>
            <span className="ls-os-code" translate="no">
              {order.code}
            </span>
          </div>
          <OrderItems order={order} locale={locale} />
          <OrderTotals order={order} locale={locale} hasShipping={hasShipping} />
          <OrderAddress order={order} locale={locale} />
        </section>
        {cancelDialog}
      </OrderFrame>
    );
  }

  return (
    <AccountScreen
      title={o.detailPageTitle}
      description={`${o.codeLabel} ${order.code}, ${fill(o.placedOn, { time: formatDateTime(order.placedAt, SHOP_ZONE, locale) })}`}
      backLabel={o.backLabel}
      parentLabel={o.crumbOrders}
    >
      {notices}
      <div className="ls-order-layout" data-closed={closed ? 'true' : undefined}>
        <div className="ls-order-main">
          <Card as="section" aria-label={o.status}>
            <CardHeader
              title={o.status}
              actions={
                timeIsUp ? (
                  <Badge tone="danger" icon="alert-triangle">
                    {o.expiredBadge}
                  </Badge>
                ) : (
                  <OrderStateBadge state={order.state} label={o.state[order.state]} />
                )
              }
            />
            {checking ? (
              <p className="ls-shop-checking" role="status">
                <Spinner /> {o.checking}
              </p>
            ) : null}
            <p className="ls-shop-state">
              {timeIsUp
                ? o.expiredBody
                : closed && !order.paidAt
                  ? `${stateLine} ${o.notCharged}`
                  : stateLine}
            </p>
            {browse ? (
              <div>
                <Link
                  className={buttonClass('secondary')}
                  href={`/${locale}/products`}
                  transitionTypes={NAV_TRANSITION}
                >
                  {o.emptyAction}
                </Link>
              </div>
            ) : null}
            {orderProgress(order) ? (
              <OrderProgress order={order} locale={locale} />
            ) : (
              <OrderTimeline order={order} locale={locale} />
            )}
            {order.state === 'WAITING_GOODS' ? (
              <p className="ls-shop-note">{o.waitingNote}</p>
            ) : null}
            {sales &&
            sales !== 'failed' &&
            (order.state === 'PAID' || order.state === 'READY_TO_SHIP') ? (
              <p className="ls-shop-note">{fill(o.promise, promiseNumbers(sales))}</p>
            ) : null}
          </Card>
          <OrderFulfilment order={order} locale={locale} onUpdated={accept} hideDates />
          <Card as="section" aria-label={o.lines}>
            <CardHeader title={o.lines} />
            {/* One hairline row per line: the name (it wraps), "quantity × price" and its state under it, the line total at the
                trailing edge. No numbering, no equation. */}
            <ul className="ls-order-lines">
              {order.lines.map((line) => {
                const name = locale === 'vi' ? line.nameVi : line.nameEn;
                const label = locale === 'vi' ? line.variantLabelVi : line.variantLabelEn;
                return (
                  <li key={line.id} className="ls-order-line">
                    <div className="ls-order-line-main">
                      {/* The name of an order line already carries its variant ("Kem - 50 ml"): the label is added only when it does not. */}
                      <span className="ls-order-line-name">
                        {name}
                        {label && !name.includes(label) ? ` (${label})` : ''}
                      </span>
                      <span className="ls-shop-line-meta">
                        {line.quantity} × {formatVnd(line.unitPriceVnd, locale)}
                      </span>
                      {line.mode === 'PRE_ORDER' ||
                      (line.status === 'CANCELLED' && !closed) ||
                      line.refundedVnd ? (
                        <span className="ls-shop-line-note">
                          {line.mode === 'PRE_ORDER' ? (
                            <Badge tone="outline" icon={false}>
                              {o.preOrder}
                            </Badge>
                          ) : null}
                          {/* A line cancelled inside a live order says so; a cancelled order says it once, in its badge. */}
                          {line.status === 'CANCELLED' && !closed ? (
                            <Badge tone="neutral" icon="x-circle">
                              {o.lineCancelled}
                            </Badge>
                          ) : null}
                          {line.mode === 'PRE_ORDER' &&
                          line.status !== 'CANCELLED' &&
                          order.state !== 'AWAITING_PAYMENT' ? (
                            <span className="ls-shop-line-meta">
                              <Icon name="clock" size={16} aria-hidden="true" />
                              {fill(o.preOrderWait, {
                                range: expectedRange(line, locale, {
                                  range: o.expectedRange,
                                  afterPayment: o.afterPayment,
                                }),
                              })}
                            </span>
                          ) : null}
                          {line.refundedVnd ? (
                            <span className="ls-shop-line-meta">
                              {fill(o.lineRefunded, {
                                amount: formatVnd(line.refundedVnd, locale),
                              })}
                            </span>
                          ) : null}
                        </span>
                      ) : null}
                    </div>
                    <strong className="ls-order-line-total">
                      {formatVnd(line.lineTotalVnd, locale)}
                    </strong>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
        <div className="ls-order-side">
          <Card as="section" aria-label={s.cart.summary} className="ls-order-summary">
            <CardHeader title={s.cart.summary} />
            <Stack gap="block">
              <DescriptionList
                layout="totals"
                items={[
                  { label: o.subtotal, value: formatVnd(order.subtotalVnd, locale) },
                  ...(BigInt(order.discountVnd) > 0n
                    ? [{ label: o.discount, value: `−${formatVnd(order.discountVnd, locale)}` }]
                    : []),
                  {
                    label: o.shipping,
                    value: hasShipping ? formatVnd(order.shippingFeeVnd, locale) : o.free,
                  },
                  { label: o.total, value: formatVnd(order.totalVnd, locale), strong: true },
                ]}
              />
            </Stack>
            <OrderAddress order={order} locale={locale} />
          </Card>
        </div>
      </div>
      {cancelDialog}
    </AccountScreen>
  );
}

/**
 * The frame of one online order (31, 32 and, later, 18 PNG pairs): the account sidebar from 1024 px (the same one as the booking pages), a
 * breadcrumb from 768 px (Trang chủ > Tài khoản > Đơn hàng > this order) and, on a phone, the Back chevron, then the page's one h1 in the serif
 * with a sentence. `mark` puts a round check above the title (the page after a payment).
 */
function OrderFrame({
  title,
  lead,
  mark,
  children,
}: {
  title: string;
  lead?: string | undefined;
  mark?: 'check' | undefined;
  children: ReactNode;
}) {
  const { t, locale, base, sessionLost } = useCustomer();
  const o = getShopText(locale).orders;
  const home = getSiteText(locale).nav.home;
  return (
    <Band tone="page" className="ls-os-wrap">
      <div className="ls-bk-shell">
        <AccountSidebar current="orders" />
        <div className="ls-bk-col">
          <div className="ls-sh-head ls-os-head" data-mark={mark}>
            <div className="ls-sh-back">
              <PageBack root={base} publicHome={`/${locale}`} menuRoot label={o.backLabel} />
            </div>
            <div className="ls-sh-crumbs">
              <Breadcrumb
                label={o.crumbs}
                crumbs={[
                  { label: home, href: `/${locale}` },
                  { label: o.crumbAccount, href: base, remember: false },
                  { label: o.crumbOrders, href: `${base}/orders` },
                  { label: title },
                ]}
              />
            </div>
            <div className="ls-sh-titles">
              {mark ? (
                <span className="ls-os-mark" aria-hidden="true">
                  <Icon name="check" size={32} />
                </span>
              ) : null}
              <h1 className="ls-sh-title">{title}</h1>
              {lead ? <p className="ls-sh-lead">{lead}</p> : null}
            </div>
          </div>
          <div className="ls-sh-content">
            {sessionLost ? <Notice tone="warning">{t.errors.sessionLost}</Notice> : null}
            {children}
          </div>
        </div>
      </div>
    </Band>
  );
}

/** The ticking clock of the payment time (mm:ss, tabular digits): the only part of the pay panel that updates each second. */
function OrderClock({ deadlineAt }: { deadlineAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = secondsLeft(deadlineAt, now);
  return (
    <span
      className="ls-pay-clock-time"
      data-urgent={left !== null && left < 300 ? 'true' : undefined}
    >
      {left === null ? '--:--' : formatCountdown(left)}
    </span>
  );
}

/**
 * The payment card of an unpaid order (31 PNG pair): the real QR code PayOS gave for this order (made in the browser from the code; none
 * is drawn when PayOS has given none), the amount in the accent, the time left, the button that opens the PayOS page (the way on a phone,
 * where a code on the same screen cannot be scanned) and "Hủy đơn", and the three-step guide. The order is read again by the page itself
 * (after the bank, every 5 seconds; at the deadline), so nothing here claims a payment: "đã thanh toán" only ever comes from the API.
 */
function PayPanel({
  order,
  locale,
  checking,
  paying,
  canPay,
  canCancel,
  onPay,
  onCancel,
}: {
  order: OnlineOrderResponse;
  locale: Locale;
  checking: boolean;
  paying: boolean;
  canPay: boolean;
  canCancel: boolean;
  onPay: () => void;
  onCancel: () => void;
}) {
  const o = getShopText(locale).orders;
  const code = order.payment?.qrCode ?? null;
  const qr = useQrImage(code, 480);
  const amount = formatVnd(order.totalVnd, locale);
  return (
    <section className="ls-sh-card ls-pay" aria-labelledby="pay-panel-title">
      <h2 id="pay-panel-title" className="ls-visually-hidden">
        {o.payTitle}
      </h2>
      <div className="ls-pay-qr">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser
          <img src={qr} alt={fill(o.qrAlt, { code: order.code })} width={240} height={240} />
        ) : code ? (
          // The code is being drawn in the browser: the picture's own square and the caption's line are held, so the amount and the guide under them do not drop when it appears (CLS 0.104 at 390 px).
          <p className="ls-pay-qr-wait" role="status">
            {o.qrLoading}
          </p>
        ) : (
          <p className="ls-pay-qr-empty">{o.noQr}</p>
        )}
        {qr || code ? (
          <p className="ls-pay-qr-caption" data-held={qr ? undefined : 'true'}>
            {o.qrCaption}
          </p>
        ) : null}
      </div>
      <div className="ls-pay-main">
        <p className="ls-pay-status" role="status">
          <Icon name="clock" size={16} aria-hidden="true" />
          {checking ? o.checking : o.payStatus}
        </p>
        <div className="ls-pay-amount-block">
          <p className="ls-pay-amount-label">{o.amountDue}</p>
          <p className="ls-pay-amount">{amount}</p>
        </div>
        <div className="ls-pay-clock">
          <span className="ls-pay-clock-label">{o.countdown}</span>
          <span className="ls-pay-clock-box" aria-hidden="true">
            <Icon name="clock" size={20} />
            <OrderClock deadlineAt={order.deadlineAt} />
          </span>
          {order.deadlineAt ? (
            <span className="ls-visually-hidden">
              {fill(o.payBy, { time: formatClock(order.deadlineAt, locale) })}
            </span>
          ) : null}
        </div>
        {canPay || canCancel ? (
          <div className="ls-pay-actions">
            {canPay ? (
              <Button variant="primary" size="md" loading={paying} onClick={onPay}>
                {paying ? o.paying : o.payOpen}
                <Icon name="arrow-right" aria-hidden="true" />
              </Button>
            ) : null}
            {canCancel ? (
              <Button variant="danger-outline" icon="x-circle" onClick={onCancel} disabled={paying}>
                {o.cancel}
              </Button>
            ) : null}
          </div>
        ) : null}
        {order.deadlineAt ? (
          <p className="ls-sh-hint">
            {fill(o.payBy, { time: formatClock(order.deadlineAt, locale) })}
          </p>
        ) : null}
      </div>
      <div className="ls-pay-guide">
        <h3 className="ls-pay-guide-title">{o.guideTitle}</h3>
        <ol>
          <li>{o.guide1}</li>
          <li>{fill(o.guide2, { amount })}</li>
          <li>{o.guide3}</li>
        </ol>
      </div>
    </section>
  );
}

/** The lines of an order as a table from 768 px (Sản phẩm, Số lượng, Đơn giá, Thành tiền) and as stacked rows below it; the data has no picture of a line. */
function OrderItems({ order, locale }: { order: OnlineOrderResponse; locale: Locale }) {
  const o = getShopText(locale).orders;
  return (
    <div className="ls-os-items">
      <div className="ls-os-cols" aria-hidden="true">
        <span>{o.colProduct}</span>
        <span>{o.colQuantity}</span>
        <span>{o.unit}</span>
        <span>{o.colTotal}</span>
      </div>
      <ul className="ls-os-rows">
        {order.lines.map((line) => {
          const name = locale === 'vi' ? line.nameVi : line.nameEn;
          const label = locale === 'vi' ? line.variantLabelVi : line.variantLabelEn;
          return (
            <li key={line.id}>
              <span className="ls-os-name">
                {name}
                {label && !name.includes(label) ? (
                  <span className="ls-sh-line-meta">{label}</span>
                ) : null}
                {line.mode === 'PRE_ORDER' ? (
                  <Badge tone="outline" icon={false}>
                    {o.preOrder}
                  </Badge>
                ) : null}
              </span>
              <span className="ls-os-qty">
                <span className="ls-visually-hidden">{o.colQuantity}: </span>
                {line.quantity}
              </span>
              <span className="ls-os-unit">
                <span className="ls-visually-hidden">{o.unit}: </span>
                {formatVnd(line.unitPriceVnd, locale)}
              </span>
              <strong className="ls-os-total">
                <span className="ls-visually-hidden">{o.colTotal}: </span>
                {formatVnd(line.lineTotalVnd, locale)}
              </strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Subtotal, discount, shipping and the total in a tinted bar (31 PNG pair); every amount is the order's own. */
function OrderTotals({
  order,
  locale,
  hasShipping,
}: {
  order: OnlineOrderResponse;
  locale: Locale;
  hasShipping: boolean;
}) {
  const o = getShopText(locale).orders;
  return (
    <div className="ls-os-totals">
      <dl>
        <div>
          <dt>{o.subtotal}</dt>
          <dd>{formatVnd(order.subtotalVnd, locale)}</dd>
        </div>
        {BigInt(order.discountVnd) > 0n ? (
          <div>
            <dt>{o.discount}</dt>
            <dd>{`−${formatVnd(order.discountVnd, locale)}`}</dd>
          </div>
        ) : null}
        <div>
          <dt>{o.shipping}</dt>
          <dd>{hasShipping ? formatVnd(order.shippingFeeVnd, locale) : o.free}</dd>
        </div>
      </dl>
      <p className="ls-os-grand">
        <span>{o.totalDue}</span>
        <strong>{formatVnd(order.totalVnd, locale)}</strong>
      </p>
    </div>
  );
}

/** The delivery address of the order: plain lines under a small heading, in the same card as the amounts. */
function OrderAddress({ order, locale }: { order: OnlineOrderResponse; locale: Locale }) {
  const o = getShopText(locale).orders;
  return (
    <section className="ls-order-address" aria-labelledby="order-address-title">
      <h2 className="ls-order-address-title" id="order-address-title">
        {o.delivery}
      </h2>
      <p>{order.recipient.name}</p>
      <p translate="no">{nationalPhone(order.recipient.phone)}</p>
      <p>
        {[order.recipient.street, order.recipient.ward, order.recipient.provinceName]
          .filter((part) => part !== '')
          .join(', ')}
      </p>
    </section>
  );
}

/**
 * Where an order is on its way, as four steps (the 32 phone PNG): paid, being prepared (or waiting for goods), on the way, received. The
 * step it is at is marked, the earlier ones are ticked with the moment they happened (paid, shipped, received: the dates the order has),
 * the later ones are plain. An order that is not on this road (a failed delivery, a cancelled order) has no progress list: it keeps its
 * own list of moments.
 */
export function orderProgress(
  order: Pick<OnlineOrderResponse, 'state' | 'paidAt' | 'shipment' | 'deliveredAt'>,
):
  | {
      key: 'paid' | 'preparing' | 'waiting' | 'shipping' | 'done';
      at: string | null;
      status: 'done' | 'current' | 'todo';
    }[]
  | null {
  const at = {
    paid: order.paidAt,
    shipping: order.shipment?.shippedAt ?? null,
    done: order.deliveredAt,
  };
  const preparing = order.state === 'WAITING_GOODS' ? 'waiting' : 'preparing';
  const place: Record<string, number> = {
    PAID: 1,
    READY_TO_SHIP: 1,
    WAITING_GOODS: 1,
    SHIPPED: 2,
    COMPLETED: 3,
  };
  const current = place[order.state];
  if (current === undefined) return null;
  const keys = ['paid', preparing, 'shipping', 'done'] as const;
  return keys.map((key, index) => ({
    key,
    at: key === 'paid' || key === 'shipping' || key === 'done' ? at[key] : null,
    // The last step, once reached, is ticked rather than "current" (nothing follows it).
    status:
      index < current || (index === current && current === 3)
        ? 'done'
        : index === current
          ? 'current'
          : 'todo',
  }));
}

function OrderProgress({ order, locale }: { order: OnlineOrderResponse; locale: Locale }) {
  const o = getShopText(locale).orders;
  const steps = orderProgress(order);
  if (!steps) return null;
  return (
    <section className="ls-ok-progress" aria-labelledby="order-progress-title">
      <h2 id="order-progress-title" className="ls-sh-card-title">
        {o.progressTitle}
      </h2>
      <ol>
        {steps.map((step) => (
          <li
            key={step.key}
            data-status={step.status}
            aria-current={step.status === 'current' ? 'step' : undefined}
          >
            <span className="ls-ok-dot" aria-hidden="true">
              {step.status === 'done' ? <Icon name="check" size={14} /> : null}
            </span>
            <span className="ls-ok-step">
              <strong>{o.progress[step.key]}</strong>
              {step.at ? <span>{formatDateTime(step.at, SHOP_ZONE, locale)}</span> : null}
              {step.status === 'current' ? <span>{o.stateHint[order.state]}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * The page after a payment (32 PNG pair): the order with its state badge, what was bought, the next step in words (desktop) or the progress list
 * (phone), and the two ways on. "Xem đơn hàng" shows the order itself on this page (its address, shipment and every moment); it is a button, not a
 * link, because the page is already the order.
 */
function SuccessPanel({
  order,
  locale,
  onView,
}: {
  order: OnlineOrderResponse;
  locale: Locale;
  onView: () => void;
}) {
  const o = getShopText(locale).orders;
  return (
    <section className="ls-sh-card ls-ok" aria-labelledby="ok-order-title">
      <div className="ls-ok-head">
        <div>
          <h2 id="ok-order-title" className="ls-sh-card-title">
            <span translate="no">{fill(o.orderNo, { code: order.code })}</span>
          </h2>
          <p className="ls-sh-hint">
            {fill(o.placedOn, { time: formatDateTime(order.placedAt, SHOP_ZONE, locale) })}
          </p>
        </div>
        <OrderStateBadge state={order.state} label={o.state[order.state]} />
      </div>
      <OrderItems order={order} locale={locale} />
      <div className="ls-ok-next">
        <span className="ls-ok-next-mark" aria-hidden="true">
          <Icon name="package" size={24} />
        </span>
        <div>
          <p className="ls-ok-next-title">
            {o.nextStep}: {o.state[order.state]}
          </p>
          <p className="ls-sh-hint">{o.stateHint[order.state]}</p>
        </div>
      </div>
      <OrderProgress order={order} locale={locale} />
      <div className="ls-ok-actions">
        <Button variant="primary" size="lg" onClick={onView}>
          {o.viewOrder}
        </Button>
        <Link
          className={buttonClass('secondary', 'lg')}
          href={`/${locale}/products`}
          transitionTypes={NAV_TRANSITION}
        >
          {o.continueShopping}
        </Link>
      </div>
    </section>
  );
}
