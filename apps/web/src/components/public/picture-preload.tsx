'use client';

import { useEffect } from 'react';
import type { PreloadPicture } from '../../lib/services-preload';

/** Pictures already asked for in this page's life (by what is asked), and the image objects kept so the browser keeps what it fetched. */
const asked = new Set<string>();
const held: HTMLImageElement[] = [];

function warm(list: readonly PreloadPicture[]) {
  for (const picture of list) {
    const key = `${picture.srcSet}|${picture.sizes}`;
    if (asked.has(key)) continue;
    asked.add(key);
    const image = new Image();
    // The same hints as the visible `img`, so the browser picks the same file (and the same one is in its cache when the content is swapped in).
    image.sizes = picture.sizes;
    image.srcset = picture.srcSet;
    image.src = picture.src;
    // Fetched only: no `decode()` (traced: decoding a view's pictures while a tile was opening on hover made the opening skip frames; the browser decodes a picture when it first paints it).
    held.push(image);
  }
}

/** The group a link goes to ('' for the whole list), or null for a link that is not a view of the services list. */
function groupOf(link: HTMLAnchorElement): string | null {
  try {
    const url = new URL(link.href, window.location.href);
    return /^\/(vi|en)\/services\/?$/.test(url.pathname)
      ? (url.searchParams.get('group') ?? '')
      : null;
  } catch {
    return null;
  }
}

/**
 * Has the pictures of the other views of the services list ready before one is chosen (Owner, 2026-10-24: no flash of pictures when the group changes). It draws nothing.
 * `plan` is what each view shows first, by group code ('' = "Tất cả"); the view on screen is left out (it is already loading). The browser warms them one view at a time when it is
 * idle, unless the visitor asked to save data or is on a slow connection (then nothing is fetched ahead); a link to a view that is hovered, focused or touched is warmed at once, on any
 * connection, since the visitor is about to open it.
 */
export function PicturePreload({
  plan,
  current,
}: {
  plan: Readonly<Record<string, readonly PreloadPicture[]>>;
  current: string;
}) {
  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    const slow =
      connection?.saveData === true || /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? '');
    const others = Object.keys(plan).filter((key) => key !== current);
    let cancelled = false;
    let handle: number | undefined;
    const idle = (run: () => void) =>
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(run, { timeout: 4000 })
        : window.setTimeout(run, 1500);
    const next = () => {
      const key = others.shift();
      if (cancelled || key === undefined) return;
      warm(plan[key] ?? []);
      handle = idle(next);
    };
    if (!slow) handle = idle(next);
    const intent = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.('a');
      if (!link) return;
      const key = groupOf(link);
      if (key !== null && key !== current) warm(plan[key] ?? []);
    };
    document.addEventListener('pointerover', intent, { passive: true });
    document.addEventListener('focusin', intent);
    document.addEventListener('touchstart', intent, { passive: true });
    return () => {
      cancelled = true;
      if (handle !== undefined) {
        if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(handle);
        window.clearTimeout(handle);
      }
      document.removeEventListener('pointerover', intent);
      document.removeEventListener('focusin', intent);
      document.removeEventListener('touchstart', intent);
    };
  }, [plan, current]);
  return null;
}
