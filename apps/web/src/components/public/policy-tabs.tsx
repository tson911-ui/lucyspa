'use client';

import type { PublicPageLink } from '@lucy-spa/contracts';
import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';
import type { Locale } from '../../i18n/locales';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { PrepaintScript } from '../navigation/prepaint-script';

/**
 * Brings the current tab into the row's own visible part by moving ONLY the row's `scrollLeft` (never the page's scroll, never the focus, no animation, so reduced motion is respected).
 * It does nothing when the tab is already fully visible (a visitor's own swipe is never undone, the row is not re-centred for a tab that can be seen) and when the row does not overflow
 * (a desktop column, a wrapped row at a large text size). The same arithmetic runs as an inline script in the server's HTML (below) and in the layout effect after a client navigation.
 */
function revealCurrent(row: HTMLElement): void {
  const current = row.querySelector<HTMLElement>("a[aria-current='page']");
  if (!current || row.scrollWidth <= row.clientWidth + 1) return;
  const rowBox = row.getBoundingClientRect();
  const box = current.getBoundingClientRect();
  if (box.left >= rowBox.left + 1 && box.right <= rowBox.right - 1) return;
  const offset = box.left - rowBox.left;
  row.scrollLeft = Math.max(0, row.scrollLeft + offset - (row.clientWidth - box.width) / 2);
}

/** The inline script of the server's markup: positions the row before the first paint, so a direct open or a reload never shows the row at its start while the page is still waking up (found on a throttled CPU: 150 to 260 ms, and for good without script). */
const PREPAINT = `(function(){var s=document.currentScript,u=s&&s.previousElementSibling;if(!u)return;var c=u.querySelector("a[aria-current='page']");if(!c||u.scrollWidth<=u.clientWidth+1)return;var r=u.getBoundingClientRect(),b=c.getBoundingClientRect();if(b.left>=r.left+1&&b.right<=r.right-1)return;u.scrollLeft=Math.max(0,u.scrollLeft+(b.left-r.left)-(u.clientWidth-b.width)/2)})()`;

/**
 * The policies as tabs (Owner, 2026-10-31): the published policy, terms and privacy pages, one link each, the page being read marked `aria-current="page"`. The address IS the choice: a tab is the page's own address
 * (`/vi/chinh-sach-bao-mat`), so a direct address, a reload, Back and Forward and the other language's switch all land on the same policy by construction, and every deep link that worked before still does.
 * They are links in a navigation, not ARIA tabs (a press goes to another address, nothing is swapped in place), so a screen reader hears a list of links with the current one named.
 * Below 1024 px the list is one row that scrolls inside itself and the tab being read is brought into view when the page opens (the page itself never scrolls sideways); from 1024 px it is a column beside the text.
 * A title that is not in the visitor's language (a page with no English text yet) carries its own `lang`, so it is read and hyphenated in the language it is written in.
 */
export function PolicyTabs({
  label,
  locale,
  links,
  currentSlug,
}: {
  label: string;
  locale: Locale;
  links: readonly PublicPageLink[];
  currentSlug: string;
}) {
  const track = useRef<HTMLUListElement | null>(null);
  // After a client navigation (and as a safety after hydration): the row's own scroll only, before the paint, so there is no step. The server's markup already did it for a direct open.
  useLayoutEffect(() => {
    if (track.current) revealCurrent(track.current);
  }, [currentSlug]);
  return (
    <nav className="ls-pol-tabs" aria-label={label}>
      <ul ref={track} className="ls-pol-list">
        {links.map((link) => {
          const current = link.slug === currentSlug;
          return (
            <li key={link.slug}>
              <Link
                href={`/${locale}/${link.slug}`}
                prefetch
                transitionTypes={NAV_TRANSITION}
                className="ls-pol-tab"
                aria-current={current ? 'page' : undefined}
                lang={link.language === locale ? undefined : link.language}
              >
                {link.title}
              </Link>
            </li>
          );
        })}
      </ul>
      <PrepaintScript code={PREPAINT} />
    </nav>
  );
}
