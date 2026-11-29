'use client';

import type {
  CustomerBookingListResponse,
  CustomerBookingSummary,
  CustomerInvoiceListResponse,
  CustomerInvoiceSummary,
  CustomerLoyaltySummaryResponse,
  NotificationItem,
  NotificationPage,
} from '@lucy-spa/contracts';
import {
  buttonClass,
  DataTable,
  Icon,
  Skeleton,
  type DataTableColumn,
  type IconName,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { useMemo } from 'react';
import { fill } from '../../../i18n/customer';
import { customerLoyaltyDictionary } from '../../../i18n/customer-loyalty';
import { loyaltyNames as loyaltyDictionary } from '../../../i18n/loyalty-names';
import { customerErrorMessage, formatDay, formatTime } from '../../../lib/customer/booking';
import { formatBusinessDate, formatVnd, invoiceTone } from '../../../lib/customer/invoice';
import { CTA_SHEEN } from '../../../lib/cta';
import { NAV_TRANSITION } from '../../../lib/nav-transition';
import { BookingLink } from '../../public/booking-link';
import { TierChip } from '../tier-icon';
import { notificationHref, notificationMessage } from '../../../lib/notifications';
import { timestampParts } from '../../notifications/unread';
import { AcCard } from '../account-ui';
import { AccountScreen, accountSections, SECTION_ICONS } from '../account-frame';
import { formatPoints } from '../member-format';
import { RowLink, StatusBadge } from '../member-ui';
import { useCustomer, useCustomerAccount } from '../session';
import { useFetch } from './bookings';

/** The services of a booking in full (they wrap; nothing is cut). */
function servicesText(item: CustomerBookingSummary, locale: 'vi' | 'en'): string {
  return item.serviceNames.map((name) => (locale === 'vi' ? name.vi : name.en)).join(', ');
}

const SHOWN_INVOICES = 4;
const SHOWN_NOTICES = 4;

/** One line of a block that has nothing (or could not load) to show. */
function Quiet({ children }: { children: string }) {
  return <p className="ls-ac-quiet">{children}</p>;
}

/** The next appointment: its services, the day, the time and the branch (as the real record gives them), and the way to its page. */
function NextBooking({ next, more }: { next: CustomerBookingSummary; more: number }) {
  const { t, locale, base } = useCustomer();
  const zone = next.branch.timezone;
  const facts: { icon: IconName; label: string; value: string }[] = [
    { icon: 'calendar', label: t.book.when, value: formatDay(next.startsAt, zone, locale) },
    {
      icon: 'clock',
      label: t.bookings.durationLabel,
      value: `${formatTime(next.startsAt, zone, locale)} – ${formatTime(next.endsAt, zone, locale)}`,
    },
    { icon: 'map-pin', label: t.book.branch, value: next.branch.name },
  ];
  return (
    <div className="ls-ac-next">
      <p className="ls-ac-next-name">{servicesText(next, locale) || '—'}</p>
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
      <div className="ls-ac-next-actions">
        <Link
          href={`${base}/bookings/${next.id}`}
          className={buttonClass('primary', 'md', CTA_SHEEN)}
          transitionTypes={NAV_TRANSITION}
        >
          {t.home.detail}
        </Link>
        <StatusBadge tone="success" icon="check-circle">
          {t.bookings.status[next.status]}
        </StatusBadge>
      </div>
      {more > 0 ? (
        <p className="ls-ac-quiet">{fill(t.home.moreUpcoming, { count: more })}</p>
      ) : null}
    </div>
  );
}

/** One points wallet as a block of the one wallets card (v2, DESIGN.md 18.0.4): its name, the balance in figures and the tier. */
function WalletBlock({ wallet }: { wallet: CustomerLoyaltySummaryResponse['wallets'][number] }) {
  const { t, locale } = useCustomer();
  const l = loyaltyDictionary(locale);
  return (
    <div className="ls-ac-wallet" data-wallet={wallet.wallet}>
      <p className="ls-ac-wallet-label">{l.wallets[wallet.wallet]}</p>
      <p className="ls-ac-wallet-points">
        {fill(t.home.points, { n: formatPoints(wallet.balancePoints, locale) })}
      </p>
      <TierChip tier={wallet.tier}>{l.tiers[wallet.tier]}</TierChip>
    </div>
  );
}

/** The latest invoices as a small table (a stacked card each on a phone); the row opens the invoice. */
function RecentInvoices({ items }: { items: readonly CustomerInvoiceSummary[] }) {
  const { t, locale, base } = useCustomer();
  // One branch only: a column that says the same thing on every row is left out (as in the bookings list).
  const oneBranch = new Set(items.map((item) => item.branch.name)).size <= 1;
  const columns = useMemo<DataTableColumn<CustomerInvoiceSummary>[]>(() => {
    const all: DataTableColumn<CustomerInvoiceSummary>[] = [
      {
        key: 'date',
        header: t.home.invoiceColumns.date,
        cell: (item) => formatBusinessDate(item.businessDate, locale),
      },
      {
        key: 'code',
        header: t.home.invoiceColumns.code,
        mobileTitle: true,
        cell: (item) => (
          <RowLink href={`${base}/invoices/${item.id}`} label={item.code}>
            <span translate="no">{item.code}</span>
          </RowLink>
        ),
      },
      {
        key: 'branch',
        header: t.home.invoiceColumns.branch,
        hideBelow: 'lg',
        cell: (item) => item.branch.name,
      },
      {
        key: 'total',
        header: t.home.invoiceColumns.total,
        numeric: true,
        cell: (item) => formatVnd(item.totalVnd, locale),
      },
      {
        key: 'status',
        header: t.home.invoiceColumns.status,
        cell: (item) => (
          <StatusBadge
            tone={invoiceTone(item.status)}
            icon={item.status === 'CANCELLED' ? 'x-circle' : undefined}
          >
            {t.invoices.status[item.status]}
          </StatusBadge>
        ),
      },
    ];
    return oneBranch ? all.filter((column) => column.key !== 'branch') : all;
  }, [t, locale, base, oneBranch]);
  return (
    <DataTable
      mode="client"
      className="ls-ac-table ls-ac-table-lines ls-mem-rows"
      drillDown
      caption={t.home.recentInvoices}
      columns={columns}
      rows={items}
      rowKey={(item) => item.id}
      paging={{
        off: 'the account home shows the latest four invoices; the full list is one link away',
      }}
    />
  );
}

/** The latest notifications: an unread dot, the message (a link when it has a page), the day. */
function RecentNotices({ items }: { items: readonly NotificationItem[] }) {
  const { locale, base } = useCustomer();
  const { account } = useCustomerAccount();
  return (
    <ul className="ls-ac-notices">
      {items.map((item) => {
        const message = notificationMessage(item, locale);
        const href = notificationHref(item, account, base);
        const { date } = timestampParts(item, locale);
        return (
          <li key={item.id} data-unread={item.readAt ? undefined : 'true'}>
            <span className="ls-ac-dot" aria-hidden="true" />
            <span className="ls-ac-notice-text">
              {href ? (
                <Link href={href} transitionTypes={NAV_TRANSITION}>
                  {message}
                </Link>
              ) : (
                message
              )}
            </span>
            <time dateTime={item.actionAt}>{date}</time>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The member area home (the 11 PNG pair, DESIGN.md 18.5.6): the greeting, then the next appointment and the two points wallets, then the latest
 * invoices and notifications, each block with its link to the full list. A phone also gets the seven places as one list above the blocks (the phone
 * PNG), below 768 px only; from there the tabs or the sidebar take over. Every block reads the real record; a block that cannot load says so alone.
 */
export function CustomerHomeScreen() {
  const { api, t, locale, base } = useCustomer();
  const { account } = useCustomerAccount();
  const bookings = useFetch(
    () => api.get<CustomerBookingListResponse>('/api/v1/me/bookings'),
    'home',
    { cache: '/api/v1/me/bookings' },
  );
  const loyalty = useFetch(
    () => api.get<CustomerLoyaltySummaryResponse>('/api/v1/me/loyalty'),
    'home-loyalty',
    { cache: '/api/v1/me/loyalty' },
  );
  const invoices = useFetch(
    () => api.get<CustomerInvoiceListResponse>('/api/v1/me/invoices'),
    'home-invoices',
    { cache: '/api/v1/me/invoices' },
  );
  const notices = useFetch(
    () => api.get<NotificationPage>('/api/v1/notifications', {}, { passive: true }),
    'home-notices',
    { cache: '/api/v1/notifications' },
  );
  const points = customerLoyaltyDictionary(locale);
  const upcoming = bookings.data?.upcoming ?? [];
  const next = upcoming[0];
  const recent = invoices.data?.invoices.slice(0, SHOWN_INVOICES) ?? [];
  const recentNotices = notices.data?.items.slice(0, SHOWN_NOTICES) ?? [];
  const loading = <Skeleton lines={2} />;
  // The two cards of the top row hold the room of their smallest loaded body while they wait (CSS `.ls-ac-wait`), so the rows under them do not jump when the answers come.
  const waiting = (slot: 'next' | 'wallets') => (
    <div className="ls-ac-wait" data-slot={slot}>
      {loading}
    </div>
  );
  const sections = accountSections(t, base);
  return (
    <AccountScreen
      title={fill(t.home.greetingTitle, { name: account.displayName })}
      description={t.home.intro}
    >
      {/* A phone has no tabs and no sidebar: the same places as one list (below 768 px only). */}
      <nav aria-label={t.nav.menu} className="ls-ac-hub">
        <ul>
          {sections.map((section) => (
            <li key={section.key}>
              <Link
                href={section.href}
                aria-current={section.key === 'home' ? 'page' : undefined}
                transitionTypes={NAV_TRANSITION}
              >
                <Icon name={SECTION_ICONS[section.key] ?? 'user'} size={20} aria-hidden="true" />
                <span>{section.label}</span>
                <Icon name="chevron-right" size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="ls-ac-grid" data-row="top">
        <AcCard
          title={t.home.upcoming}
          icon="calendar"
          href={`${base}/bookings`}
          linkLabel={t.home.viewAll}
          className="ls-ac-next-card"
        >
          {bookings.error ? (
            <Quiet>{customerErrorMessage(bookings.error, t)}</Quiet>
          ) : !bookings.data ? (
            waiting('next')
          ) : next ? (
            <NextBooking next={next} more={upcoming.length - 1} />
          ) : (
            <div className="ls-ac-next">
              <Quiet>{t.home.none}</Quiet>
              <Quiet>{t.home.bookHint}</Quiet>
              <div className="ls-ac-next-actions">
                <BookingLink locale={locale} className={buttonClass('primary', 'md', CTA_SHEEN)}>
                  {t.home.bookCta}
                </BookingLink>
              </div>
            </div>
          )}
        </AcCard>
        {loyalty.error ? (
          <AcCard title={t.home.hubRewards} icon="award" className="ls-ac-wallets-note">
            <Quiet>{customerErrorMessage(loyalty.error, t)}</Quiet>
          </AcCard>
        ) : !loyalty.data ? (
          <AcCard title={t.home.hubRewards} icon="award" className="ls-ac-wallets-note">
            {waiting('wallets')}
          </AcCard>
        ) : !loyalty.data.live ? (
          <AcCard title={t.home.hubRewards} icon="award" className="ls-ac-wallets-note">
            <Quiet>{points.notLive}</Quiet>
          </AcCard>
        ) : (
          // Both wallets stay visible together in ONE card (v2, D9); nothing about the two balances changes.
          <AcCard
            title={t.home.hubRewards}
            icon="award"
            href={`${base}/loyalty`}
            linkLabel={t.home.detail}
            className="ls-ac-wallets"
          >
            <div className="ls-ac-wallet-list">
              {loyalty.data.wallets.map((wallet) => (
                <WalletBlock key={wallet.wallet} wallet={wallet} />
              ))}
            </div>
          </AcCard>
        )}
      </div>
      <div className="ls-ac-grid" data-row="bottom">
        <AcCard
          title={t.home.recentInvoices}
          icon="receipt"
          href={`${base}/invoices`}
          linkLabel={t.home.viewAll}
        >
          {invoices.error ? (
            <Quiet>{customerErrorMessage(invoices.error, t)}</Quiet>
          ) : !invoices.data ? (
            loading
          ) : recent.length > 0 ? (
            <RecentInvoices items={recent} />
          ) : (
            <Quiet>{t.home.noInvoice}</Quiet>
          )}
        </AcCard>
        <AcCard
          title={t.home.recentNotices}
          icon="bell"
          href={`${base}/notifications`}
          linkLabel={t.home.viewAll}
        >
          {notices.error ? (
            <Quiet>{t.errors.unavailable}</Quiet>
          ) : !notices.data ? (
            loading
          ) : recentNotices.length > 0 ? (
            <RecentNotices items={recentNotices} />
          ) : (
            <Quiet>{t.home.noNotices}</Quiet>
          )}
        </AcCard>
      </div>
    </AccountScreen>
  );
}
