import type { PublicService, PublicServiceGroup, PublicSlideImage } from '@lucy-spa/contracts';
import { serviceIllustration } from './hero-pair-core';
import {
  GROUP_PICTURE_DATA,
  SERVICE_PICTURE_DATA,
  STRIP_PICTURE_DATA,
  type ServicePictureData,
} from './service-pictures-data';

// The pictures of the service list (Owner's demo and picture set, 2026-10-23). They are the redesign's AI illustrations: always under
// `/boutique/`; no page labels one (Owner, 2026-10-24: no label over any customer picture), and none is ever presented as the shop. A picture is matched by the exact
// service code or group code of the Owner's map (`docs/redesign/lucy-service-images-for-claude/service-image-map.json`), never by order or by a
// similar name. A picture the Owner chose in the admin always wins; the bundled one stands in only where there is none.

const asImage = (data: ServicePictureData): PublicSlideImage => ({
  alt: '',
  width: data.width,
  height: data.height,
  sources: data.sources,
});

/** The Owner's picture of a service, else the bundled illustration for that exact code, else the group's generic stand-in, else none. */
export function servicePicture(
  service: PublicService,
  group?: Pick<PublicServiceGroup, 'code' | 'name'>,
): PublicSlideImage | null {
  if (service.image) return service.image;
  const bundled = SERVICE_PICTURE_DATA[service.code];
  if (bundled) return asImage(bundled);
  return group ? serviceIllustration(group.code, group.name) : null;
}

/** The Owner's picture of a group, else the bundled banner for that exact group code, else the generic stand-in for the kind of care, else none. */
export function groupPicture(
  group: Pick<PublicServiceGroup, 'code' | 'name' | 'image'>,
): PublicSlideImage | null {
  if (group.image) return group.image;
  const bundled = GROUP_PICTURE_DATA[group.code];
  if (bundled) return asImage(bundled);
  return serviceIllustration(group.code, group.name);
}

/** The group banners are wide or tall in different ways; the head-wash one is a 3:1 panorama whose subject is on the left (its crop is set in CSS by this code). */
export const GROUP_BANNER_FOCUS: Readonly<Record<string, 'left'>> = { GOI_DAU: 'left' };

/** The strip of towel, leaves and ceramic bottle at the foot of the list. */
export const stripPicture = (): PublicSlideImage => asImage(STRIP_PICTURE_DATA);

/**
 * "Tất cả" shows only a few services of each group with a link to the whole group; with a search every match of every group is shown. A group of
 * up to `OVERVIEW_ALL_UP_TO` services shows all of them (the demo draws its four head-wash packages four across); a longer one shows the first
 * `OVERVIEW_PER_GROUP` in the catalog's own order (the demo's hand-picked ones were a content choice, not a rule).
 */
export const OVERVIEW_PER_GROUP = 3;
export const OVERVIEW_ALL_UP_TO = 4;

/** The service codes "Tất cả" shows for a group, in the catalog's order. */
export function overviewCodes(codes: readonly string[]): string[] {
  return codes.length <= OVERVIEW_ALL_UP_TO ? [...codes] : codes.slice(0, OVERVIEW_PER_GROUP);
}
