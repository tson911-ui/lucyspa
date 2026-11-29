import type { PublicProductsResponse, PublicSlideImage } from '@lucy-spa/contracts';
import type { PromoImage } from '@lucy-spa/ui';
import type { Locale } from '../i18n/locales';
import { productHref } from './public-products-core';
import { homeProductCategories, serviceGroupHref, type HomeGroup } from './public-site-core';
import { imageOf } from './slider-core';

// What the home page's balanced pair shows (DESIGN.md 18.2, DESIGN_BRIEF.md 4): the two carousels and the two lists of tiles under them. Only
// data the Owner already controls, nothing added to the API.
//  - Services: the service groups (the Owner's chosen groups in the Owner's order, else every group), each linking to that group's list.
//  - Cosmetics: the top-level categories, each linking to the catalog filtered to it; for the carousel only, with no category photo at all,
//    the featured products that have a photo, each linking to its own page.
// While the Owner has chosen no photo for any entry of a set, the set falls back to the redesign's seven AI illustrations (public/boutique,
// built by scripts/boutique-assets.mjs): an editorial picture of the kind of care, matched to an entry by its name, never a picture of
// the real shop, a person or a product. An entry with no photo and no match has no picture (a tile shows the flat placeholder, the carousel
// leaves it out), and real photos and illustrations never mix inside one set.

/** The wait before the next picture (Owner, 2026-10-26: about 5 s), and the extra first wait of the cosmetics card so the two cards never change on the same tick. */
export const HERO_AUTOPLAY_MS = 5000;
export const HERO_STAGGER_MS = 2500;

/** The fade of one change (Owner, 2026-10-26, fourth round: 800 ms, slower and softer; the still time is not lengthened). It is the `--ls-dur-hero` token the stylesheet transitions the picture over; a test reads both and fails if they drift apart. */
export const HERO_FADE_MS = 800;
/** How long a replaced picture stays drawn under the one fading in: the whole fade and a margin of a few frames (the timer starts at the commit, the transition on the next frame). Longer than the fade, never shorter, so nothing is dropped while it still shows. */
export const HERO_TRAIL_MS = HERO_FADE_MS + 100;
/** How often a picture that is not loaded yet is looked at again (the shown picture stays until the next one is ready; nothing is skipped and nothing is caught up). */
export const HERO_RETRY_MS = 250;

/**
 * Whether a hero card's slideshow runs now (Owner, 2026-10-26). It needs more than one picture, and it waits while reduced motion asks for calm (there is no pause button any more: the
 * Owner took the tool off the picture, third round), while a pointer rests on the carousel, while keyboard focus is inside it, while it is off the screen and while the tab is hidden.
 * Pure, so every rule is tested without a browser.
 */
export function heroAutoplayRuns(state: {
  count: number;
  paused: boolean;
  pointerIn: boolean;
  focusIn: boolean;
  onScreen: boolean;
  tabShown: boolean;
}): boolean {
  return (
    state.count > 1 &&
    !state.paused &&
    !state.pointerIn &&
    !state.focusIn &&
    state.onScreen &&
    state.tabShown
  );
}

/** A hero card has at most four pictures (v2, DESIGN.md 18.0.4): every one is a real group or category (or a featured product with a photo). */
export const HERO_MAX_SLIDES = 4;

/**
 * The pictures still drawn besides the shown one while it fades in (Owner, 2026-10-26, third round: the change must never show the grey behind the pictures). `under`: the picture just replaced
 * (and any other still fading), fully drawn beneath, most recent first; `leaving`: a shown picture that fades out because the visitor went back to one still drawn under it, so a quick back-and-forth
 * stays one smooth fade. Only these are drawn: a card's other pictures stay at no opacity, so a picture with transparency never shows another through it.
 */
export interface HeroTrail {
  under: readonly number[];
  leaving: readonly number[];
}

export const HERO_NO_TRAIL: HeroTrail = { under: [], leaving: [] };

/** The state of one hero card: the picture the visitor (or the clock) chose and what is still drawn beneath it. */
export interface HeroView {
  chosen: number;
  trail: HeroTrail;
}

export type HeroViewAction = { kind: 'show'; to: number } | { kind: 'settle' };

/**
 * The next state of a card: `show` moves to a picture (the old one joins the trail; going back to a picture still under the fading one makes that fading one leave instead; going to one that is leaving
 * brings it back), `settle` ends the trail once the fade is over. Pure, so every path of a quick sequence of changes is tested without a browser.
 */
