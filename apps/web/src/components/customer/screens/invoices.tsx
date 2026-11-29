'use client';

import type {
  CustomerInvoiceDetail,
  CustomerInvoiceLine,
  CustomerInvoiceListResponse,
  CustomerInvoicePayment,
  CustomerInvoiceSummary,
} from '@lucy-spa/contracts';
import {
  CursorPagination,
  DataTable,
  Notice,
  type DataTableColumn,
  type IconName,
} from '@lucy-spa/ui';
import { useEffect, useMemo, useState } from 'react';
import { fill } from '../../../i18n/customer';
import { productOrdersDictionary } from '../../../i18n/product-orders';
import { ApiError } from '../../../lib/api/client';
import { customerErrorMessage, formatDateTime, formatStamp } from '../../../lib/customer/booking';
import {
  appendPage,
  formatBusinessDate,
  formatVnd,
  invoiceTone,
} from '../../../lib/customer/invoice';
import { bookingHref } from '../../../lib/site-nav';
import { AcCard } from '../account-ui';
import { PrintButton } from '../../public/print-button';
import { AccountScreen } from '../account-frame';
import { expectedRange, memberCursorLabels, orderLineTone } from '../member-format';
import { useMemberPaging, useUrlPage } from '../member-paging';
import { MemberEmpty, RowLink, StatusBadge } from '../member-ui';
import { useCustomer } from '../session';
import { LoadState, NotFoundPage, useFetch } from './bookings';
import { ReviewBlock, useReviewPrompt } from './review-card';

/** An invoice state with its icon and word (B18): a cancelled invoice is neutral with a cross. */
function InvoiceStatus({ status }: { status: CustomerInvoiceSummary['status'] }) {
  const { t } = useCustomer();
  return (
    <StatusBadge tone={invoiceTone(status)} icon={status === 'CANCELLED' ? 'x-circle' : undefined}>
      {t.invoices.status[status]}
    </StatusBadge>
  );
}

