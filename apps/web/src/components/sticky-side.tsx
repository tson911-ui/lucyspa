'use client';

import { useEffect, useRef } from 'react';

/** Never shorter than this while the layout is leaving the window (a card a few lines high would be no sidebar). */
const MIN_ROOM = 160;

/**
 * Keeps a sticky sidebar's top visible under the header to the very end of its layout (Owner, 2026-10-26). A sticky card stops at the bottom of its layout and then rides up with it, which pushed
 * its top under the header on every short page. This sets two custom properties on the sidebar's cell (the layout's grid item that wraps the card):
 * `--ls-side-natural` (the card's full content height, which keeps the cell, and so the page, the height it had: the card can shrink without shrinking its own layout) and
 * `--ls-side-avail` (the room between where the card is pinned and the bottom of the cell). The sheet gives the card `max-block-size: min(window room, --ls-side-avail)`, so the card gets
 * shorter as the footer comes up, scrolls inside itself, and its top never moves. It renders a hidden marker and watches the cell: one passive scroll listener and one observer per sidebar.
 */
export function StickySide() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const cell = marker.current?.parentElement;
    const card = cell?.querySelector<HTMLElement>(':scope > .ls-side-card');
    const scroller = card?.querySelector<HTMLElement>(':scope > .ls-side-scroll');
    if (!cell || !card || !scroller) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const cardStyle = getComputedStyle(card);
        if (cardStyle.position !== 'sticky') {
          cell.style.removeProperty('--ls-side-natural');
          card.style.removeProperty('--ls-side-avail');
          return;
        }
        const border =
          parseFloat(cardStyle.borderTopWidth) + parseFloat(cardStyle.borderBottomWidth);
        const padding = parseFloat(cardStyle.paddingTop) + parseFloat(cardStyle.paddingBottom);
        const natural = Math.ceil(scroller.scrollHeight + border + padding);
        if (cell.style.getPropertyValue('--ls-side-natural') !== `${natural}px`) {
          cell.style.setProperty('--ls-side-natural', `${natural}px`);
        }
        const pinned = parseFloat(cardStyle.top) || 0;
        const box = cell.getBoundingClientRect();
        const room = Math.floor(box.bottom - Math.max(box.top, pinned));
        const avail = Math.max(MIN_ROOM, room);
        if (card.style.getPropertyValue('--ls-side-avail') !== `${avail}px`) {
          card.style.setProperty('--ls-side-avail', `${avail}px`);
        }
        // A card that has just become shorter must not cut off the control the keyboard is on (the browser scrolled the page to show it, which is what shortened the card): the card's own scroll
        // moves the least that shows it again. Only the card's scroll: the page is never moved from here.
        const active = document.activeElement;
        if (active && active !== scroller && scroller.contains(active)) {
          const a = active.getBoundingClientRect();
          const s = scroller.getBoundingClientRect();
          if (a.bottom > s.bottom) scroller.scrollTop += a.bottom - s.bottom + 4;
          else if (a.top < s.top) scroller.scrollTop -= s.top - a.top + 4;
        }
      });
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(cell);
    observer?.observe(scroller);
    // Captured on the document: the page scrolls in the window from 1024 px and inside `.ls-site-scroll` below it (the phone shell), and a scroll event does not bubble.
    document.addEventListener('scroll', measure, { passive: true, capture: true });
    window.addEventListener('resize', measure, { passive: true });
    scroller.addEventListener('focusin', measure);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scroller.removeEventListener('focusin', measure);
      document.removeEventListener('scroll', measure, { capture: true });
      window.removeEventListener('resize', measure);
    };
  }, []);
  return <span ref={marker} hidden />;
}