export function heroViewReducer(view: HeroView, action: HeroViewAction): HeroView {
  if (action.kind === 'settle') {
    const { under, leaving } = view.trail;
    return under.length === 0 && leaving.length === 0 ? view : { ...view, trail: HERO_NO_TRAIL };
  }
  const { chosen: from, trail } = view;
  const to = action.to;
  if (to === from) return view;
  const leaving = trail.leaving.filter((index) => index !== to);
  if (trail.under.includes(to)) {
    return {
      chosen: to,
      trail: { under: trail.under.filter((index) => index !== to), leaving: [...leaving, from] },
    };
  }
  return { chosen: to, trail: { under: [from, ...trail.under], leaving } };
}

export type HeroLayer = 'on' | 'under' | 'leaving' | null;

/** How a picture is drawn: its layer and the z-index that keeps the order (a leaving picture above the shown one, the shown one above the trail, the most recent trail picture on top of the older). */
export function heroLayerOf(
  view: HeroView,
  shown: number,
  index: number,
): { layer: HeroLayer; z: number } {
  if (index === shown) return { layer: 'on', z: 7 };
  if (view.trail.leaving.includes(index)) return { layer: 'leaving', z: 8 };
  const at = view.trail.under.indexOf(index);
  return at < 0 ? { layer: null, z: 0 } : { layer: 'under', z: 6 - at };
}

type Illustration = 'hairwash' | 'facial' | 'nails' | 'massage' | 'cream' | 'serum' | 'skincare';

const illustration = (name: Illustration): PublicSlideImage => ({
  alt: '',
  width: 1200,
  height: 900,
  sources: [
    { url: `/boutique/${name}-720.webp`, width: 720 },
    { url: `/boutique/${name}-1200.webp`, width: 1200 },
  ],
});

/** The still-life illustrations beside the sign-in, registration and reset forms (04 to 10 PNG pairs): decorative, labelled nowhere as the shop or a product. */
export const authIllustration = (name: 'cream' | 'serum' | 'skincare'): PublicSlideImage =>
  illustration(name);

/** Lower case, no accents, `đ` as `d`: "Chăm sóc da mặt" matches /cham soc da/ and the code GOI_DAU matches /goi dau/. */
export const plain = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

const SERVICE_MATCHERS: readonly [RegExp, Illustration][] = [
  [/goi dau|hair|shampoo/, 'hairwash'],
  [/nail|mong/, 'nails'],
  [/massage|mat xa/, 'massage'],
  [/cham soc da|da mat|facial|face|mat na/, 'facial'],
];

const PRODUCT_MATCHERS: readonly [RegExp, Illustration][] = [
  [/serum|tinh chat|essence|ampoule/, 'serum'],
  [/kem|cream|lotion|duong am/, 'cream'],
  [/cham soc da|skin|duong da|my pham/, 'skincare'],
];

interface Entry {
  code: string;
  name: string;
  image: PublicSlideImage | null;
}

/**
 * The picture of each entry, in the entries' order: the Owner's photo where there is one; when no entry has one, the illustration whose
 * matcher fits the entry's code or name (each illustration once). `null` where there is nothing honest to show.
 */
export function resolvePictures(
  entries: readonly Entry[],
  matchers: readonly [RegExp, Illustration][],
  fallback: readonly Illustration[] = [],
): (PublicSlideImage | null)[] {
  if (entries.some((entry) => entry.image)) return entries.map((entry) => entry.image);
  const used = new Set<Illustration>();
  return entries.map((entry) => {
    const text = `${plain(entry.code)} ${plain(entry.name)}`;
    const found = matchers.find(([test, name]) => !used.has(name) && test.test(text));
    if (!found) {
      // No illustration fits: the first of the fallbacks not drawn yet, else the first again; none for a set that has no fallback.
      const spare = fallback.find((name) => !used.has(name)) ?? fallback[0];
      if (!spare) return null;
      used.add(spare);
      return illustration(spare);
    }
    used.add(found[1]);
    return illustration(found[1]);
  });
}

/** The still life that stands in beside the shop's address while the Owner has chosen no shop photo (an illustration of the category, not the shop). */
export const shopBandIllustration = (): PublicSlideImage => illustration('skincare');

/** Whether a picture address is one of the redesign's AI illustrations (`public/boutique`), which a page labels as such and never presents as the shop. */
export const isIllustrationSrc = (src: string | null | undefined): boolean =>
  src?.startsWith('/boutique/') === true;

/** The same test for a catalog/Owner picture value. */
export const isIllustration = (image: PublicSlideImage | null | undefined): boolean =>
  isIllustrationSrc(image?.sources[0]?.url);

/**
 * The illustration of a service group (or one of its services) by its code or name, for a page that has room for one picture and the Owner
 * has chosen none (Owner, 2026-10-20: illustrations are a labelled stand-in, never the shop). `null` when no illustration honestly fits.
 */
