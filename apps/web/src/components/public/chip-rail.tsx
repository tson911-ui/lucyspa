'use client';

import { IconButton } from '@lucy-spa/ui';
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useScrollEdges } from './scroll-edges';

/** Where the current chip sits inside the track (the track's own scroll space), and which chip it is. */
interface Mark {
  key: string;
  /** The chosen chip's words: the shape is drawn above the chips (a chip's own fill would hide it), so it carries them. */
  label: string;
  /** The number beside the words (a chip may carry one), or ''. */
  count: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** True when the chosen chip changed since the last measure: only then does the mark glide. A resize or a late font moves it at once. */
  glide: boolean;
}

/**
 * A row of filter chips that scrolls inside itself (Owner, 2026-10-18): a row that is wider than its space never clips a chip. Two round
 * buttons (‹ ›) scroll it, and each one is hidden when there is nothing more in its direction, so a row that fits shows none. The
 * edges fade under the buttons (the CSS masks them), so a chip is never cut hard. A swipe or the keyboard still moves the row.
 *
 * The chosen chip (`aria-current`, set by the page from the address) is marked by a shape that glides to it when the choice changes
 * (Owner, 2026-10-22). The shape only follows the confirmed choice, never a press; before the first measure (the server's HTML, no script)
 * the chip paints its own fill, so nothing jumps when the shape takes over, and the CSS draws it for the customer site only.
 */
export function ChipRail({
  label,
  previous,
  next,
  children,
}: {
  /** The accessible name of the chip navigation. */
  label: string;
  previous: string;
  next: string;
  /** The chips: links. */
  children: ReactNode;
}) {
  const { track, edge, move } = useScrollEdges<HTMLElement>();
  const [mark, setMark] = useState<Mark | null>(null);
  const lastKey = useRef<string | null>(null);
  const firstMeasure = useRef(true);

  // Measured after every commit (the chosen chip or the chips themselves may have changed) and again when the track or a chip changes size
  // (a resize, a late font). A state is set only when a number or the chip changed, so this never loops.
  useLayoutEffect(() => {
    const element = track.current;
    if (!element) return;
    const measure = () => {
      const current = element.querySelector<HTMLElement>("a[aria-current='true']");
      if (!current) {
        lastKey.current = null;
        setMark((old) => (old === null ? old : null));
        return;
      }
      const key = current.getAttribute('href') ?? current.textContent ?? '';
      const label =
        current.querySelector('.ls-chip-label')?.textContent ?? current.textContent ?? '';
      const count = current.querySelector('.ls-chip-count')?.textContent ?? '';
      const glide = lastKey.current !== null && lastKey.current !== key;
      lastKey.current = key;
      const x = current.offsetLeft;
      const y = current.offsetTop;
      const w = current.offsetWidth;
      const h = current.offsetHeight;
      // A row that scrolls (a phone) keeps the chosen chip in view: when the choice changes, or on the first measure, a chip that is cut or outside is brought in (centred, as far as the row allows). Nothing moves when it is already seen.
      if (
        (glide || firstMeasure.current) &&
        element.scrollWidth > element.clientWidth + 1 &&
        (x < element.scrollLeft || x + w > element.scrollLeft + element.clientWidth)
      ) {
        element.scrollLeft = Math.max(0, x - (element.clientWidth - w) / 2);
      }
      firstMeasure.current = false;
      setMark((old) =>
        old && old.key === key && old.x === x && old.y === y && old.w === w && old.h === h
          ? old
          : { key, label, count, x, y, w, h, glide },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const chip of element.querySelectorAll('a')) observer.observe(chip);
    return () => observer.disconnect();
  });

  return (
    <div
      className="ls-rail"
      data-start={edge.start ? 'true' : undefined}
      data-end={edge.end ? 'true' : undefined}
      data-mark={mark ? 'on' : undefined}
    >
      <div className="ls-rail-arrow" data-dir="previous" hidden={edge.start}>
        <IconButton
          icon="chevron-left"
          label={previous}
          variant="neutral"
          onClick={() => move(-1)}
        />
      </div>
      <nav ref={track} className="ls-pills" aria-label={label}>
        {children}
        {mark ? (
          <span
            className="ls-pills-mark"
            aria-hidden="true"
            data-glide={mark.glide ? 'true' : undefined}
            style={
              {
                '--ls-mark-x': `${mark.x}px`,
                '--ls-mark-y': `${mark.y}px`,
                '--ls-mark-w': `${mark.w}px`,
                '--ls-mark-h': `${mark.h}px`,
              } as CSSProperties
            }
          >
            {mark.label}
            {mark.count ? <span className="ls-chip-count">{mark.count}</span> : null}
          </span>
        ) : null}
      </nav>
      <div className="ls-rail-arrow" data-dir="next" hidden={edge.end}>
        <IconButton icon="chevron-right" label={next} variant="neutral" onClick={() => move(1)} />
      </div>
    </div>
  );
}
