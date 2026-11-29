'use client';

import { Icon } from '@lucy-spa/ui';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { AnnouncementItem } from '../../lib/announcement-core';
import { NAV_TRANSITION } from '../../lib/nav-transition';

/** Whether the visitor, the device or the effects switch asks for no movement: then the bar shows its first message and never changes it by itself. */
function motionOff(): boolean {
  if (typeof window === 'undefined') return true;
  const root = document.documentElement;
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    root.getAttribute('data-ls-motion') === 'reduced' ||
    root.getAttribute('data-ls-fx') === 'off'
  );
}

/**
 * The announcement bar (Owner 2026-10-21): a slim burgundy strip with white text ABOVE the header, in the normal flow of the page (not sticky: it leaves the screen with the
 * first scroll and returns only at the top). Its messages are the ones the Owner writes in the Website admin ("Dải thông báo"), in the saved order, one at a time, each with its own optional link. All messages sit in ONE grid cell, so the
 * bar is as high as the tallest of them and a change never moves the page; the active one fades in over the previous (the kit's crossfade token, 0 ms under reduced motion).
 * The change is automatic after the number of seconds the Owner chose and STOPS while the pointer is on the bar, while focus is in it, while the tab is hidden, after "Tạm dừng" and for good under reduced
 * motion, data saver or the effects switch (then the first message stays). "Tin tiếp theo" steps by hand and says the new message once through a polite status; the
 * automatic change is not announced (it would interrupt). Inactive messages are inert, so no link in them can take focus. One message: no controls.
 */
export function SiteAnnouncement({
  items,
  intervalSeconds,
  label,
  pauseLabel,
  playLabel,
  nextLabel,
  previousLabel,
}: {
  items: readonly AnnouncementItem[];
  intervalSeconds: number;
  label: string;
  pauseLabel: string;
  playLabel: string;
  nextLabel: string;
  previousLabel: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inside, setInside] = useState(false);
  // The pause button is part of the server's markup (motion is assumed allowed): it used to appear only after hydration, which narrowed the message by a button and re-wrapped it, so the page
  // jumped a line on a slow phone (Step 7, A5). A visitor who asks for no motion loses the button once the preference is read; nothing runs before that (`read`).
  const [still, setStill] = useState(false);
  const [read, setRead] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [said, setSaid] = useState('');
  const count = items.length;
  const timer = useRef<number | undefined>(undefined);

  // The motion preference is read after the first paint (the server and the first client render agree), and follows a change of it.
  useEffect(() => {
    const update = () => {
      setStill(motionOff());
      setRead(true);
    };
    update();
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    query.addEventListener('change', update);
    const watcher = new MutationObserver(update);
    watcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ls-motion', 'data-ls-fx'],
    });
    return () => {
      query.removeEventListener('change', update);
      watcher.disconnect();
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === 'hidden');
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const running = count > 1 && read && !paused && !inside && !still && !hidden;
  useEffect(() => {
    if (!running) return undefined;
    timer.current = window.setInterval(
      () => setIndex((current) => (current + 1) % count),
      intervalSeconds * 1000,
    );
    return () => window.clearInterval(timer.current);
  }, [running, count, intervalSeconds]);

  // One step by hand, either way round the messages; the new message is said once through the polite status.
  const step = (delta: number) => {
    const next = ((((index % count) + delta) % count) + count) % count;
    setIndex(next);
    setSaid(items[next]?.text ?? '');
  };

  if (count === 0) return null;
  const many = count > 1;
  return (
    <section
      className="ls-announce"
      aria-label={label}
      onMouseEnter={() => setInside(true)}
      onMouseLeave={() => setInside(false)}
      onFocus={() => setInside(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInside(false);
      }}
    >
      <div className="ls-container ls-announce-row">
        <div className="ls-announce-stack">
          {items.map((item, position) => {
            const active = position === index % count;
            return (
              <p
                key={item.key}
                className="ls-announce-item"
                data-active={active ? 'true' : undefined}
                aria-hidden={active ? undefined : true}
                inert={active ? undefined : true}
              >
                <AnnouncementText item={item} />
              </p>
            );
          })}
          {/* Room for the wrap in either font: each message again, invisible, in the always-present fallback face set a little wider than Inter ever is, in the same cell. The bar is
              as high as the tallest of these, so the height is the same before and after Inter arrives (a slow phone used to jump by a line when the font swapped in). */}
          {items.map((item) => (
            <p key={`room-${item.key}`} className="ls-announce-room" aria-hidden="true" inert>
              {item.text}
              {item.href !== null && item.linkLabel !== null ? (
                <>
                  {' '}
                  <span className="ls-announce-room-link">{item.linkLabel}</span>
                </>
              ) : null}
            </p>
          ))}
        </div>
        {many ? (
          <div className="ls-announce-ctls">
            <button
              type="button"
              className="ls-announce-ctl"
              aria-label={previousLabel}
              onClick={() => step(-1)}
            >
              <Icon name="chevron-left" size={16} aria-hidden="true" />
            </button>
            {still ? null : (
              <button
                type="button"
                className="ls-announce-ctl"
                aria-label={paused ? playLabel : pauseLabel}
                aria-pressed={paused}
                onClick={() => setPaused((value) => !value)}
              >
                <Icon name={paused ? 'play' : 'pause'} size={16} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="ls-announce-ctl"
              aria-label={nextLabel}
              onClick={() => step(1)}
            >
              <Icon name="chevron-right" size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
      <span className="ls-visually-hidden" role="status" aria-live="polite">
        {said}
      </span>
    </section>
  );
}

/** The message and, only when it has a label and a safe address, its own link (an https address leaves the site, so it carries rel=noopener). */
function AnnouncementText({ item }: { item: AnnouncementItem }) {
  if (item.href === null || item.linkLabel === null) return <>{item.text}</>;
  const internal = item.href.startsWith('/');
  return (
    <>
      <span className="ls-announce-text">{item.text}</span>{' '}
      {internal ? (
        <Link className="ls-announce-link" href={item.href} transitionTypes={NAV_TRANSITION}>
          {item.linkLabel}
        </Link>
      ) : (
        <a className="ls-announce-link" href={item.href} rel="noopener noreferrer">
          {item.linkLabel}
        </a>
      )}
    </>
  );
}