/** "Hóa đơn của tôi": the invoices the signed-in customer paid for, newest first, from the server (the 14 PNG: one table, a card each on a phone). */
export function CustomerInvoicesScreen() {
  const { api, t, locale, base } = useCustomer();
  const paging = useMemberPaging(t, t.invoices.title);
  const first = useFetch(
    () => api.get<CustomerInvoiceListResponse>('/api/v1/me/invoices'),
    'invoices',
    { cache: '/api/v1/me/invoices' },
  );
  const [more, setMore] = useState<{
    items: CustomerInvoiceSummary[];
    cursor: string | null | undefined;
    /** Further pages fetched with "Xem thêm". */
    pages: number;
  }>({ items: [], cursor: undefined, pages: 0 });
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // How many "Xem thêm" pages are shown lives in the address bar (wig invoices.tsx:163): Back from an invoice or a reload shows them again.
  const [loaded, setLoaded] = useUrlPage('loaded');
  // `undefined` = no further page fetched yet: continue from the first response.
  const next = !first.data ? null : more.cursor === undefined ? first.data.nextCursor : more.cursor;

  async function loadMore(fromButton: boolean) {
    if (loading || !next) return;
    setLoading(true);
    setFailure(null);
    try {
      const page = await api.get<CustomerInvoiceListResponse>(
        `/api/v1/me/invoices?cursor=${encodeURIComponent(next)}`,
      );
      setMore((current) => ({
        items: appendPage(current.items, page.invoices),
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

  // One branch only: a column that says the same thing on every row is left out (it was cut off and told nothing).
  const oneBranch =
    new Set([...(first.data?.invoices ?? []), ...more.items].map((item) => item.branch.name))
      .size <= 1;
  // The invoice's code, the day, the total, what is still due, the state, and "Xem chi tiết" (the row's one stretched link).
  // One column set per language and branch case, not per render (a client table re-sorts when its columns change).
  const columns = useMemo<DataTableColumn<CustomerInvoiceSummary>[]>(() => {
    const all: DataTableColumn<CustomerInvoiceSummary>[] = [
      {
        key: 'code',
        header: t.invoices.code,
        mobileTitle: true,
        cell: (item) => <span translate="no">{item.code}</span>,
      },
      {
        key: 'date',
        header: t.invoices.columns.date,
        cell: (item) => formatBusinessDate(item.businessDate, locale),
      },
      {
        key: 'branch',
        header: t.invoices.columns.branch,
        hideBelow: 'xl',
        cell: (item) => item.branch.name,
      },
      {
        key: 'total',
        header: t.invoices.columns.total,
        numeric: true,
        cell: (item) => formatVnd(item.totalVnd, locale),
      },
      {
        key: 'balance',
        header: t.invoices.columns.balance,
        numeric: true,
        cell: (item) =>
          formatVnd(item.status === 'PENDING_PAYMENT' ? item.balanceVnd : '0', locale),
      },
      {
        key: 'status',
        header: t.invoices.columns.status,
        cell: (item) => <InvoiceStatus status={item.status} />,
      },
      {
        key: 'open',
        header: t.invoices.columns.actions,
        actions: true,
        cell: (item) => (
          <RowLink href={`${base}/invoices/${item.id}`} label={`${t.invoices.open}: ${item.code}`}>
            {t.invoices.open}
          </RowLink>
        ),
      },
    ];
    return oneBranch ? all.filter((column) => column.key !== 'branch') : all;
  }, [t, locale, base, oneBranch]);

  if (!first.data) {
    return (
      <AccountScreen title={t.invoices.title} description={t.invoices.listLead}>
        <LoadState error={first.error} retry={first.retry} />
      </AccountScreen>
    );
  }
  const shown = appendPage(first.data.invoices, more.items);

  if (shown.length === 0) {
    return (
      <AccountScreen title={t.invoices.title} description={t.invoices.listLead}>
        <MemberEmpty
          icon="receipt"
          title={t.invoices.emptyTitle}
          actionHref={bookingHref(locale)}
          actionLabel={t.home.bookCta}
        >
          {t.invoices.empty}
        </MemberEmpty>
      </AccountScreen>
    );
  }

  return (
    <AccountScreen title={t.invoices.title} description={t.invoices.listLead}>
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      <DataTable
        mode="client"
        className="ls-ac-table ls-mem-rows ls-ac-table-alone"
        caption={fill(t.list.table, { list: t.invoices.title })}
        columns={columns}
        rows={shown}
        rowKey={(item) => item.id}
        paging={paging}
      />
      {next ? (
        <CursorPagination
          hasNext
          loading={loading}
          onNext={() => void loadMore(true)}
          labels={memberCursorLabels(t, t.invoices.title, t.invoices.loadMore)}
        />
      ) : null}
    </AccountScreen>
  );
}

/** One own invoice. A foreign, guest-payer, draft or missing invoice all read as "not found". */
export function CustomerInvoiceDetailScreen({ id }: { id: string }) {
  const { api, t, locale, base } = useCustomer();
  const detail = useFetch(() => api.get<CustomerInvoiceDetail>(`/api/v1/me/invoices/${id}`), id, {
    cache: `/api/v1/me/invoices/${id}`,
  });
  // Read beside the invoice, not after it (rbp invoices.tsx:392); shown only for a paid invoice.
  const review = useReviewPrompt(id);

  if (!detail.data) {
    if (detail.error instanceof ApiError && detail.error.code === 'NOT_FOUND') {
      return (
        <NotFoundPage
          message={t.invoices.notFound}
          backHref={`${base}/invoices`}
          backLabel={t.invoices.title}
        />
      );
    }
    return (
      <AccountScreen
        title={t.invoices.detailTitle}
        backLabel={t.invoices.back}
        parentLabel={t.invoices.tabLabel}
        hold={{ lead: 1, action: 'button' }}
        narrow
      >
        <LoadState error={detail.error} retry={detail.retry} />
      </AccountScreen>
    );
  }
  const invoice = detail.data;
  const zone = invoice.branch.timezone;
  const status = productOrdersDictionary(locale);
  const orders = status.accountBlock;
  const nameOf = (line: { nameVi: string; nameEn: string }) =>
    locale === 'vi' ? line.nameVi : line.nameEn;
  const linesBySequence = new Map(invoice.lines.map((line) => [line.sequence, line]));
  // Phase 6 P6-10 (T26): services and combos first, then the products; each group is its own card.
  const productSequences = new Set(invoice.productSequences ?? []);
  const groups = [
    {
      key: 'services' as const,
      title: t.invoices.services,
      icon: 'sparkles' as IconName,
      lines: invoice.lines.filter((line) => !productSequences.has(line.sequence)),
    },
    {
      key: 'products' as const,
      title: t.invoices.products,
      icon: 'shopping-bag' as IconName,
      lines: invoice.lines.filter((line) => productSequences.has(line.sequence)),
    },
  ].filter((group) => group.lines.length > 0);
  const lineColumns = (services: boolean): DataTableColumn<CustomerInvoiceLine>[] => [
    {
      key: 'name',
      header: t.invoices.nameColumn,
      mobileTitle: true,
      cell: (line) => {
        const recipientText = services
          ? line.forSelf
            ? t.invoices.forSelf
            : line.recipientName
              ? fill(t.invoices.forOther, { name: line.recipientName })
              : null
          : null;
        return (
          <span className="ls-mem-cell-stack">
            <span>{nameOf(line)}</span>
            {recipientText ? <span className="ls-mem-cell-sub">{recipientText}</span> : null}
          </span>
        );
      },
    },
    { key: 'qty', header: t.invoices.quantity, numeric: true, cell: (line) => line.quantity },
    {
      key: 'unit',
      header: t.invoices.unitPrice,
      numeric: true,
      cell: (line) => formatVnd(line.unitPriceVnd, locale),
    },
    {
      key: 'amount',
      header: t.invoices.amount,
      numeric: true,
      cell: (line) => formatVnd(line.grossVnd, locale),
    },
  ];
  const paymentColumns: DataTableColumn<CustomerInvoicePayment>[] = [
    {
      key: 'time',
      header: t.invoices.paymentTime,
      mobileTitle: true,
      cell: (payment) => formatStamp(payment.paidAt, zone, locale),
    },
    {
      key: 'method',
      header: t.invoices.paymentMethod,
      cell: (payment) => t.invoices.method[payment.method],
    },
    {
      key: 'amount',
      header: t.invoices.paymentAmount,
      numeric: true,
      cell: (payment) => formatVnd(payment.amountVnd, locale),
    },
    {
      key: 'state',
      header: t.invoices.paymentStatus,
      cell: (payment) =>
        payment.reversed ? (
          <StatusBadge tone="warning">{t.invoices.reversed}</StatusBadge>
        ) : (
          <StatusBadge tone="success" icon="check-circle">
            {t.invoices.paymentOk}
          </StatusBadge>
        ),
    },
  ];
  const facts: { label: string; value: string }[] = [
    { label: t.invoices.branch, value: invoice.branch.name },
    { label: t.invoices.issuedAt, value: formatDateTime(invoice.finalizedAt, zone, locale) },
    ...(invoice.paidAt
      ? [{ label: t.invoices.paidAt, value: formatDateTime(invoice.paidAt, zone, locale) }]
      : []),
    ...(invoice.cancelledAt
      ? [
          {
            label: t.invoices.cancelledAt,
            value: formatDateTime(invoice.cancelledAt, zone, locale),
          },
        ]
      : []),
  ];
  const totals: { label: string; value: string; strong?: boolean; tone?: 'remaining' }[] = [
    { label: t.invoices.subtotal, value: formatVnd(invoice.subtotalVnd, locale) },
    ...(invoice.discount
      ? [
          {
            label: `${t.invoices.discount} (${locale === 'vi' ? invoice.discount.nameVi : invoice.discount.nameEn}${
              invoice.discount.voucherCode
                ? `, ${fill(t.invoices.voucher, { code: invoice.discount.voucherCode })}`
                : ''
            })`,
            value: `−${formatVnd(invoice.discount.amountVnd, locale)}`,
          },
        ]
      : []),
    { label: t.invoices.total, value: formatVnd(invoice.totalVnd, locale), strong: true },
    { label: t.invoices.paid, value: formatVnd(invoice.paidVnd, locale) },
    ...(invoice.status === 'PENDING_PAYMENT'
      ? [
          {
            label: t.invoices.remaining,
            value: formatVnd(invoice.balanceVnd, locale),
            strong: true,
            tone: 'remaining' as const,
          },
        ]
      : []),
  ];
  return (
    <AccountScreen
      title={t.invoices.detailTitle}
      description={formatBusinessDate(invoice.visitDate, locale)}
      actions={
        <>
          <InvoiceStatus status={invoice.status} />
          <span className="ls-ac-print">
            <PrintButton variant="secondary" size="md" label={t.invoices.print} />
          </span>
        </>
      }
      backLabel={t.invoices.back}
      parentLabel={t.invoices.tabLabel}
    >
      <div className="ls-ac-invoice">
        <p className="ls-ac-print ls-ac-hint">{t.invoices.printHint}</p>
        <AcCard title={t.invoices.infoTitle} icon="receipt">
          <dl className="ls-ac-facts">
            <div>
              <dt>
                <span>{t.invoices.code}</span>
              </dt>
              <dd translate="no">{invoice.code}</dd>
            </div>
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>
                  <span>{fact.label}</span>
                </dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </AcCard>
        {groups.map((group) => (
          <AcCard key={group.key} title={group.title} icon={group.icon}>
            <DataTable
              mode="client"
              className="ls-ac-table"
              caption={group.title}
              columns={lineColumns(group.key === 'services')}
              rows={group.lines}
              rowKey={(line) => String(line.sequence)}
              paging={{ off: 'the lines of one invoice' }}
            />
          </AcCard>
        ))}
        {invoice.productOrder ? (
          <AcCard title={orders.title} icon="package">
            <p className="ls-ac-quiet">{orders.note}</p>
            {invoice.productOrder.lines.some((line) => line.status === 'ARRIVED') ? (
              <Notice tone="success">{orders.arrivedHint}</Notice>
            ) : null}
            <p className="ls-mem-line-meta">
              <span>{orders.code}</span>
              <span translate="no">{invoice.productOrder.code}</span>
            </p>
            <ul className="ls-mem-lines">
              {invoice.productOrder.lines.map((line) => {
                const source = linesBySequence.get(line.sequence);
                const waiting = !(
                  line.status === 'CANCELLED' ||
                  line.status === 'ARRIVED' ||
                  line.status === 'HANDED_OVER' ||
                  line.status === 'COMPLETED'
                );
                return (
                  <li key={line.sequence} className="ls-mem-line">
                    <div className="ls-mem-line-head">
                      <p className="ls-mem-line-name">{source ? nameOf(source) : ''}</p>
                      <StatusBadge
                        tone={orderLineTone(line.status)}
                        icon={line.status === 'CANCELLED' ? 'x-circle' : undefined}
                      >
                        {status.customerStatus[line.status]}
                      </StatusBadge>
                    </div>
                    {waiting ? (
                      <p className="ls-mem-line-meta">
                        <span>
                          {orders.expected}:{' '}
                          {expectedRange(line, locale, {
                            range: orders.range,
                            afterPayment: orders.afterPayment,
                          })}
                        </span>
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </AcCard>
        ) : null}
        <div className="ls-ac-split ls-ac-split-wide">
          <AcCard title={t.invoices.payments} icon="credit-card">
            {invoice.payments.length === 0 ? (
              <p className="ls-ac-quiet">{t.invoices.noPayments}</p>
            ) : (
              <DataTable
                mode="client"
                className="ls-ac-table"
                caption={t.invoices.payments}
                columns={paymentColumns}
                rows={invoice.payments.map((payment, index) => ({
                  ...payment,
                  id: `${payment.id}-${index}`,
                }))}
                rowKey={(payment) => payment.id}
                paging={{ off: 'the payments of one invoice' }}
              />
            )}
          </AcCard>
          <AcCard title={t.invoices.totalsTitle} icon="wallet">
            <dl className="ls-ac-totals">
              {totals.map((row) => (
                <div
                  key={row.label}
                  data-strong={row.strong ? 'true' : undefined}
                  data-tone={row.tone}
                >
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="ls-ac-quiet">{t.invoices.note}</p>
          </AcCard>
        </div>
        {invoice.status === 'PAID' ? <ReviewBlock prompt={review.data} /> : null}
      </div>
    </AccountScreen>
  );
}
