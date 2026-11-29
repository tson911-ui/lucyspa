'use client';

import { motionAllowed, onPageScroll, readMotionEnvironment, scrollPosition } from '@lucy-spa/ui';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore, ViewTransition, type ReactNode } from 'react';
import { consumeInPlaceNavigation } from '../../lib/in-place-navigation';

/** The page counts as scrolled from this many px (a smaller offset moves the picture of the old page by less than a text line). */
const SCROLLED_PX = 2;

/**
 * The page is scrolled: a route change from here swaps at once instead of cross-fading. A View Transition draws the old page as one picture at the place the NEW page will have, and the
 * new page starts at the top: from a scrolled page the old content jumped to the top in a single frame and only then faded, and the header, which had no announcement bar over it, dropped by the
 * bar's height at the same moment (measured on the bottom tab bar, Owner 2026-10-28: frames at 390 px, tap at 700 px of scroll). The swap is then one event (the new page at the top, as a link
 * to a new page always is); the dissolve stays for a page that is at the top, where the old picture is where it was. Read at the render the route change causes, which is before the scroll is reset.
 */
function usePageScrolled(): boolean {
  return useSyncExternalStore(
    (notify) => onPageScroll(() => notify()),
    () => scrollPosition() > SCROLLED_PX,
    () => false,
  );
}

/**
 * The page between the header and the footer changes with a short cross-fade (the browser's View Transitions API,
 * through React's `<ViewTransition>`): the old page stays on screen until the new one is ready, then fades into it, and
 * the header, tab bar and footer never move (site.css names them). Only a navigation link starts it (type `ls-nav`);
 * a filter or page change inside a page, a refresh and a reload do not. A browser without the API gets a plain
 * opacity fade from 60 % (never from nothing); reduced motion, data saver and low memory devices get none (the
 * stylesheet's duration tokens are 0 under reduced motion, so the API's cross-fade is instant too). A page that is scrolled
 * changes at once (`usePageScrolled`).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const scrolled = usePageScrolled();
  const element = useRef<HTMLDivElement | null>(null);
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    // The sign-in / register card swaps its forms in place and only writes the new address: no page fade.
    if (consumeInPlaceNavigation()) return;
    const page = element.current;
    if (!page || typeof document.startViewTransition === 'function') return;
    if (!motionAllowed(readMotionEnvironment())) return;
    const duration = Number.parseFloat(getComputedStyle(page).getPropertyValue('--ls-dur-base'));
    if (!(duration > 0)) return;
    page.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration, easing: 'ease-out' });
  }, [pathname]);

  return (
    <ViewTransition
      name="ls-page"
      update={scrolled ? 'none' : { 'ls-nav': 'ls-fade', default: 'none' }}
      default="none"
    >
      <div ref={element} className="ls-route-fade">
        {children}
      </div>
    </ViewTransition>
  );
}
