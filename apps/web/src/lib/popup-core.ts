import { isWebsiteLink, type PublicPopupResponse } from '@lucy-spa/contracts';
import type { PromoContent } from '@lucy-spa/ui';
import type { Locale } from '../i18n/locales';

/**
 * The promotional popup rules both sides share (docs/UXUI_REDESIGN_DESIGN.md 16.5): the link rule, the
 * limits, and what the public site does with the API's answer. Nothing here knows about the workforce app.
 */

export const POPUP_LIMITS = Object.freeze({ title: 120, body: 300, ctaLabel: 40, ctaUrl: 500 });

/** The same link rule as the server and the database (the one in the contracts): an internal locale path or an https URL. */
export function validPopupUrl(value: string): boolean {
  return isWebsiteLink(value, POPUP_LIMITS.ctaUrl);
}

/** The public popup request: anonymous, no cookie, cached for a minute by the API. */
export const publicPopupUrl = (locale: Locale) => `/api/v1/public/website/popup?locale=${locale}`;

/** Once per browser session; an edited popup (new row version) shows again (Q-CM4). */
export const popupSeenKey = (popup: Pick<PublicPopupResponse, 'id' | 'rowVersion'>) =>
  `ls-popup-seen:${popup.id}:${popup.rowVersion}`;

export const PUBLIC_POPUP_SIZES = '(max-width: 640px) 90vw, 560px';

/** The card for the public popup, with the image's renditions as a `srcset`. */
export function publicPopupContent(popup: PublicPopupResponse): PromoContent {
  const image = popup.image;
  const first = image?.sources[0];
  const many = (image?.sources.length ?? 0) > 1;
  return {
    title: popup.title,
    body: popup.body,
    image:
      image && first
        ? {
            src: first.url,
            srcSet: many
              ? image.sources.map((source) => `${source.url} ${source.width}w`).join(', ')
              : undefined,
            sizes: many ? PUBLIC_POPUP_SIZES : undefined,
            alt: image.alt,
            width: image.width,
            height: image.height,
          }
        : null,
    cta:
      popup.ctaLabel !== null && popup.ctaUrl !== null
        ? { label: popup.ctaLabel, href: popup.ctaUrl }
        : null,
  };
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

/**
 * Narrow an untrusted JSON image to what the page may draw, or null. Only the API's own public image route is
 * accepted: public content never points the page at another origin. Shared by the popup and the slider.
 */
export function asPublicImage(raw: unknown): NonNullable<PublicPopupResponse['image']> | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const i = raw as Record<string, unknown>;
  const sources = Array.isArray(i['sources'])
    ? (i['sources'] as unknown[]).flatMap((source) => {
        const s = (typeof source === 'object' ? source : null) as Record<string, unknown> | null;
        const url = text(s?.['url']);
        const width = s?.['width'];
        return url !== null && url.startsWith('/api/v1/public/media/') && typeof width === 'number'
          ? [{ url, width }]
          : [];
      })
    : [];
  const { width, height } = i;
  if (sources.length === 0 || typeof width !== 'number' || typeof height !== 'number') return null;
  return { alt: typeof i['alt'] === 'string' ? i['alt'] : '', width, height, sources };
}

/** Narrow an untrusted JSON body to the popup the page may show; anything else is "no popup". */
export function asPublicPopup(value: unknown): PublicPopupResponse | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const id = text(v['id']);
  const rowVersion = v['rowVersion'];
  if (id === null || typeof rowVersion !== 'number' || !Number.isSafeInteger(rowVersion)) {
    return null;
  }
  const image = asPublicImage(v['image']);
  const ctaUrl = text(v['ctaUrl']);
  const ctaLabel = text(v['ctaLabel']);
  const link = ctaUrl !== null && ctaLabel !== null && validPopupUrl(ctaUrl);
  const popup: PublicPopupResponse = {
    id,
    rowVersion,
    title: text(v['title']),
    body: text(v['body']),
    ctaLabel: link ? ctaLabel : null,
    ctaUrl: link ? ctaUrl : null,
    image,
  };
  return popup.title === null && popup.image === null ? null : popup;
}

