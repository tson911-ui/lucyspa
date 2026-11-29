import { ANNOUNCEMENT_LIMITS, type PublicAnnouncementsResponse } from '@lucy-spa/contracts';
import type { Locale } from '../i18n/locales';
import { validPopupUrl } from './popup-core';

/**
 * The announcement bar above the header (Owner, 2026-10-21): the messages are written in the Website admin ("Dải thông báo"), never taken from another source.
 * What the page does with the API's answer lives here; the admin's own rules live in `lib/workforce/announcements.ts`.
 */

/** One message of the bar. A link exists only with its label (and a safe address); the text is plain text, drawn as text, never as markup. */
export interface AnnouncementItem {
  key: string;
  text: string;
  linkLabel: string | null;
  href: string | null;
}

export interface AnnouncementBar {
  /** Seconds between two messages. */
  intervalSeconds: number;
  items: AnnouncementItem[];
}

export const NO_ANNOUNCEMENTS: AnnouncementBar = Object.freeze({
  intervalSeconds: ANNOUNCEMENT_LIMITS.intervalDefault,
  items: [],
}) as AnnouncementBar;

/** The public request: anonymous, no cookie; the API answers an empty list when the bar is off. */
export const publicAnnouncementsUrl = (locale: Locale) =>
  `/api/v1/public/website/announcements?locale=${locale}`;

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

/** The seconds between two messages, kept inside the admin's range; anything else is the default. */
export function intervalOf(value: unknown): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= ANNOUNCEMENT_LIMITS.intervalMin &&
    value <= ANNOUNCEMENT_LIMITS.intervalMax
    ? value
    : ANNOUNCEMENT_LIMITS.intervalDefault;
}

/**
 * Narrow an untrusted JSON body to the bar the page may draw; anything else is "no bar". A message without text is dropped, and a link survives only with a label
 * and a safe address (the same rule the server and the database apply), so a bad row can never put an unsafe link on the page.
 */
export function asPublicAnnouncements(value: unknown): AnnouncementBar {
  if (typeof value !== 'object' || value === null) return NO_ANNOUNCEMENTS;
  const body = value as Partial<Record<keyof PublicAnnouncementsResponse, unknown>>;
  const raw = body.items;
  if (!Array.isArray(raw)) return NO_ANNOUNCEMENTS;
  const items: AnnouncementItem[] = [];
  for (const entry of raw as unknown[]) {
    if (typeof entry !== 'object' || entry === null) continue;
    const v = entry as Record<string, unknown>;
    const id = text(v['id']);
    const words = text(v['text']);
    if (id === null || words === null) continue;
    const url = text(v['linkUrl']);
    const label = text(v['linkLabel']);
    const link = url !== null && label !== null && validPopupUrl(url);
    items.push({ key: id, text: words, linkLabel: link ? label : null, href: link ? url : null });
    if (items.length === ANNOUNCEMENT_LIMITS.maxItems) break;
  }
  return { intervalSeconds: intervalOf(body.intervalSeconds), items };
}
