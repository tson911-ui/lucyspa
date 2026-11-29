'use client';

import {
  Band,
  Icon,
  Notice,
  SiteSubNav,
  initials,
  type IconName,
  type SiteLinkComponent,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useContext, type ChangeEvent, type CSSProperties, type ReactNode } from 'react';
import { getSiteText } from '../../i18n/site';
import { hasParent } from '../../lib/navigation/back';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { PageBack } from '../navigation/page-back';
import { StickySide } from '../sticky-side';
import { Breadcrumb } from '../public/breadcrumb';
import { CustomerAccountContext, useCustomer } from './session';

const MemberLink: SiteLinkComponent = ({ children, ...rest }) => (
  <Link transitionTypes={NAV_TRANSITION} {...rest}>
    {children}
  </Link>
);

/** The member areas in the order of the quick-links list (the profile is last, as in every account menu). */
export function accountSections(
  t: ReturnType<typeof useCustomer>['t'],
  base: string,
): { key: string; label: string; tabLabel?: string; href: string }[] {
  return [
    { key: 'home', label: t.home.overview, href: base },
    {
      key: 'bookings',
      label: t.home.hubBookings,
      tabLabel: t.home.tabBookings,
      href: `${base}/bookings`,
    },
    { key: 'invoices', label: t.home.hubInvoices, href: `${base}/invoices` },
    { key: 'loyalty', label: t.home.hubRewards, href: `${base}/loyalty` },
    { key: 'orders', label: t.home.hubOrders, href: `${base}/orders` },
    { key: 'notifications', label: t.home.hubNotifications, href: `${base}/notifications` },
    { key: 'profile', label: t.home.hubProfile, href: `${base}/profile` },
  ];
}

export const SECTION_ICONS: Record<string, IconName> = {
  home: 'home',
  book: 'calendar-check',
  bookings: 'calendar',
  invoices: 'receipt',
  loyalty: 'award',
  orders: 'shopping-bag',
  notifications: 'bell',
  profile: 'user',
};

/** Which place of the member area a path belongs to (a record belongs to its list; the deletion page to the profile). */
export function sectionOf(pathname: string, base: string): string {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (clean === base || !clean.startsWith(`${base}/`)) return 'home';
  const first = clean.slice(base.length + 1).split('/')[0] ?? '';
  return first in SECTION_ICONS && first !== 'home' ? first : 'home';
}

/**
 * The member area's sidebar from 1024 px (the account PNGs; Owner 2026-10-21): the SAME places and links as the account tabs and the
 * phone list (`accountSections`: no place is invented or hidden, authorization stays on the server). "Đặt lịch" is not an entry of it any more (Owner, 2026-11-02): booking is
 * a stand-alone page outside the account (`/{locale}/booking`), reached from the header's hamburger panel and the buttons of the pages; "Lịch hẹn của tôi" stays here. Below 1024 px it is not drawn: the page's Back link takes over, as in the phone PNGs.
 * v2 (Owner, 2026-10-22): the card opens with the member (an avatar and the name) and closes, under a hairline, with "Đăng xuất", which is the
 * account menu's own sign-out (`useCustomerAccount().signOut`: the same call, the same redirect). The member has no picture in the public
 * read, so the avatar is the initials of the name on a soft burgundy disc: a chosen stand-in, hidden from assistive technology (the name is
 * the next line). The nav's name stays "Menu" through `aria-label`; the visible title is gone because the member's name opens the card.
 */
