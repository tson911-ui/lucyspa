'use client';

import { useEffect } from 'react';

/**
 * Marks, in the table of contents beside a policy, the section the visitor is reading (the link gets `aria-current="location"`; the stylesheet
 * draws it). It draws nothing itself and moves nothing: it only sets one attribute on links the server already rendered, so the markup the
 * server sent is never changed and nothing depends on it (the links work, and every section is reachable, without it); the one thing it also does is let a mouse click or a tap glide
 * to the section (a key press keeps the browser's instant jump, see below). The section counted
 * as current is the last one whose top has passed a line a little under the sticky header; at the very top nothing is marked.
 */
export function InfoTocSpy() {
  useEffect(() => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('.ls-info-toc a[href^="#"]')];
    if (links.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const byId = new Map(
      links.flatMap((link) => {
        const section = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        return section ? [[section.id, link] as const] : [];
      }),
    );
    const sections = [...byId.keys()].map((id) => document.getElementById(id)!);
    if (sections.length === 0) return;
    const mark = (id: string | null) => {
      for (const [sectionId, link] of byId) {
        if (sectionId === id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };
    // The line is where a section rests after a click on its link (the room kept for the sticky header plus the section's own scroll margin): a section is current from the
    // moment its top reaches that line until the next one does. At the very end of the page the last section is current (short last sections never reach the line).
    const line = () =>
      (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) +
      (parseFloat(getComputedStyle(sections[0]!).scrollMarginTop) || 0) +
      2;
    // The section a click or a key press on its link went to stays marked while it is on screen (and while the page glides to it): a short last section cannot be scrolled up to the line, so the
    // end-of-page rule below used to mark the LAST section instead of the one the visitor chose (link 3 clicked, link 4 lit). A wheel, a touch drag or a key that scrolls lets go of it, and so does
    // any scroll that ends with the section off screen. While the jump or glide to it is under way (until `scrollend`, or 1.5 s where a browser has no such event) the section may still be below the fold.
    let pinned: string | null = null;
    let settling = false;
    let settleTimer = 0;
    const update = () => {
      if (pinned) {
        const rect = document.getElementById(pinned)?.getBoundingClientRect();
        if (rect && ((rect.bottom > line() && rect.top < window.innerHeight) || settling)) {
          mark(pinned);
          return;
        }
        pinned = null;
      }
      let current: string | null = null;
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= line()) current = section.id;
      }
      const atEnd =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 &&
        window.scrollY > 0;
      mark(atEnd ? sections[sections.length - 1]!.id : current);
    };
    const observer = new IntersectionObserver(update, {
      rootMargin: `-${Math.round(line())}px 0px 0px 0px`,
      threshold: [0, 1],
    });
    for (const section of sections) observer.observe(section);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // A mouse click or a tap glides to the section; a key press (Enter on the link: a click with no pointer, `detail` 0) keeps the browser's own jump. CSS smooth scrolling on the root
    // used to do this, but it also made the scroll a keyboard focus causes smooth, and a quick Enter after Tab then landed 500 px past the section (two smooth scrolls fighting).
    const glide = (event: MouseEvent) => {
      if (
        event.detail === 0 ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || !byId.has(decodeURIComponent(link.hash.slice(1)))) return;
      const root = document.documentElement;
      if (
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        root.getAttribute('data-ls-motion') === 'reduced' ||
        root.getAttribute('data-ls-fx') === 'off'
      )
        return;
      event.preventDefault();
      document
        .getElementById(decodeURIComponent(link.hash.slice(1)))
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.pushState(null, '', link.hash);
    };
    const arrived = () => {
      settling = false;
      window.clearTimeout(settleTimer);
      update();
    };
    const pin = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      const id = link ? decodeURIComponent(link.hash.slice(1)) : '';
      if (!byId.has(id)) return;
      pinned = id;
      settling = true;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(arrived, 1500);
      mark(id);
    };
    const letGo = (event: Event) => {
      if (event.type === 'keydown') {
        const key = (event as KeyboardEvent).key;
        if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(key))
          return;
      }
      pinned = null;
    };
    const nav = links[0]?.closest('.ls-info-toc');
    nav?.addEventListener('click', pin as EventListener, true);
    nav?.addEventListener('click', glide as EventListener);
    window.addEventListener('wheel', letGo, { passive: true });
    window.addEventListener('touchmove', letGo, { passive: true });
    window.addEventListener('keydown', letGo);
    window.addEventListener('scrollend', arrived);
    return () => {
      window.clearTimeout(settleTimer);
      window.removeEventListener('scrollend', arrived);
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      nav?.removeEventListener('click', pin as EventListener, true);
      nav?.removeEventListener('click', glide as EventListener);
      window.removeEventListener('wheel', letGo);
      window.removeEventListener('touchmove', letGo);
      window.removeEventListener('keydown', letGo);
    };
  }, []);
  return null;
}
