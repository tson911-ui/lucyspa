'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

/** A press that has not been answered after this long shows the thin bar; a faster answer shows nothing (no flash on a quick page). */
const SHOW_AFTER_MS = 250;
/** Nothing in the page waits for the answer for ever: the bar goes away by itself if no navigation arrives. */
const GIVE_UP_MS = 12000;

/** A press on a link inside the site that would change the page: same origin, same tab, no modifier key, a different address. */
function pressedPage(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement)) return false;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return false;
  const next = new URL(link.href, window.location.href);
  if (next.origin !== window.location.origin) return false;
  return next.pathname !== window.location.pathname || next.search !== window.location.search;
}

function NavPendingCore({ label }: { label: string }) {
  const pathname = usePathname();
  const search = useSearchParams()?.toString() ?? '';
  const [busy, setBusy] = useState(false);
  const timers = useRef<{ show?: number; giveUp?: number }>({});
  const settle = useCallback(() => {
    window.clearTimeout(timers.current.show);
    window.clearTimeout(timers.current.giveUp);
  }, []);

  // The page that arrived is the answer (the pathname or the query changed): the wait ends, and a bar still on its way (the page came within 250 ms, or its loading skeleton is already the answer) is never shown.
  useEffect(() => {
    settle();
    setBusy(false);
  }, [pathname, search, settle]);

  useEffect(() => {
    // Capture phase: the router's own handler prevents the default, so a bubbling listener could not tell a link press from a button's.
    const onPress = (event: MouseEvent) => {
      if (!pressedPage(event)) return;
      settle();
      timers.current.show = window.setTimeout(() => setBusy(true), SHOW_AFTER_MS);
      timers.current.giveUp = window.setTimeout(() => setBusy(false), GIVE_UP_MS);
    };
    // Back, Forward and the page being left both end the wait.
    const onLeave = () => {
      settle();
      setBusy(false);
    };
    document.addEventListener('click', onPress, true);
    window.addEventListener('popstate', onLeave);
    window.addEventListener('pagehide', onLeave);
    return () => {
      settle();
      document.removeEventListener('click', onPress, true);
      window.removeEventListener('popstate', onLeave);
      window.removeEventListener('pagehide', onLeave);
    };
  }, [settle]);

  // The wait is a state of the customer frame (CSS draws the bar on the header's lower edge); the live region says it to a screen reader and nothing else moves.
  useEffect(() => {
    const frame = document.querySelector('.ls-site');
    if (!frame) return;
    if (busy) frame.setAttribute('data-nav-pending', 'true');
    else frame.removeAttribute('data-nav-pending');
    return () => frame.removeAttribute('data-nav-pending');
  }, [busy]);

  return (
    <span role="status" className="ls-visually-hidden">
      {busy ? label : ''}
    </span>
  );
}

/**
 * The answer to a press on a link when the server is slow (Owner, 2026-10-26): after 250 ms a thin burgundy bar grows along the header's lower edge,
 * the page being left stays where it is and stays usable, nothing is dimmed, covered or blocked, and the bar goes with the new page.
 * `useSearchParams` needs a Suspense boundary when a page is prerendered.
 */
export function NavPending({ label }: { label: string }) {
  return (
    <Suspense fallback={null}>
      <NavPendingCore label={label} />
    </Suspense>
  );
}
