import {
  parseRichText,
  type PublicAccountPerks,
  type PublicCosmeticsFaq,
  type WebsiteAccountPerk,
  type WebsiteAccountPerks,
  type WebsiteCosmeticsFaq,
} from '@lucy-spa/contracts';
import { AuthError } from '../auth/auth.error.js';
import { textField, UUID, type PublicLocale } from './popup.core.js';

/**
 * The account section the customer site draws ("Tiện ích tài khoản Lucy Spa", Owner, 2026-10-31): a title and accordion rows, edited with the shop profile like
 * the facts and the footer blocks (one versioned save, one permission, `MANAGE_WEBSITE_CONTENT`). They live as ONE JSON object on the one-row profile. Since 2026-11-01 the section is drawn on the home page only: a `placement` key that an earlier version stored (HOME, COSMETICS or BOTH) or that a stale form still sends is
 * ignored on read and on save and never rewritten here (no data is migrated), so an old "cosmetics" or "both" choice can no longer put the section on the cosmetics list.
 * A request is checked strictly (the first problem is named `accountPerks`); what is stored is read back tolerantly, so a bad row can never break the public page.
 * Every language is written, never borrowed: a row a visitor sees has its title and its text in the visitor's language, or it is not drawn in that language.
 */
export const PERKS_LIMITS = Object.freeze({
  items: 12,
  title: 80,
  itemTitle: 80,
  body: 600,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The section as it stands before anyone has written one (and for stored data that is not an object): off, no rows. */
export const emptyPerks = (): WebsiteAccountPerks => ({
  visible: false,
  titleVi: '',
  titleEn: '',
  items: [],
});

/**
 * A row's text: the page text's small markup, kept as typed (NFC, plain line ends, trimmed). Only paragraphs and lists are accepted (an accordion row has no headings or tables of its own), every link
 * obeys the website's one link rule (the markup parser refuses the rest), and it is at most 600 characters. A text that is not valid is a validation error naming `accountPerks`.
 */
function bodyField(value: unknown, fail: () => never): string {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'string') return fail();
  const text = value
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
  if (text === '') return '';
  if ([...text].length > PERKS_LIMITS.body) return fail();
  const parsed = parseRichText(text);
  if (!parsed.ok) return fail();
  if (
    parsed.blocks.some((block) => block.type !== 'p' && block.type !== 'ul' && block.type !== 'ol')
  ) {
    return fail();
  }
  return text;
}

/**
 * The two sections of this shape: the account section (the home page's) and the cosmetics list's questions (Owner, 2026-11-01). A request that is refused names the section's own field, `accountPerks` or
 * `cosmeticsFaq`.
 */
type SectionField = 'accountPerks' | 'cosmeticsFaq';

function plain(value: unknown, max: number, fail: () => never, field: SectionField): string {
  try {
    return textField(value, field, max) ?? '';
  } catch {
    return fail();
  }
}

/** The cosmetics questions as they stand before anyone has written them (and for stored data that is not an object): off, no rows. */
export const emptyCosmeticsFaq = (): WebsiteCosmeticsFaq => ({
  visible: false,
  titleVi: '',
  titleEn: '',
  items: [],
});

function perksOf(input: unknown, strict: boolean): WebsiteAccountPerks {
  return sectionOf(input, strict, 'accountPerks');
}

function sectionOf(input: unknown, strict: boolean, field: SectionField): WebsiteAccountPerks {
  const fail = (): never => {
    throw new AuthError('VALIDATION_FAILED', field);
  };
  if (!isRecord(input)) return strict ? fail() : emptyPerks();
  const attempt = (): WebsiteAccountPerks => {
    if (typeof input['visible'] !== 'boolean') return fail();
    const titleVi = plain(input['titleVi'], PERKS_LIMITS.title, fail, field);
    const titleEn = plain(input['titleEn'], PERKS_LIMITS.title, fail, field);
    const rawItems = input['items'];
    if (!Array.isArray(rawItems) || rawItems.length > PERKS_LIMITS.items) return fail();
    const seen = new Set<string>();
    const items: WebsiteAccountPerk[] = [];
    for (const raw of rawItems) {
      if (!isRecord(raw) || typeof raw['visible'] !== 'boolean') return fail();
      const id = typeof raw['id'] === 'string' ? raw['id'].toLowerCase() : '';
      if (!UUID.test(id) || seen.has(id)) return fail();
      seen.add(id);
      const item: WebsiteAccountPerk = {
        id,
        visible: raw['visible'],
        titleVi: plain(raw['titleVi'], PERKS_LIMITS.itemTitle, fail, field),
        titleEn: plain(raw['titleEn'], PERKS_LIMITS.itemTitle, fail, field),
        bodyVi: bodyField(raw['bodyVi'], fail),
        bodyEn: bodyField(raw['bodyEn'], fail),
      };
      // A row the visitors can see is complete in BOTH languages (a hidden row may still be a draft).
      if (
        strict &&
        item.visible &&
        (item.titleVi === '' || item.titleEn === '' || item.bodyVi === '' || item.bodyEn === '')
      ) {
        return fail();
      }
      items.push(item);
    }
    // A section that is on has a title in both languages.
    if (strict && input['visible'] && (titleVi === '' || titleEn === '')) return fail();
    return { visible: input['visible'], titleVi, titleEn, items };
  };
  if (strict) return attempt();
  try {
    return attempt();
  } catch {
    return emptyPerks();
  }
}

/** A request's section: strict. */
export const parseAccountPerks = (raw: unknown): WebsiteAccountPerks => perksOf(raw, true);
/** The stored section: tolerant (a bad value reads as the empty, off section). */
export const readAccountPerks = (stored: unknown): WebsiteAccountPerks => perksOf(stored, false);

/** A request's cosmetics questions: strict (the first problem is named `cosmeticsFaq`). */
export const parseCosmeticsFaq = (raw: unknown): WebsiteCosmeticsFaq =>
  sectionOf(raw, true, 'cosmeticsFaq');
/** The stored cosmetics questions: tolerant (a bad value reads as the empty, off section). */
export const readCosmeticsFaq = (stored: unknown): WebsiteCosmeticsFaq =>
  sectionOf(stored, false, 'cosmeticsFaq');

/**
 * What a visitor gets: the section only while it is on, has a title in the visitor's language and at least one row that is visible and written in that language (title AND text).
 * A row missing the visitor's language is simply not drawn for them; the other language's words are never shown in its place.
 */
export function publicAccountPerks(
  perks: WebsiteAccountPerks,
  locale: PublicLocale,
): PublicAccountPerks | null {
  const title = locale === 'vi' ? perks.titleVi : perks.titleEn;
  if (!perks.visible || title === '') return null;
  const items = perks.items.flatMap((item) => {
    const itemTitle = locale === 'vi' ? item.titleVi : item.titleEn;
    const body = locale === 'vi' ? item.bodyVi : item.bodyEn;
    return item.visible && itemTitle !== '' && body !== ''
      ? [{ id: item.id, title: itemTitle, body }]
      : [];
  });
  return items.length === 0 ? null : { title, items };
}

/** What a visitor gets of the cosmetics questions: the same rule as the account section (on, titled and with a complete row in the visitor's language). */
export const publicCosmeticsFaq = (
  faq: WebsiteCosmeticsFaq,
  locale: PublicLocale,
): PublicCosmeticsFaq | null => publicAccountPerks(faq, locale);
