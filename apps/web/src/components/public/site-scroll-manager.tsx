'use client';

import { currentScroller, onPageScroll } from '@lucy-spa/ui';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';

/** The longest the recording stays frozen after a link was pressed: a link to the same page (a filter, an anchor) never changes the path, so the freeze must end by itself. */
const FREEZE_MS = 3000;

/** The address a position belongs to: the path and the query (a page's group or filter is part of what the visitor was looking at). */
const addressNow = () => `${window.location.pathname}${window.location.search}`;

/**
 * Scroll position of the customer pages below 1024 px, where the page scrolls inside the shell's scroller and not in the
 * document (site.css, packages/ui scroller.ts). The router only resets the document, so this does what a browser does for
 * a document: a new page (a link, a tab) starts at the top; going back or forward returns to where that page was left.
 * Above 1024 px there is no scroller and nothing here runs. Renders nothing.
 *
 * The position of a page is taken at the moment the visitor leaves it (a press on a link to another page or to the same page with another
 * query, or a back/forward step) and not recorded again until the new page has been handled. Recording only from the scroll events lost the
 * position about one visit in five: the next page is shorter, the scroller is clamped to 0 and that scroll event reached the recorder while it
 * still held the old path, overwriting the list's position with 0 (found by the Step 2 Back probe, 2026-10-21).
 *
 * A position is kept per address, path and query (tenth-order completion pass, 2026-10-26): a group chosen on the services list is the same path
 * with another query, and Back from it used to leave the page where the shorter group page had clamped it (500 became 63 on a phone).
 */
export function SiteScrollManager() {
  const pathname = usePathname();
  const current = useRef(pathname);
  const address = useRef<string | null>(null);
  const positions = useRef(new Map<string, number>());
  const traversal = useRef(false);
  const frozen = useRef(false);
  const unfreeze = useRef<number | undefined>(undefined);
  const settle = useRef<number[]>([]);

  // Remember where each page was left, and notice back/forward navigation. The shared page-scroll store hands over the
  // position once per frame with the scroller cached (no querySelector or computed style per scroll event; one store shared
  // with the contact button).
  useEffect(() => {
    address.current = addressNow();
    const record = () => {
      const scroller = currentScroller();
      if (scroller) positions.current.set(address.current ?? addressNow(), scroller.scrollTop);
      return scroller;
    };
    const leave = () => {
      if (!record()) return;
      frozen.current = true;
      window.clearTimeout(unfreeze.current);
      unfreeze.current = window.setTimeout(() => {
        frozen.current = false;
      }, FREEZE_MS);
    };
    const stopScroll = onPageScroll((position) => {
      if (!frozen.current && currentScroller())
        positions.current.set(address.current ?? addressNow(), position);
    });
    const clearSettle = () => {
      settle.current.forEach((timer) => window.clearTimeout(timer));
      settle.current = [];
    };
    const onPop = () => {
      const samePath = window.location.pathname === current.current;
      leave();
      const destination = addressNow();
      address.current = destination;
      traversal.current = true;
      // A step back or forward to the same path with another query (a group, a filter) changes no pathname, so the effect below does not run:
      // the position that address had is put back here, the way the effect does it for a page (a page whose content arrives a moment later may be too short at first).
      const target = positions.current.get(destination);
      const scroller = currentScroller();
      if (!samePath || target === undefined || !scroller) return;
      traversal.current = false;
      clearSettle();
      const attempt = () => {
        scroller.scrollTop = target;
      };
      attempt();
      settle.current = [120, 360, 900].map((delay) => window.setTimeout(attempt, delay));
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === '_blank' ||
        anchor.hasAttribute('download')
      )
        return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const destination = `${url.pathname}${url.search}`;
      if (destination === addressNow()) return;
      leave();
      address.current = destination;
    };
    // A list that changes its own query (a filter, a page) records where it was and goes on under its new address.
    const onUrlState = () => {
      record();
      address.current = addressNow();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('ls:urlstate', onUrlState);
    document.addEventListener('click', onClick, true);
    return () => {
      stopScroll();
      clearSettle();
      window.clearTimeout(unfreeze.current);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('ls:urlstate', onUrlState);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  // A layout effect: the new page is put at its place in the commit that shows it, before the first paint. As a plain effect it ran after that paint, and a page shorter than the old offset
  // (the scroller clamps 700 to the new page's own end) was drawn for one or two frames scrolled down by the announcement bar's height and then jumped to the top (header at 0.2 px,
  // then 63.2 px; measured on the bottom bar from a page scrolled 700 px, Owner 2026-10-28, second round).
  useLayoutEffect(() => {
    if (current.current === pathname) return undefined;
    current.current = pathname;
    const here = addressNow();
    address.current = here;
    const scroller = currentScroller();
    const back = traversal.current;
    traversal.current = false;
    if (!scroller) return undefined;
    const target = back ? (positions.current.get(here) ?? 0) : 0;
    // A page whose content arrives after the first paint (the member area) may be too short at first: try again briefly.
    const attempt = () => {
      scroller.scrollTop = target;
    };
    attempt();
    // The new page is in place: its own scrolling is recorded from here (after the attempts below have settled).
    const resume = window.setTimeout(
      () => {
        frozen.current = false;
      },
      target === 0 ? 0 : 1000,
    );
    if (target === 0) return () => window.clearTimeout(resume);
    const timers = [120, 360, 900].map((delay) => window.setTimeout(attempt, delay));
    return () => {
      window.clearTimeout(resume);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [pathname]);

  return null;
}
