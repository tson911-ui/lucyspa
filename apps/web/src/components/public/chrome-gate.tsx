'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { locales } from '../../i18n/locales';

/** The sign-in, registration and forgot-password pages (every step of the recovery is the same address; success leads back to sign-in): the routes that have no site chrome. */
const AUTH_ROUTE = new RegExp(
  `^/(?:${locales.join('|')})/account/(?:login|register|forgot-password)/?$`,
);

/** True for an address that is one of the auth pages. */
export function isAuthRoute(pathname: string | null): boolean {
  return pathname !== null && AUTH_ROUTE.test(pathname);
}

/**
 * The site's chrome is not rendered on the auth pages: no announcement bar, no shared header (menu, language, account, hamburger), no seasonal strip and no footer (Owner, 2026-10-30 seventh pasted message for the footer;
 * 2026-10-31 eighth pasted message for the announcement and the header, at every width). It is not hidden by a stylesheet and keeps no room: the elements are not in the document on these addresses. The layout is shared by
 * every customer page and stays mounted while a visitor moves between pages, so the decision follows the address (the same on the server and in the browser); every other page keeps its chrome exactly as it was.
 */
export function ChromeGate({ children }: { children: ReactNode }) {
  return isAuthRoute(usePathname()) ? null : children;
}
