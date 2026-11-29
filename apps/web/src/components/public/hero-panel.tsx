'use client';

import { buttonClass, Icon } from '@lucy-spa/ui';
import Link from 'next/link';
import {
  Fragment,
  useEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { fill } from '../../i18n/fill';
import {
  HERO_AUTOPLAY_MS,
  HERO_NO_TRAIL,
  HERO_RETRY_MS,
  HERO_STAGGER_MS,
  HERO_TRAIL_MS,
  heroAutoplayRuns,
  heroLayerOf,
  heroViewReducer,
  shownHeroIndex,
  type HeroSlide,
} from '../../lib/hero-pair-core';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { PageImg } from './page-img';
import { PhotoSlot } from './photo-slot';

const SERVER_CALM = () => false;

/**
 * Whether motion should stay calm: the browser asks for reduced motion, or the page's own motion gate says `reduced` (data saver, a low memory phone, the effects
 * switch; `data-ls-motion` on the root). False on the server and during hydration (the first paint is the running slideshow, the calm state follows on the client).
 */
function subscribeCalm(onChange: () => void): () => void {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-ls-motion'],
  });
  return () => {
    query.removeEventListener('change', onChange);
    observer.disconnect();
  };
}

const readCalm = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.dataset['lsMotion'] === 'reduced';

/**
 * Whether a picture can be drawn without a blank or half-decoded frame: loaded and decoded. A picture that is still loading answers `false` (and is asked to load now: a lazy picture of a card
 * that is on the screen would otherwise wait for the browser's own schedule); one that failed answers `true` (it is shown as it is rather than waited for for ever). Asking is also how a
 * picture is decoded ahead of its fade, so the first frame of the fade never waits for the decoder.
 */
function pictureReady(image: HTMLImageElement | null | undefined): Promise<boolean> {
  if (!image) return Promise.resolve(true);
  if (!image.complete) {
    if (image.loading === 'lazy') image.loading = 'eager';
    return Promise.resolve(false);
  }
  if (image.naturalWidth === 0) return Promise.resolve(true);
  return image.decode().then(
    () => true,
    () => true,
  );
}

/**
 * One of the two equal hero cards of the home page (DESIGN.md 18.0.4; layout of the 01-home PNG, Owner orders 2026-10-26): the picture in a frame rounded on its four corners, the
 * card's own heading, one line under it and one compact link, all centred, the same on both cards. **The pictures run by themselves** (Owner, 2026-10-26, replacing "no autoplay"
 * for these two carousels only): every 5 s the next picture fades in, each card on its own clock (the cosmetics card starts 2.5 s later, so the two never change together). A card with
 * more than one picture draws previous and next on its picture and nothing else (third round: no dots, no pause button; a card with one picture draws neither and never runs). The slideshow waits
 * while the pointer rests on the carousel or the keyboard focus is inside it, while the carousel is off the screen or the tab is hidden (a fresh wait starts when it comes
 * back, nothing is caught up), and for good under reduced motion (the pictures still move by hand). A change by hand starts a fresh wait. **A change waits for its picture:** the next one is fetched
 * and decoded during the wait, and the shown one stays until it is ready (a slow network lengthens the wait, it never shows a blank or half-drawn frame). The change itself is one opacity
 * transition of the incoming picture on top of the one it replaces (the card's reducer keeps the replaced ones drawn for the length of the fade, `data-layer`), all state set directly, never inferred from an
 * animation event, so a click in the middle of a fade stays one smooth fade. The change is announced politely only after the visitor's own action (a rotation is never announced). The heading is an h2
 * (the page's one h1 is the intro above). A picture is never labelled as the shop or as a product on sale.
 */