export function AccountSidebar({ current }: { current: string }) {
  const { t, base } = useCustomer();
  // The member area's guard (`RequireCustomer`) always provides the member; a screen drawn without it (a test, a loading shell) simply has no identity block.
  const member = useContext(CustomerAccountContext);
  const items = accountSections(t, base);
  return (
    <nav aria-label={t.nav.menu} className="ls-acct-side">
      <div className="ls-side-card">
        <div className="ls-side-scroll">
          {member ? (
            <div className="ls-acct-side-id">
              <span className="ls-acct-avatar" aria-hidden="true">
                {initials(member.account.displayName)}
              </span>
              <span className="ls-acct-side-name">{member.account.displayName}</span>
            </div>
          ) : null}
          <ul>
            {items.map((item) => (
              <li key={item.key}>
                <MemberLink
                  href={item.href}
                  aria-current={item.key === current ? 'page' : undefined}
                >
                  <Icon name={SECTION_ICONS[item.key] ?? 'user'} size={20} aria-hidden="true" />
                  <span>{item.label}</span>
                </MemberLink>
              </li>
            ))}
          </ul>
          {member ? (
            <div className="ls-acct-side-foot">
              <button
                type="button"
                className="ls-acct-signout"
                onClick={() => void member.signOut()}
              >
                <Icon name="log-out" size={20} aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <StickySide />
    </nav>
  );
}

/** The account's sub-navigation as tabs (768 to 1023 px; a desktop has the sidebar, a phone the section picker or the quick-links list). */
function AccountTabs({ pathname }: { pathname: string }) {
  const { t, base } = useCustomer();
  const items = accountSections(t, base).map(({ tabLabel, ...section }) => ({
    ...section,
    label: tabLabel ?? section.label,
    current: section.key === 'home' ? pathname === base : pathname.startsWith(section.href),
  }));
  return (
    <SiteSubNav
      label={t.nav.menu}
      items={items}
      LinkComponent={MemberLink}
      className="ls-acct-tabs"
    />
  );
}

/**
 * A phone's way between the member places (the phone PNGs: a bordered box naming the place you are in, with a chevron). A native select, so the
 * system picker, the keyboard and a screen reader all work; choosing a place goes to it. The place you are in is also written in the box as plain
 * text that wraps (a select cannot wrap its own text, so at a large text size it would be cut); the select lies over the box, unseen. The account home draws the same places as its own list.
 */
function AccountPicker({ current }: { current: string }) {
  const { t, base } = useCustomer();
  const router = useRouter();
  const sections = accountSections(t, base);
  const here = sections.find((section) => section.key === current) ?? sections[0]!;
  return (
    <div className="ls-ac-picker">
      <Icon name={SECTION_ICONS[here.key] ?? 'user'} size={20} aria-hidden="true" />
      <span className="ls-ac-picker-value" aria-hidden="true">
        {here.label}
      </span>
      <select
        aria-label={t.nav.menu}
        value={here.href}
        onChange={(event: ChangeEvent<HTMLSelectElement>) => router.push(event.target.value)}
      >
        {sections.map((section) => (
          <option key={section.key} value={section.href}>
            {section.label}
          </option>
        ))}
      </select>
      <Icon name="chevron-down" size={20} aria-hidden="true" />
    </div>
  );
}

/**
 * One screen of the member area (the account PNGs 11 to 22, DESIGN.md 18.5.6): the sidebar from 1024 px, then the title block (a Back link with the
 * parent's name on a record, otherwise the breadcrumb from 768 px; the page's one h1, a sentence, the page's one action at the trailing edge; the
 * tabs between 768 and 1023 px; the section picker on a phone) and the content below it. `narrow` holds the content to one 720 px column
 * (a record that is not found, a form).
 */
export function AccountScreen({
  title,
  description,
  actions,
  backLabel,
  parentLabel,
  narrow = false,
  hold,
  children,
}: {
  title: string;
  description?: string | undefined;
  /**
   * The room a record page's sentence and action take once the record is read, held while it is being read so the page under them does not move when it arrives (the layout shift
   * of the three record pages, 2026-10-26). Lines of the sentence on a phone and from 640 px (`leadWide`), the kind of the action; nothing is drawn, only the room.
   */
  hold?: { lead?: number; leadWide?: number; action?: 'badge' | 'button' } | undefined;
  /** The page's one primary action (it sits at the trailing edge of the title row). */
  actions?: ReactNode;
  /** The accessible name of the Back chevron on a record page, naming where it goes ("Quay lại lịch hẹn"). */
  backLabel?: string | undefined;
  /** The parent's short name shown beside the Back arrow ("Lịch hẹn"). */
  parentLabel?: string | undefined;
  narrow?: boolean;
  children: ReactNode;
}) {
  const { t, locale, base, sessionLost } = useCustomer();
  const pathname = usePathname() ?? '';
  // Outside the router (a component test) there is no path: the frame draws the tabs, as on a top-level page.
  const record = pathname !== '' && hasParent(pathname, base, true);
  const current = sectionOf(pathname, base);
  const site = getSiteText(locale);
  return (
    <Band tone="page" className="ls-ac-wrap">
      <div className="ls-bk-shell">
        <AccountSidebar current={current} />
        <div className="ls-bk-col">
          <header className="ls-bk-head ls-ac-head">
            <div className="ls-ac-back">
              <PageBack
                root={base}
                publicHome={`/${locale}`}
                menuRoot
                label={backLabel ?? t.common.back}
                text={parentLabel}
              />
            </div>
            {record || current === 'home' ? null : (
              <div className="ls-bk-crumbs">
                <Breadcrumb
                  label={t.book.breadcrumb}
                  crumbs={[
                    { label: site.nav.home, href: `/${locale}` },
                    { label: t.nav.home, href: base },
                    { label: title },
                  ]}
                />
              </div>
            )}
            <div className="ls-bk-titlerow ls-ac-titlerow">
              <div className="ls-bk-titles">
                <h1 className="ls-bk-title">{title}</h1>
                {description ? (
                  <p className="ls-bk-lead">{description}</p>
                ) : hold?.lead ? (
                  <p
                    className="ls-bk-lead ls-ac-held"
                    aria-hidden="true"
                    style={
                      {
                        '--ls-held-lines': hold.lead,
                        '--ls-held-lines-wide': hold.leadWide ?? hold.lead,
                      } as CSSProperties
                    }
                  />
                ) : null}
              </div>
              {actions ? (
                <div className="ls-ac-actions">{actions}</div>
              ) : hold?.action ? (
                <div
                  className="ls-ac-actions ls-ac-held"
                  aria-hidden="true"
                  data-held={hold.action}
                />
              ) : null}
            </div>
            {record ? null : <AccountTabs pathname={pathname} />}
            {record || current === 'home' ? null : <AccountPicker current={current} />}
          </header>
          <div className="ls-bk-body ls-acct-body">
            <div className="ls-acct-content" data-narrow={narrow ? 'true' : undefined}>
              {sessionLost ? <Notice tone="warning">{t.errors.sessionLost}</Notice> : null}
              {children}
            </div>
          </div>
        </div>
      </div>
    </Band>
  );
}
