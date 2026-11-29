import {
  ANNOUNCEMENT_LIMITS,
  type WebsiteAnnouncementInput,
  type WebsiteAnnouncementResponse,
  type WebsiteAnnouncementSettings,
} from '@lucy-spa/contracts';
import type { Locale } from '../../i18n/locales';
import { ApiError } from '../api/client';
import { validPopupUrl } from '../popup-core';

/**
 * The announcement bar above the customer header, admin side (Owner, 2026-10-21). The server is authoritative for every rule; these helpers only save
 * a round trip and shape the form. A message is plain text in Vietnamese and/or English (80 characters), with an optional link (its own label in both
 * languages, an internal path or an https address). The bar as a whole has an on/off switch and the seconds between two messages (3 to 30).
 */

export const ANNOUNCEMENT_PAGE_LIMIT = ANNOUNCEMENT_LIMITS.maxItems;

// ------------------------------------------------------------------ form

export interface AnnouncementForm {
  textVi: string;
  textEn: string;
  linkLabelVi: string;
  linkLabelEn: string;
  linkUrl: string;
  isEnabled: boolean;
}

/** A new message is OFF until the Owner turns it on (like every new piece of website content). */
export const emptyAnnouncementForm = (): AnnouncementForm => ({
  textVi: '',
  textEn: '',
  linkLabelVi: '',
  linkLabelEn: '',
  linkUrl: '',
  isEnabled: false,
});

export const formOfAnnouncement = (item: WebsiteAnnouncementResponse): AnnouncementForm => ({
  textVi: item.textVi ?? '',
  textEn: item.textEn ?? '',
  linkLabelVi: item.linkLabelVi ?? '',
  linkLabelEn: item.linkLabelEn ?? '',
  linkUrl: item.linkUrl ?? '',
  isEnabled: item.isEnabled,
});

const text = (value: string): string | null => {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return trimmed === '' ? null : trimmed;
};
const length = (value: string) => [...value.trim()].length;

export type AnnouncementProblem =
  | 'text'
  | 'textVi'
  | 'textEn'
  | 'markupVi'
  | 'markupEn'
  | 'linkLabelVi'
  | 'linkLabelEn'
  | 'linkLabel'
  | 'linkUrl';

/** The form field a problem belongs to (the first invalid control to focus). */
export const problemField = (problem: AnnouncementProblem): keyof AnnouncementForm => {
  switch (problem) {
    case 'text':
    case 'markupVi':
      return 'textVi';
    case 'markupEn':
      return 'textEn';
    case 'linkLabel':
      return 'linkLabelVi';
    default:
      return problem;
  }
};

const MARKUP = /[<>]/;

/** The request for the API, or the first problem found (so the form can say what to fix). */
export function announcementInputOf(
  form: AnnouncementForm,
): { body: WebsiteAnnouncementInput } | { problem: AnnouncementProblem } {
  const { text: textMax, linkLabel: labelMax } = ANNOUNCEMENT_LIMITS;
  if (text(form.textVi) === null && text(form.textEn) === null) return { problem: 'text' };
  if (length(form.textVi) > textMax) return { problem: 'textVi' };
  if (length(form.textEn) > textMax) return { problem: 'textEn' };
  if (MARKUP.test(form.textVi)) return { problem: 'markupVi' };
  if (MARKUP.test(form.textEn)) return { problem: 'markupEn' };
  if (length(form.linkLabelVi) > labelMax || MARKUP.test(form.linkLabelVi)) {
    return { problem: 'linkLabelVi' };
  }
  if (length(form.linkLabelEn) > labelMax || MARKUP.test(form.linkLabelEn)) {
    return { problem: 'linkLabelEn' };
  }
  const url = form.linkUrl.trim() === '' ? null : form.linkUrl.trim();
  const hasLabel = text(form.linkLabelVi) !== null || text(form.linkLabelEn) !== null;
  if (url !== null && !validPopupUrl(url)) return { problem: 'linkUrl' };
  if (url !== null && !hasLabel) return { problem: 'linkLabel' };
  if (url === null && hasLabel) return { problem: 'linkUrl' };
  return {
    body: {
      textVi: text(form.textVi),
      textEn: text(form.textEn),
      linkUrl: url,
      linkLabelVi: text(form.linkLabelVi),
      linkLabelEn: text(form.linkLabelEn),
      isEnabled: form.isEnabled,
    },
  };
}

export const announcementFormChanged = (a: AnnouncementForm, b: AnnouncementForm): boolean =>
  JSON.stringify(a) !== JSON.stringify(b);

// ------------------------------------------------------------------ preview

export interface AnnouncementPreview {
  text: string;
  linkLabel: string | null;
}

/**
 * What the customer bar will draw for a message in one language: the language wins and the other fills in (the API's rule), and a link shows only with
 * its label and a safe address. `null` when the form has no words yet (nothing to preview).
 */
export function announcementPreview(
  form: Pick<AnnouncementForm, 'textVi' | 'textEn' | 'linkLabelVi' | 'linkLabelEn' | 'linkUrl'>,
  locale: Locale,
): AnnouncementPreview | null {
  const pick = (vi: string, en: string) => {
    const first = locale === 'vi' ? text(vi) : text(en);
    return first ?? (locale === 'vi' ? text(en) : text(vi));
  };
  const words = pick(form.textVi, form.textEn);
  if (words === null) return null;
  const url = form.linkUrl.trim();
  const label = pick(form.linkLabelVi, form.linkLabelEn);
  const link = url !== '' && label !== null && validPopupUrl(url);
  return { text: words, linkLabel: link ? label : null };
}

// ------------------------------------------------------------------ settings

export interface SettingsForm {
  enabled: boolean;
  /** Typed text of the number box; validated on save. */
  interval: string;
}

export const formOfSettings = (settings: WebsiteAnnouncementSettings): SettingsForm => ({
  enabled: settings.enabled,
  interval: String(settings.intervalSeconds),
});

/** The seconds typed in the box, or null when it is not a whole number in the admin range (3 to 30). */
export function intervalOf(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d{1,2}$/.test(trimmed)) return null;
  const seconds = Number(trimmed);
  return seconds >= ANNOUNCEMENT_LIMITS.intervalMin && seconds <= ANNOUNCEMENT_LIMITS.intervalMax
    ? seconds
    : null;
}

export const settingsChanged = (a: SettingsForm, b: SettingsForm): boolean =>
  a.enabled !== b.enabled || a.interval.trim() !== b.interval.trim();

// ------------------------------------------------------------------ list

/** The name a message goes by in lists, toasts and warnings: its text in the viewer's language, the other as a fallback. */
export function announcementName(
  item: Pick<WebsiteAnnouncementResponse, 'textVi' | 'textEn'>,
  locale: Locale,
  fallback: string,
): string {
  return (
    (locale === 'vi' ? (item.textVi ?? item.textEn) : (item.textEn ?? item.textVi)) ?? fallback
  );
}

/** How many messages the bar draws right now: enabled ones, and none at all while the whole bar is off. */
export const shownCount = (
  items: readonly Pick<WebsiteAnnouncementResponse, 'isEnabled'>[],
  barEnabled: boolean,
): number => (barEnabled ? items.filter((item) => item.isEnabled).length : 0);

export const announcementLimitRefused = (error: unknown): boolean =>
  error instanceof ApiError && error.code === 'ANNOUNCEMENT_LIMIT';