export function serviceIllustration(code: string, name: string): PublicSlideImage | null {
  const text = `${plain(code)} ${plain(name)}`;
  const found = SERVICE_MATCHERS.find(([test]) => test.test(text));
  return found ? illustration(found[1]) : null;
}

export interface PairTile {
  key: string;
  name: string;
  href: string;
  image: PublicSlideImage | null;
}

const groupEntries = (groups: readonly HomeGroup[]): Entry[] =>
  groups.map(({ group }) => ({ code: group.code, name: group.name, image: group.image }));

const categoryEntries = (products: PublicProductsResponse | null | undefined): Entry[] =>
  homeProductCategories(products).map((category) => ({
    code: category.code,
    name: category.name,
    image: category.image,
  }));

const categoryHref = (locale: Locale, code: string) =>
  `/${locale}/products?category=${encodeURIComponent(code)}`;

/** The tiles of the "services" list under the heroes: every group, with its picture or the flat placeholder. */
export function serviceTiles(groups: readonly HomeGroup[], locale: Locale): PairTile[] {
  const pictures = resolvePictures(groupEntries(groups), SERVICE_MATCHERS);
  return groups.map(({ group }, at) => ({
    key: group.code,
    name: group.name,
    href: serviceGroupHref(locale, group.code),
    image: pictures[at] ?? null,
  }));
}

/**
 * The tiles of the "cosmetics" list: every top-level category. A tile (a small picture beside a name) whose category no illustration fits (toner, a brand-new
 * group) takes a spare unbranded cosmetics illustration instead of an empty frame; the carousel (`spare = false`) never does, because its caption would name a
 * picture that was only chosen to fill space.
 */
export function productTiles(
  products: PublicProductsResponse | null | undefined,
  locale: Locale,
  spare = true,
): PairTile[] {
  const categories = homeProductCategories(products);
  const pictures = resolvePictures(
    categoryEntries(products),
    PRODUCT_MATCHERS,
    spare ? ['serum', 'skincare', 'cream'] : [],
  );
  return categories.map((category, at) => ({
    key: category.code,
    name: category.name,
    href: categoryHref(locale, category.code),
    image: pictures[at] ?? null,
  }));
}

/** One picture of a hero card: it shows when the visitor moves to it (previous, next or its dot; DESIGN.md 18.0.4); `label` is the group, category or product it stands for (its alt and the polite announcement) and `href` where that leads. */
export interface HeroSlide {
  id: string;
  label: string;
  image: PromoImage;
  href: string;
}

/**
 * Which picture of a hero card shows (DESIGN.md 18.0.4): the visitor's choice, clamped to the pictures there are, so a list that shrinks can never point past its end (the preview
 * argument is kept for callers and tests; the card no longer passes one). Pure, so the rule is tested without a browser.
 */
export function shownHeroIndex(
  count: number,
  chosen: number | null,
  preview: number | null,
): number {
  const last = Math.max(count - 1, 0);
  const pick = preview ?? chosen ?? 0;
  return Math.min(Math.max(pick, 0), last);
}

const asSlide = (tile: PairTile, image: PublicSlideImage): HeroSlide => ({
  id: tile.key,
  label: tile.name,
  image: imageOf(image, image.alt || tile.name),
  href: tile.href,
});

/** The services carousel: the groups that have a picture. */
export function heroServiceSlides(
  groups: readonly HomeGroup[],
  locale: Locale,
  limit = HERO_MAX_SLIDES,
): HeroSlide[] {
  return serviceTiles(groups, locale)
    .flatMap((tile) => (tile.image ? [asSlide(tile, tile.image)] : []))
    .slice(0, limit);
}

/** The cosmetics carousel: the categories with a picture; with no category photo, the featured products that have one. */
export function heroProductSlides(
  products: PublicProductsResponse | null | undefined,
  locale: Locale,
  limit = HERO_MAX_SLIDES,
): HeroSlide[] {
  const tiles = productTiles(products, locale, false);
  const realPhotos = homeProductCategories(products).some((category) => category.image);
  if (!realPhotos) {
    const featured = (products?.items ?? []).flatMap((card) =>
      card.featured && card.image
        ? [
            asSlide(
              {
                key: `product-${card.code}`,
                name: card.name,
                href: productHref(locale, card.code),
                image: card.image,
              },
              card.image,
            ),
          ]
        : [],
    );
    if (featured.length > 0) return featured.slice(0, limit);
  }
  return tiles.flatMap((tile) => (tile.image ? [asSlide(tile, tile.image)] : [])).slice(0, limit);
}
