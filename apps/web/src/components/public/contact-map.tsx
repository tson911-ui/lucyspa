'use client';

import { useEffect, useRef, useState } from 'react';

/** How long a map frame that is in view may take before the page says it did not load (a slow map is not a broken one: the line goes away if the frame answers later). */
export const MAP_SLOW_AFTER_MS = 12000;

/**
 * The embedded map of the contact page (Owner, 2026-11-01): Google's own frame, left as it is. A browser never tells a page that a cross-origin frame was refused or timed out, so the only
 * honest signal is the frame's `load`: while the frame is in view and has not answered within `MAP_SLOW_AFTER_MS` a short status line sits over the frame's foot (no layout shift, no button, no link);
 * a late `load` removes it. Nothing here adds a way to reach the shop: the address and the phone are the facts beside the map.
 */
export function ContactMap({
  title,
  src,
  failedText,
}: {
  title: string;
  src: string;
  failedText: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'waiting' | 'ready' | 'slow'>('waiting');
  useEffect(() => {
    const box = frame.current;
    if (!box || state === 'ready') return;
    // The frame is in the server's markup, so it may have loaded before this component hydrated and its `load` was missed: the browser keeps a resource entry for a finished frame.
    const answered = performance
      .getEntriesByName(src)
      .some((entry) => (entry as PerformanceResourceTiming).initiatorType === 'iframe');
    if (answered) {
      setState('ready');
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      timer ??= setTimeout(
        () => setState((current) => (current === 'ready' ? current : 'slow')),
        MAP_SLOW_AFTER_MS,
      );
    };
    // A device that knows it is offline says so at once (a frame that failed any other way is indistinguishable from a good one to the page: its `load` fires for the browser's own error page too).
    const offline = () => setState((current) => (current === 'ready' ? current : 'slow'));
    if (!navigator.onLine) offline();
    window.addEventListener('offline', offline);
    if (typeof IntersectionObserver === 'undefined') {
      start();
      return () => {
        window.removeEventListener('offline', offline);
        clearTimeout(timer);
      };
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        start();
        observer.disconnect();
      }
    });
    observer.observe(box);
    return () => {
      window.removeEventListener('offline', offline);
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [state === 'ready']);
  return (
    <div ref={frame} className="ls-contact-map" data-state={state}>
      <iframe
        title={title}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        onLoad={() => setState('ready')}
      />
      <p className="ls-contact-map-status" role="status">
        {state === 'slow' ? failedText : ''}
      </p>
    </div>
  );
}
