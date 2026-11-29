'use client';

import Link from 'next/link';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
} from 'react';
import {
  BRAND_LOAD_MS,
  NO_INK,
  brandRowStill,
  fitLogo,
  isOpaqueFile,
  loopPlan,
  measureInk,
  seamStep,
  timeToShow,
  whiteSilhouette,
  type InkBox,
} from '../../lib/brand-marquee-core';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { PageImg } from './page-img';

/** One brand of the row, as the server read it from the Owner's admin data (name, logo, order) and the catalogue: the link, the screen-reader label, the picture and its real size. */
export interface MarqueeBrand {
  code: string;
  href: string;
  label: string;
  alt: string;
  url: string;
  width: number;
  height: number;
}

type Measured = InkBox | null | 'failed';

/** What is known of one logo file: where the logo is inside it, and the picture to draw (the file itself, or for an opaque file its own white silhouette on transparency). */
interface Looked {
  ink: Measured;
  src: string;
}

const FAILED: Looked = { ink: 'failed', src: '' };

/** The longest side of the bitmap a logo is measured on: enough rows to tell a tagline from a main word, small enough to read in a few milliseconds. */
const SAMPLE = 512;
/** The longest side of the bitmap an opaque logo's white silhouette is made at (the logos are a few hundred px wide: the file's own size is kept). */
const SILHOUETTE = 1024;
/** Distance, in px, a logo that was brought into view by the keyboard sits from the start of the window. */
const FOCUS_PAD = 16;

const known = new Map<string, Promise<Looked>>();

/** A canvas holding the file at (at most) `limit` px on its longest side. */
function paint(image: HTMLImageElement, limit: number) {
  const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(2, Math.round(image.naturalWidth * scale));
  const height = Math.max(2, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, width, height);
  return { canvas, context, width, height };
}

/** An opaque logo as white on transparency: the same picture, nothing drawn where the file only had its field (the strip is burgundy, and a white box around a logo is never drawn). Null when it cannot be made. */
function silhouette(image: HTMLImageElement): Promise<string | null> {
  const drawn = paint(image, SILHOUETTE);
  if (!drawn) return Promise.resolve(null);
  const pixels = drawn.context.getImageData(0, 0, drawn.width, drawn.height);
  whiteSilhouette(pixels.data, drawn.width, drawn.height);
  drawn.context.putImageData(pixels, 0, 0);
  return new Promise((resolve) => {
    drawn.canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null), 'image/png');
  });
}

/**
 * Loads one logo file and finds the logo inside it. A file with transparency is drawn as it is (the stylesheet makes it white and keeps its shape). An opaque file is drawn as its own white silhouette; one with
 * nothing to tell apart (a solid block, as the scratch data's placeholder) cannot be made white without leaving a box and is left out, like a file that does not load or that a canvas cannot read. Each
 * file is measured once per page load.
 */
function measure(url: string): Promise<Looked> {
  let pending = known.get(url);
  if (!pending) {
    pending = new Promise<Looked>((resolve) => {
      const image = new Image();
      image.decoding = 'async';
      image.onerror = () => resolve(FAILED);
      image.onload = () => {
        try {
          const sample = paint(image, SAMPLE);
          if (!sample) {
            resolve(FAILED);
            return;
          }
          const data = sample.context.getImageData(0, 0, sample.width, sample.height).data;
          const ink = measureInk(data, sample.width, sample.height);
          if (ink === 'blank') {
            resolve(FAILED);
            return;
          }
          if (!isOpaqueFile(data, sample.width, sample.height)) {
            resolve({ ink, src: url });
            return;
          }
          if (ink === null) {
            resolve(FAILED);
            return;
          }
          void silhouette(image).then((src) => resolve(src ? { ink, src } : FAILED));
        } catch {
          resolve(FAILED);
        }
      };
      image.src = url;
    });
    known.set(url, pending);
  }
  return pending;
}

/**
 * The running row of the brand band (Owner, 2026-10-26, ninth order, fourth round): the Owner's brand logos in one line, moving slowly and without end at a constant speed in CSS px per second, joined without a gap
 * or a jump. Only CSS moves it (one `transform` animation of the track over two equal halves, `-50 %`); this island measures, it does not animate. It measures each logo file once to find the logo inside
 * its margins (`measureInk`) so every logo is drawn with its letters about one size (`fitLogo`, in units of the `--ls-brand-ink` token), then the width of one list to know how many copies fill the
 * window and how long one loop takes at the speed (`loopPlan`). The row is not drawn (it keeps its room) until that is done, or `BRAND_LOAD_MS` has passed. It waits, without catching up, while
 * the row is off the screen or the tab is hidden; the stylesheet also waits while a pointer rests on it, a link has keyboard focus or a finger is down, and keeps it still under reduced motion.
 * Only the first list is in the reading and tab order; the other copies only close the loop (`aria-hidden`, `inert`). A logo that does not load is left out.
 */
