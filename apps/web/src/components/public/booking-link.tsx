'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ComponentProps, type MouseEvent } from 'react';
import type { Locale } from '../../i18n/locales';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { bookingHref, bookingViaSignIn } from '../../lib/site-nav';
import { useSiteSession } from './site-session';

/** How long a press waits for the session answer before it goes to the booking page anyway (the page's own guard then decides). */
const ANSWER_WAIT_MS = 8000;

/**
 * The one way every "Đặt lịch" entry of the customer site (the header button, the services list's strip, a service page's button, the chat's booking link) leads to booking, so they
 * all end in the same place and never differ (Owner 2026-10-28, second round). The booking page is a member page: opening it first made the member area draw its "checking the
 * session" placeholder (a page that is not the destination) and send a visitor on to sign-in. So:
 *  - a session that was read and holds no member and no staff account leads straight to sign-in, carrying the booking page (and its query) as `next` (`bookingHref`);
 *  - a member, a staff session (the page answers it with its own notice and a sign-out button) and a session whose read failed lead to the booking page, whose guard decides;
 *  - a press before the first answer has arrived (the desktop button can be pressed in the first moments of a page) waits for it and then goes where it says: the page being left stays,
 *    a slow answer shows the thin `NavPending` bar after 250 ms, and a newer choice (another link, Back / Forward) cancels the wait; after 8 s it goes to the booking page anyway;
 *  - a press with Ctrl, Shift, Alt, Meta or another button than the main one is the browser's own (a new tab opens the link's address; the page's guard sends a guest on).
 * `onNavigate` runs when the link is really followed (at once, or when the wait ends).
 */
export function useBookingEntry(locale: Locale, search = '', onNavigate?: () => void) {
  const router = useRouter();
  const pathname = usePathname();
  const { signedIn, staff, failed, ready } = useSiteSession();
  const href = bookingHref(locale, bookingViaSignIn({ ready, signedIn, staff, failed }), search);
  const link = useRef<HTMLAnchorElement | null>(null);
  const waiting = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const navigate = useRef(onNavigate);
  navigate.current = onNavigate;

  const stop = () => {
    waiting.current = false;
    window.clearTimeout(timer.current);
  };

  useEffect(() => {
    if (!ready || !waiting.current) return;
    stop();
    navigate.current?.();
    router.push(href, { transitionTypes: NAV_TRANSITION });
  }, [ready, href, router]);

  // The visitor's newer choice wins: another link or a menu, Back / Forward, or the page changing for any other reason ends the wait.
  useEffect(stop, [pathname]);
  useEffect(() => {
    const cancel = (event: Event) => {
      if (!waiting.current) return;
      if (
        event.type === 'click' &&
        event.target instanceof Node &&
        link.current?.contains(event.target)
      )
        return;
      stop();
    };
    document.addEventListener('click', cancel, true);
    window.addEventListener('popstate', cancel);
    return () => {
      document.removeEventListener('click', cancel, true);
      window.removeEventListener('popstate', cancel);
      window.clearTimeout(timer.current);
    };
  }, []);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const own =
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (own) return;
    if (ready) {
      navigate.current?.();
      return;
    }
    event.preventDefault();
    waiting.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!waiting.current) return;
      stop();
      navigate.current?.();
      router.push(bookingHref(locale, false, search), { transitionTypes: NAV_TRANSITION });
    }, ANSWER_WAIT_MS);
  };

  return { href, link, onClick };
}

type LinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'onClick' | 'ref'>;

/** A router link to booking (see `useBookingEntry`). `search` is the booking page's query, e.g. `?service=CODE`. */
export function BookingLink({
  locale,
  search = '',
  onNavigate,
  transitionTypes = NAV_TRANSITION,
  ...rest
}: LinkProps & { locale: Locale; search?: string; onNavigate?: () => void }) {
  const { href, link, onClick } = useBookingEntry(locale, search, onNavigate);
  return (
    <Link ref={link} href={href} onClick={onClick} transitionTypes={transitionTypes} {...rest} />
  );
}
