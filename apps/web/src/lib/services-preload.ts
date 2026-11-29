import type { PublicServiceGroup } from '@lucy-spa/contracts';
import { frameImage } from './public-image';
import { groupPicture, servicePicture } from './service-pictures';

// The size hints of the list's pictures, written once: the cards, the tiles and the hero draw with these, and the preload below asks for the same
// candidates (a picture warmed with other hints would fetch a different file and warm nothing).
export const CARD_SIZES = '(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw';
export const TILE_SIZES = '(min-width: 1024px) 400px, 50vw';
export const HERO_SIZES = '(min-width: 1024px) 760px, 100vw';

/** How many cards a group's page shows in its first row on a desktop (the ones above the fold, the only ones worth having ready). */
export const FIRST_ROW = 3;

/** One picture as the browser is asked for it: the same `src`, `srcset` and `sizes` the visible `img` carries. */
export interface PreloadPicture {
  src: string;
  srcSet: string;
  sizes: string;
}

const asPreload = (
  image: Parameters<typeof frameImage>[0],
  sizes: string,
): PreloadPicture | null => {
  const frame = frameImage(image, sizes);
  return frame.src === null ? null : { src: frame.src, srcSet: frame.srcSet, sizes: frame.sizes };
};

/**
 * What each view of the list shows first, by the group code it is chosen with ('' = "Tất cả"): the four tiles for "Tất cả", the hero and the first row of cards for a group.
 * A group change swaps the whole content, so these are the pictures that would otherwise arrive after the swap (traced on the production build, 2026-10-24: 2 to 9 frames with a
 * picture not yet decoded after a cold choice). The client warms the other views' lists while the browser is idle, or at once when a link to one is touched.
 */
export function preloadPlan(
  groups: readonly PublicServiceGroup[],
): Record<string, PreloadPicture[]> {
  const keep = (list: (PreloadPicture | null)[]) =>
    list.filter((picture): picture is PreloadPicture => picture !== null);
  const plan: Record<string, PreloadPicture[]> = {
    '': keep(groups.map((group) => asPreload(groupPicture(group), TILE_SIZES))),
  };
  for (const group of groups) {
    plan[group.code] = keep([
      asPreload(groupPicture(group), HERO_SIZES),
      ...group.services
        .slice(0, FIRST_ROW)
        .map((service) => asPreload(servicePicture(service, group), CARD_SIZES)),
    ]);
  }
  return plan;
}