export function BrandMarquee({ brands }: { brands: readonly MarqueeBrand[] }) {
  const still = brandRowStill(brands.length);
  const urls = useMemo(() => [...new Set(brands.map((brand) => brand.url))], [brands]);
  const [measured, setMeasured] = useState<Record<string, Looked>>({});
  const [late, setLate] = useState(false);
  const [plan, setPlan] = useState<{ copies: number; seconds: number } | null>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [tabShown, setTabShown] = useState(true);
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => {
      if (live) setLate(true);
    }, BRAND_LOAD_MS);
    for (const url of urls) {
      void measure(url).then((result) => {
        if (live)
          setMeasured((current) => (url in current ? current : { ...current, [url]: result }));
      });
    }
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [urls]);

  const settled = late || urls.every((url) => url in measured);
  // Until the row is settled (every file looked at, or the wait over) the row is not drawn (`data-measure='pending'`, opacity 0) and holds every brand as the server wrote it, so the markup, the links and the room are
  // there from the first paint. Once settled, only a logo whose file has been looked at is drawn: a file that was not (the wait ran out) or could not be is never drawn as it came, it could be an opaque picture and
  // show as a white box on the burgundy. One that arrives after the wait joins the row when it is there.
  const items = useMemo(
    () =>
      brands.flatMap((brand) => {
        const looked = measured[brand.url];
        if (!looked) {
          return settled ? [] : [{ brand, src: brand.url, fit: fitLogo(NO_INK, brand) }];
        }
        if (looked.ink === 'failed') return [];
        return [{ brand, src: looked.src, fit: fitLogo(looked.ink ?? NO_INK, brand) }];
      }),
    [brands, measured, settled],
  );
  const empty = settled && items.length === 0;

  // The width of one list and of the window: how many copies close the loop, and how long it takes.
  useLayoutEffect(() => {
    if (!settled || still || empty) return undefined;
    const window_ = view.current;
    const list = track.current?.firstElementChild;
    if (!window_ || !list) return undefined;
    const trackElement = track.current;
    const update = () => {
      // One list is made a whole number of device pixels wide (a trim of under one device pixel after its last logo), so both halves of the track draw their logos on the same pixel grid and the
      // end of a loop is the same picture as its start, not a copy drawn half a pixel off.
      const trim =
        Number.parseFloat(trackElement?.style.getPropertyValue('--ls-brand-trim') || '0') || 0;
      const base = list.getBoundingClientRect().width - trim;
      const step = seamStep(window.devicePixelRatio || 1);
      const whole = Math.ceil(base / step - 1e-4) * step;
      if (Math.abs(whole - base - trim) > 0.001) {
        trackElement?.style.setProperty('--ls-brand-trim', `${whole - base}px`);
      }
      const next = loopPlan(whole, window_.clientWidth);
      setPlan((current) =>
        current && next && current.copies === next.copies && current.seconds === next.seconds
          ? current
          : next,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(window_);
    observer.observe(list);
    return () => observer.disconnect();
  }, [settled, still, empty, items]);

  // Nothing runs, and nothing is computed, while the row is off the screen or the tab is hidden; on return it goes on from where it stood (a CSS animation paused, never skipped ahead).
  useEffect(() => {
    const sync = () => setTabShown(document.visibilityState !== 'hidden');
    sync();
    document.addEventListener('visibilitychange', sync);
    const element = view.current;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry?.isIntersecting ?? true),
    );
    if (element) observer.observe(element);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      observer.disconnect();
    };
  }, []);

  if (empty) return null;
  const ready = settled && (still || plan !== null);
  const copies = still ? 1 : (plan?.copies ?? 2);

  // A keyboard user tabbing to a logo that has run off the screen: the row stands where that logo is in view (the row is paused while a link has focus).
  const reveal = (event: FocusEvent<HTMLDivElement>) => {
    const link = event.target;
    const list = track.current?.firstElementChild;
    const window_ = view.current;
    const animation = track.current?.getAnimations()[0];
    if (!plan || !window_ || !list || !animation || !(link instanceof HTMLElement)) return;
    if (!list.contains(link)) return;
    const box = link.getBoundingClientRect();
    const frame = window_.getBoundingClientRect();
    if (box.left >= frame.left && box.right <= frame.right) return;
    const half = plan.copies * list.getBoundingClientRect().width;
    animation.currentTime = timeToShow(link.offsetLeft, FOCUS_PAD, half, plan.seconds) * 1000;
  };

  return (
    <div
      className="ls-brand-viewport"
      ref={view}
      data-measure={ready ? 'ready' : 'pending'}
      data-motion={still ? 'still' : 'run'}
      data-run={onScreen && tabShown ? 'on' : 'off'}
      onFocus={reveal}
    >
      <div
        className="ls-brand-track"
        ref={track}
        style={plan ? ({ '--ls-brand-seconds': `${plan.seconds}s` } as CSSProperties) : undefined}
      >
        {Array.from({ length: still ? 1 : copies * 2 }, (_, copy) => (
          <ul
            key={copy}
            className="ls-brand-set"
            aria-hidden={copy > 0 || undefined}
            inert={copy > 0 || undefined}
          >
            {items.map(({ brand, src, fit }) => (
              <li key={brand.code} className="ls-brand-item">
                <Link
                  className="ls-brand-link"
                  href={brand.href}
                  aria-label={brand.label}
                  transitionTypes={NAV_TRANSITION}
                >
                  <span
                    className="ls-brand-fit"
                    style={
                      {
                        '--ls-logo-w': fit.w,
                        '--ls-logo-h': fit.h,
                        '--ls-logo-fx': fit.fx,
                        '--ls-logo-fy': fit.fy,
                        '--ls-logo-fw': fit.fw,
                        '--ls-logo-fh': fit.fh,
                      } as CSSProperties
                    }
                  >
                    <PageImg
                      className="ls-brand-logo"
                      src={src}
                      width={brand.width}
                      height={brand.height}
                      alt={copy > 0 ? '' : brand.alt}
                      decoding="async"
                      fetchPriority="low"
                      draggable={false}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