export interface PopupFetchResponse {
  status: number;
  ok: boolean;
  json: () => Promise<unknown>;
}

/** The popup to show now, or null (none live, already seen this session, or any failure: never blocks the page). */
export async function loadPublicPopup(
  fetcher: (
    url: string,
    init: { credentials: 'omit'; headers: Record<string, string> },
  ) => Promise<PopupFetchResponse>,
  locale: Locale,
  seen: (key: string) => boolean,
): Promise<PublicPopupResponse | null> {
  try {
    const response = await fetcher(publicPopupUrl(locale), {
      credentials: 'omit',
      headers: { accept: 'application/json' },
    });
    if (response.status === 204 || !response.ok) return null;
    const popup = asPublicPopup(await response.json());
    return popup && !seen(popupSeenKey(popup)) ? popup : null;
  } catch {
    return null;
  }
}

/** sessionStorage can be blocked or full: the popup then simply shows (once per page load). */
export function sessionSeen(storage: Pick<Storage, 'getItem'> | null): (key: string) => boolean {
  return (key) => {
    try {
      const value = storage?.getItem(key);
      return value !== null && value !== undefined;
    } catch {
      return false;
    }
  };
}

export function markSessionSeen(storage: Pick<Storage, 'setItem'> | null, key: string): void {
  try {
    storage?.setItem(key, '1');
  } catch {
    // Blocked or full: the popup may show again on the next page load; never an error.
  }
}

/** When the popup may open by itself (MOTION_SPEC.md 6): at least 12 seconds on the page AND at least a quarter of the page scrolled. */
export const POPUP_WAIT_MS = 12_000;
export const POPUP_SCROLL_SHARE = 0.25;

/** How far down a scroller the visitor is, 0 to 1. A scroller that does not scroll at all is 0: the popup never opens on a page with nothing to scroll. */
export function scrollShare(
  scroller: Pick<Element, 'scrollTop' | 'scrollHeight' | 'clientHeight'>,
): number {
  const room = scroller.scrollHeight - scroller.clientHeight;
  return room > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / room)) : 0;
}

export interface PopupMoment {
  /** Whether the 12 seconds are over. */
  waited: boolean;
  /** The most the visitor has scrolled down so far, 0 to 1. */
  share: number;
  /** The tab is on screen. */
  visible: boolean;
  /** The visitor is typing in a field. */
  typing: boolean;
  /** Another modal is on screen (menu, dialog): never a popup over a popup. */
  modalOpen: boolean;
}

/** Every condition at once; a missed moment is not lost, the page asks again at the next scroll, focus change or when the tab comes back. */
export const popupMayOpen = (moment: PopupMoment): boolean =>
  moment.waited &&
  moment.share >= POPUP_SCROLL_SHARE &&
  moment.visible &&
  !moment.typing &&
  !moment.modalOpen;

/** A field the visitor may be typing in. */
export function isTypingTarget(element: Element | null): boolean {
  if (!element) return false;
  const tag = element.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (element.getAttribute('type') ?? 'text').toLowerCase();
    return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'image', 'file'].includes(
      type,
    );
  }
  return (element as HTMLElement).isContentEditable === true;
}

/** "Do not show again today" (MOTION_SPEC.md 6): by campaign and version, and the visitor's local calendar day. A version prefix keeps the key replaceable. No personal data. */
export const popupHiddenKey = (popup: Pick<PublicPopupResponse, 'id' | 'rowVersion'>) =>
  `ls-popup-hidden:v1:${popup.id}:${popup.rowVersion}`;

/** The visitor's local day as `YYYY-MM-DD`. */
export function localDay(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function hiddenToday(
  storage: Pick<Storage, 'getItem'> | null,
  key: string,
  today: string,
): boolean {
  try {
    return storage?.getItem(key) === today;
  } catch {
    return false;
  }
}

export function hideToday(
  storage: Pick<Storage, 'setItem'> | null,
  key: string,
  today: string,
): void {
  try {
    storage?.setItem(key, today);
  } catch {
    // Blocked or full: the popup may come back on the next visit; never an error.
  }
}
