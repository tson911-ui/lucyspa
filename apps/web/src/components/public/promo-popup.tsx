'use client';

import type { PublicPopupResponse } from '@lucy-spa/contracts';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { getDictionary } from '../../i18n/dictionaries';
import type { Locale } from '../../i18n/locales';
import {
  hiddenToday,
  hideToday,
  isTypingTarget,
  loadPublicPopup,
  localDay,
  markSessionSeen,
  popupHiddenKey,
  popupMayOpen,
  popupSeenKey,
  POPUP_WAIT_MS,
  scrollShare,
  sessionSeen,
} from '../../lib/popup-core';

// The dialog is fetched only once a live popup was found (react-best-practices bundle-conditional).
const PromoPopupDialog = dynamic(
  () => import('./promo-popup-dialog').then((module) => module.PromoPopupDialog),
  { ssr: false },
);

const storageOf = (kind: 'sessionStorage' | 'localStorage'): Storage | null => {
  try {
    return window[kind];
  } catch {
    return null;
  }
};

/** How far down the page the visitor is, whichever element scrolls (the window, or the shell's scroller below 1024 px). */
function shareOf(target: EventTarget | null): number {
  const element =
    target instanceof Element
      ? target
      : target === document
        ? (document.scrollingElement ?? document.documentElement)
        : null;
  return element ? scrollShare(element) : 0;
}

/**
 * The promotional popup (design 16.5), mounted by the public home page only (Q-CM3): never on account,
 * workforce or checkout pages. It asks the API for the one live popup after the page has painted, but opens
 * it only at a quiet moment (MOTION_SPEC.md 6): 12 seconds on the page AND a quarter of the page scrolled,
 * the tab on screen, the visitor not typing and no other modal open. A visit that never reaches that moment
 * simply gets no popup. Once shown it counts as seen for the browser session (Q-CM4), and "do not show again
 * today" keeps it away for the visitor's local day. The request is anonymous (no cookie) and any failure
 * means "no popup": the page itself is never blocked or changed.
 */
export function PromoPopup({ locale }: { locale: Locale }) {
  const [popup, setPopup] = useState<PublicPopupResponse | null>(null);
  const hideKey = useRef<string | null>(null);
  const text = getDictionary(locale);

  useEffect(() => {
    let cancelled = false;
    let found: PublicPopupResponse | null = null;
    let waited = false;
    let share = 0;
    const session = storageOf('sessionStorage');
    const local = storageOf('localStorage');

    const attempt = () => {
      if (cancelled || !found) return;
      const open = popupMayOpen({
        waited,
        share,
        visible: document.visibilityState === 'visible',
        typing: isTypingTarget(document.activeElement),
        modalOpen: document.querySelector('[aria-modal="true"]') !== null,
      });
      if (!open) return;
      // "Shown" counts as seen: a reload in the same session does not show it again.
      markSessionSeen(session, popupSeenKey(found));
      hideKey.current = popupHiddenKey(found);
      stop();
      setPopup(found);
    };
    const onScroll = (event: Event) => {
      share = Math.max(share, shareOf(event.target));
      attempt();
    };
    // Typing ends when the field loses focus; `activeElement` is only settled a tick later.
    const onFocusOut = () => window.setTimeout(attempt, 0);
    const stop = () => {
      document.removeEventListener('scroll', onScroll, true);
      document.removeEventListener('visibilitychange', attempt);
      document.removeEventListener('focusout', onFocusOut);
      window.clearTimeout(waitTimer);
    };

    // Scroll does not bubble: capture it, so the window and the shell's scroller are both heard.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    document.addEventListener('visibilitychange', attempt);
    document.addEventListener('focusout', onFocusOut);
    const waitTimer = window.setTimeout(() => {
      waited = true;
      share = Math.max(share, shareOf(document));
      attempt();
    }, POPUP_WAIT_MS);
    // After first paint: the page's own content never waits for the popup.
    const fetchTimer = window.setTimeout(() => {
      void loadPublicPopup((url, init) => fetch(url, init), locale, sessionSeen(session)).then(
        (result) => {
          if (cancelled || !result) return;
          // "Do not show again today": chosen on this campaign version, on this local day.
          if (hiddenToday(local, popupHiddenKey(result), localDay(new Date()))) return;
          found = result;
          attempt();
        },
      );
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(fetchTimer);
      stop();
    };
  }, [locale]);

  if (!popup) return null;
  return (
    <PromoPopupDialog
      popup={popup}
      label={text.promoLabel}
      closeLabel={text.promoClose}
      dismissLabel={text.promoDismissToday}
      onDismissToday={() => {
        if (hideKey.current)
          hideToday(storageOf('localStorage'), hideKey.current, localDay(new Date()));
      }}
      onClose={() => setPopup(null)}
    />
  );
}
