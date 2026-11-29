import { parseRichText, type PublicAccountPerks } from '@lucy-spa/contracts';
import { Accordion, Band, RevealOnce } from '@lucy-spa/ui';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { RichBlocks } from './rich-text';

/**
 * The accordion section that closes a page: the account section ("Tiện ích tài khoản Lucy Spa", the HOME page's alone since 2026-11-01) and the cosmetics list's questions. The kit accordion of the services FAQ (a white row each, the title at the start, a burgundy plus that turns into a minus; one row open at a time, the panel grows to
 * the height of its text, a closed panel is inert, the hover is one pale-pink frame round the whole row). Since 2026-10-31 it is CONTENT the Owner manages (Admin > Website > Shop info): the title, every row's title and text in
 * both languages, the order and which rows and which section are on. The two sections draw this one component, so their look can never differ. The text of a row is the page text's markup: its links are real links of their own inside the panel (the contact link is `[words](/{locale}/contact)`),
 * checked again here by the same parser that checked them on save. The caller passes the section only when it holds a complete row in the visitor's language. The band takes the rhythm of the closing section of the
 * services list (CSS `ls-band-close`: 28 px from the content above to the title, nothing below; the banner after it owns the 65 px), never the rows' own gap, and draws nothing when it has no row (no wrapper, no spacer).
 */
export function AccountPerks({
  locale,
  perks,
  id,
  rowPrefix = 'perk',
}: {
  locale: Locale;
  /** A title and rows. */
  perks: Pick<PublicAccountPerks, 'title' | 'items'>;
  /** The id of the heading, unique on the page (the section is labelled by it). */
  id: string;
  /** The start of every row's id, so two sections of one page never share one (the account section "perk", the cosmetics questions "faq"). */
  rowPrefix?: 'perk' | 'faq';
}) {
  const newTabLabel = getSiteText(locale).infoPage.newTab;
  const items = perks.items.flatMap((item) => {
    const parsed = parseRichText(item.body);
    return parsed.ok
      ? [
          {
            id: `${rowPrefix}-${item.id}`,
            title: item.title,
            content: (
              <div className="ls-sl-faq-answer">
                <RichBlocks blocks={parsed.blocks} locale={locale} newTabLabel={newTabLabel} />
              </div>
            ),
          },
        ]
      : [];
  });
  if (items.length === 0) return null;
  return (
    <Band tone="page" labelledBy={id} className="ls-band-close">
      <RevealOnce>
        <div className="ls-sl-faq ls-hm-perks" data-layout="all">
          <h2 className="ls-sl-faq-title" id={id}>
            {perks.title}
          </h2>
          <Accordion marker="plus" animate headingLevel={3} items={items} />
        </div>
      </RevealOnce>
    </Band>
  );
}
