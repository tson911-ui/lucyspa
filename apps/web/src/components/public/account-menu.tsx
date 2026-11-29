'use client';

import {
  Icon,
  Menu,
  Tooltip,
  buttonClass,
  type MenuItem,
  type MenuLinkComponent,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getSiteText, type SiteText } from '../../i18n/site';
import type { Locale } from '../../i18n/locales';
import { customerLogout } from '../../lib/customer/auth';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { announceSessionChange } from '../../lib/site-session';
import { fill } from '../../lib/fill';
import { useUnreadCount } from '../notifications/unread';
import { useSiteSession } from './site-session';

/** Each page entry of the menu is a real link through the router (new tab, middle click; no full reload, wig account-menu.tsx:41). */
const AccountMenuLink: MenuLinkComponent = ({ children, ...rest }) => (
  <Link transitionTypes={NAV_TRANSITION} {...rest}>
    {children}
  </Link>
);

/**
 * What the signed-in menu offers (Owner, 2026-10-26, replacing the 2026-10-21 menu of the account page, bookings, invoices, online orders, rewards, notifications and sign-out): exactly three
 * entries in this order, the account page, the notifications (the bell is no longer a tool of the bar: its entry carries the unread count at every width) and sign-out. Bookings, invoices,
 * online orders and rewards are still reached from the account area's own sidebar, tabs and list of places (`accountSections`): no page, function or route is lost. Signed out there is no menu
 * (C47): see PublicAccountMenu.
 */
export function accountMenuItems({
  base,
  text,
  signOut,
  notifications,
  pathname,
}: {
  base: string;
  text: SiteText['member'];
  signOut: () => void;
  /** The notifications page (the label carries the unread count). */
  notifications?: { label: string } | undefined;
  /** The page shown: the entry of its place carries `aria-current="page"` (the account page only on its own address; a record belongs to its list). */
  pathname?: string | undefined;
}): MenuItem[] {
  const clean =
    pathname && pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const at = (href: string, exact = false) =>
    clean !== undefined && (clean === href || (!exact && clean.startsWith(`${href}/`)));
  return [
    { id: 'account', label: text.account, icon: 'user', href: base, current: at(base, true) },
    ...(notifications
      ? [
          {
            id: 'notifications',
            label: notifications.label,
            icon: 'bell' as const,
            href: `${base}/notifications`,
            current: at(`${base}/notifications`),
          },
        ]
      : []),
    { id: 'signout', label: text.signOut, icon: 'log-out', onSelect: signOut },
  ];
}

/**
 * The header's account control (Part 2 contract 3.3). Signed out (and for a staff session, which has no member
 * area, and while the session is not known yet) it is one link to the sign-in page, whose switch also offers
 * registration (C47: two choices are a control, not a menu); signed in it is a menu with the account page, the
 * rewards and sign-out. Both use the same person icon, so nothing moves when the session resolves. The notification
 * bell is its own control next to the language button. It only reads who is signed in: every page and API call still
 * authorizes on the server.
 */
export function PublicAccountMenu({ locale }: { locale: Locale }) {
  const site = getSiteText(locale);
  const router = useRouter();
  const { signedIn, api, markSignedOut } = useSiteSession();
  const base = `/${locale}/account`;
  if (!signedIn) {
    return (
      <span className="ls-site-account">
        <Tooltip content={site.header.signInOrRegister} describes={false}>
          <Link
            href={`${base}/login`}
            transitionTypes={NAV_TRANSITION}
            className={buttonClass('ghost', 'md', 'ls-btn-icon')}
            aria-label={site.header.signInOrRegister}
          >
            <Icon name="user" />
          </Link>
        </Tooltip>
      </span>
    );
  }
  return (
    <SignedInAccountMenu
      locale={locale}
      onSignOut={() => {
        void customerLogout(api)
          .catch(() => undefined)
          .finally(() => {
            markSignedOut();
            announceSessionChange();
            router.replace(`${base}/login?signedOut=1`);
          });
      }}
    />
  );
}

/**
 * The signed-in menu. It carries the notifications (the bell is no tool of the bar): the entry's name and the
 * account button's name say how many are unread, and a badge on the account button shows the number (aria-hidden: the name has it). The count
 * is read while the menu is on the page (every width).
 */
function SignedInAccountMenu({ locale, onSignOut }: { locale: Locale; onSignOut: () => void }) {
  const site = getSiteText(locale);
  const pathname = usePathname();
  const { api } = useSiteSession();
  const { count } = useUnreadCount(api);
  const unread = count ?? 0;
  const bell = site.header.bell;
  const notificationsLabel =
    unread > 0 ? `${bell.label}, ${fill(bell.unread, { count: unread })}` : bell.label;
  const accountLabel =
    unread > 0
      ? `${site.header.account}, ${fill(bell.unread, { count: unread })}`
      : site.header.account;
  const items = accountMenuItems({
    base: `/${locale}/account`,
    text: site.member,
    notifications: { label: notificationsLabel },
    signOut: onSignOut,
    pathname,
  });
  return (
    <span className="ls-site-account">
      <Menu label={accountLabel} items={items} icon="user" LinkComponent={AccountMenuLink} />
      {unread > 0 ? (
        <span
          className="ls-bell-count ls-site-account-count"
          data-testid="account-notification-badge"
          aria-hidden="true"
        >
          {unread > 99 ? '99+' : unread}
        </span>
      ) : null}
    </span>
  );
}
