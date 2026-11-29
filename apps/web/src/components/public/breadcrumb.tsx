'use client';

import { Icon } from '@lucy-spa/ui';
import Link from 'next/link';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { useListHref } from '../navigation/page-back';

export interface Crumb {
  label: string;
  /** Absent on the last crumb: the page the visitor is on. */
  href?: string;
  /** The language of the words when it is not the page's own (a Vietnamese title on an English page), for `lang`. */
  lang?: string | undefined;
  /** The link opens the list as the visitor left it (the default for a link with no query); false keeps the address as given (a filtered list). */
  remember?: boolean;
}

/** A crumb that leads to a list opens the list as the visitor left it (filters, search, sort and page), like the "Back" button does (HIG C70). */
function ListCrumb({ crumb }: { crumb: Crumb & { href: string } }) {
  const href = useListHref(crumb.href);
  return (
    <Link href={href} transitionTypes={NAV_TRANSITION}>
      {crumb.label}
    </Link>
  );
}

/**
 * The path above a detail page (03 and 05 PNG pairs): Trang chủ > the list > the page. A plain ordered list of links in a named `nav`; the
 * last entry is the page itself and is not a link. The links to a list remember what the visitor chose there. It replaces the icon-only back
 * chevron on these pages (one way back, not two).
 */
export function Breadcrumb({ label, crumbs }: { label: string; crumbs: readonly Crumb[] }) {
  return (
    <nav className="ls-trail" aria-label={label}>
      <ol>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={`${index}-${crumb.label}`} aria-current={last ? 'page' : undefined}>
              {last || crumb.href === undefined ? (
                <span lang={crumb.lang}>{crumb.label}</span>
              ) : crumb.remember === false || crumb.href.includes('?') ? (
                <Link href={crumb.href} transitionTypes={NAV_TRANSITION}>
                  {crumb.label}
                </Link>
              ) : (
                <ListCrumb crumb={{ ...crumb, href: crumb.href }} />
              )}
              {last ? null : <Icon name="chevron-right" size={12} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
