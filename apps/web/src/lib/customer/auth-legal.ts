import type { PublicPageLink } from '@lucy-spa/contracts';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';

/** One legal link of the sign-in and registration forms. */
export interface AuthLegalLink {
  href: string;
  label: string;
}

/** The legal line of the two main auth forms: its accessible name and the links. */
export interface AuthLegal {
  label: string;
  links: AuthLegalLink[];
}

/**
 * The legal links kept inside the sign-in and registration forms once those pages have no footer (Owner, 2026-10-31): the terms page, then the privacy page, only the ones that are published (the footer's own rule and
 * labels, nothing written here). Null when none is published, so nothing is drawn.
 */
export function authLegal(
  locale: Locale,
  pages: readonly PublicPageLink[] | undefined,
): AuthLegal | null {
  const text = getSiteText(locale).footer;
  const links = (['TERMS', 'PRIVACY'] as const).flatMap((role) =>
    (pages ?? [])
      .filter((page) => page.role === role)
      .map((page) => ({
        href: `/${locale}/${page.slug}`,
        label: role === 'TERMS' ? text.legalTerms : text.legalPrivacy,
      })),
  );
  return links.length > 0 ? { label: text.legal, links } : null;
}