export function HeroPanel({
  id,
  kind,
  title,
  lead,
  cta,
  href,
  region,
  labels,
  slides,
}: {
  id: string;
  kind: 'services' | 'products';
  title: string;
  lead: string;
  cta: string;
  href: string;
  /** The accessible name of the carousel (the card's pictures). */
  region: string;
  labels: {
    previous: string;
    next: string;
    position: string;
  };
  slides: readonly HeroSlide[];
}) {
  const [view, dispatch] = useReducer(heroViewReducer, { chosen: 0, trail: HERO_NO_TRAIL });
  // Whether the visitor has changed the picture by hand yet (the announcement is spoken only after that).
  const [moved, setMoved] = useState(false);
  const [pointerIn, setPointerIn] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [tabShown, setTabShown] = useState(true);
  const calm = useSyncExternalStore(subscribeCalm, readCalm, SERVER_CALM);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  // The cosmetics card's first wait is longer, so the two cards never change on the same tick; a change by hand or a rotation ends the stagger.
  const staggered = useRef(kind === 'products');
  // The picture the visitor asked for last (previous / next count from it, so two quick clicks go two steps) and the latest request: an older one that resolves late is dropped.
  const wanted = useRef(0);
  const request = useRef(0);
  const count = slides.length;
  const many = count > 1;
  const shown = shownHeroIndex(count, view.chosen, null);
  const running = heroAutoplayRuns({
    count,
    paused: calm,
    pointerIn,
    focusIn,
    onScreen,
    tabShown,
  });
  const trailed = view.trail.under.length + view.trail.leaving.length > 0;

  // One timer for the shown picture: any change of the picture (a rotation or a hand) or of the running state starts a fresh wait. The next picture is fetched and decoded during the wait; when the
  // wait is over and it is not ready yet, the shown one stays and the picture is looked at again shortly.
  useEffect(() => {
    if (!running) return undefined;
    const target = (shown + 1) % count;
    void pictureReady(images.current[target]);
    let live = true;
    let timer = 0;
    // A change by hand (or the card going away) bumps `request`: a rotation that was still waiting for its picture is dropped then, so it can never land after the visitor's own choice.
    const mine = request.current;
    const advance = () => {
      void pictureReady(images.current[target]).then((ready) => {
        if (!live || mine !== request.current) return;
        if (!ready) {
          timer = window.setTimeout(advance, HERO_RETRY_MS);
          return;
        }
        staggered.current = false;
        wanted.current = target;
        dispatch({ kind: 'show', to: target });
      });
    };
    timer = window.setTimeout(
      advance,
      HERO_AUTOPLAY_MS + (staggered.current ? HERO_STAGGER_MS : 0),
    );
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [running, shown, count]);

  // The replaced pictures stay drawn under the new one for the length of the fade, then the stack settles; every change starts that wait again.
  useEffect(() => {
    if (!trailed) return undefined;
    const timer = window.setTimeout(() => dispatch({ kind: 'settle' }), HERO_TRAIL_MS);
    return () => window.clearTimeout(timer);
  }, [trailed, view.chosen]);

  // A request still waiting for its picture does not outlive the card.
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  // Off the screen (a card that is under the fold, or scrolled past): the slideshow waits.
  useEffect(() => {
    const element = mediaRef.current;
    if (!element || !many || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last) setOnScreen(last.intersectionRatio >= 0.4);
      },
      { threshold: [0, 0.4, 1] },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [many]);

  // A hidden tab: the slideshow waits, and starts a fresh wait when the tab is shown again.
  useEffect(() => {
    const update = () => setTabShown(document.visibilityState === 'visible');
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  // A change by hand: the arrows move one step from the picture asked for last, and the picture comes up as soon as it is ready (at once when it is).
  const step = (by: 1 | -1) => {
    const target = (((wanted.current + by) % count) + count) % count;
    wanted.current = target;
    staggered.current = false;
    setMoved(true);
    const mine = ++request.current;
    const attempt = () => {
      void pictureReady(images.current[target]).then((ready) => {
        if (mine !== request.current) return;
        if (ready) dispatch({ kind: 'show', to: target });
        else window.setTimeout(attempt, HERO_RETRY_MS);
      });
    };
    attempt();
  };
  const current = slides[shown];
  return (
    <section className="ls-hero-panel" data-panel={kind} aria-labelledby={id}>
      {/* The carousel: a pointer resting on it or keyboard focus inside it stops the slideshow (a mouse click that leaves focus on a button does not: only `:focus-visible` counts). */}
      <div
        ref={mediaRef}
        className="ls-hero-media"
        {...(many
          ? { role: 'group', 'aria-roledescription': 'carousel', 'aria-label': region }
          : {})}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') setPointerIn(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') setPointerIn(false);
        }}
        onFocus={(event) => {
          if (event.target.matches(':focus-visible')) setFocusIn(true);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusIn(false);
        }}
      >
        {count > 0 ? (
          <div className="ls-hero-stack">
            {slides.map((slide, position) => {
              const { layer, z } = heroLayerOf(view, shown, position);
              return (
                <PageImg
                  key={slide.id}
                  ref={(element) => {
                    images.current[position] = element;
                  }}
                  className="ls-hero-img"
                  {...(layer ? { 'data-layer': layer } : {})}
                  style={layer ? ({ zIndex: z } satisfies CSSProperties) : undefined}
                  src={slide.image.src}
                  srcSet={slide.image.srcSet}
                  sizes="(min-width: 1280px) 590px, (min-width: 768px) 46vw, 92vw"
                  alt={position === shown ? slide.image.alt || slide.label : ''}
                  aria-hidden={position === shown ? undefined : 'true'}
                  width={slide.image.width}
                  height={slide.image.height}
                  loading={position === 0 ? 'eager' : 'lazy'}
                  {...(position === 0 && kind === 'services'
                    ? { fetchPriority: 'high' as const }
                    : {})}
                  decoding="async"
                />
              );
            })}
            {many ? (
              <>
                <button
                  type="button"
                  className="ls-hero-nav"
                  data-side="previous"
                  aria-label={labels.previous}
                  onClick={() => step(-1)}
                >
                  <Icon name="chevron-left" size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="ls-hero-nav"
                  data-side="next"
                  aria-label={labels.next}
                  onClick={() => step(1)}
                >
                  <Icon name="chevron-right" size={18} aria-hidden="true" />
                </button>
                <p className="ls-visually-hidden" role="status">
                  {moved && current
                    ? fill(labels.position, { n: shown + 1, count, label: current.label })
                    : ''}
                </p>
              </>
            ) : null}
          </div>
        ) : (
          <PhotoSlot className="ls-hero-slot" bare />
        )}
      </div>
      <div className="ls-hero-body">
        <h2 className="ls-hero-title" id={id}>
          {title}
        </h2>
        <p className="ls-hero-line">
          {/* A list of names ("Gội đầu · Chăm sóc da · Nail · Massage") breaks between its names, never inside one. */}
          {lead.includes(' · ')
            ? lead.split(' · ').map((part, position) => (
                <Fragment key={part}>
                  {position > 0 ? ' · ' : null}
                  <span className="ls-nowrap">{part}</span>
                </Fragment>
              ))
            : lead}
        </p>
        <Link
          className={buttonClass('primary', 'md', 'ls-hero-cta ls-cta-sheen')}
          href={href}
          prefetch
          transitionTypes={NAV_TRANSITION}
        >
          {cta}
          <Icon name="arrow-right" size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
