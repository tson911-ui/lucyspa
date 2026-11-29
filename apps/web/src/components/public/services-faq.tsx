import { Accordion } from '@lucy-spa/ui';
import Link from 'next/link';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import type { FaqBlock, FaqEntry } from '../../lib/services-faq';

/** One answer: paragraphs, bullet lines and the link to the policy page that an answer quotes. Nothing here is a heading, so the answer stays inside its row. */
function FaqAnswer({ blocks }: { blocks: readonly FaqBlock[] }) {
  return (
    <div className="ls-sl-faq-answer">
      {blocks.map((block, index) => {
        if ('p' in block) return <p key={index}>{block.p}</p>;
        if ('ul' in block) {
          return (
            <ul key={index} className="ls-sl-faq-list">
              {block.ul.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index}>
            <Link
              className="ls-sl-faq-link"
              href={block.link.href}
              transitionTypes={NAV_TRANSITION}
            >
              {block.link.label}
            </Link>
          </p>
        );
      })}
    </div>
  );
}

/** The heading of a group's questions in the demo ("Những điều bạn có thể quan tâm."): a draft, drawn only in the review build (lib/services-copy.ts). */
const GROUP_FAQ_HEADING_DRAFT = 'Những điều bạn có thể quan tâm.';

/**
 * The questions at the foot of a group's page and of "Tất cả" (Owner, 2026-10-24; the demo's two layouts): the kit accordion (one row open at a time, the panel grows to the
 * height of its real text, a closed panel is inert so it takes no focus). "Tất cả" is left-aligned under the plain title; a group's page is centred under a small label and the draft heading
 * (without drafts: the plain title alone). The set of questions is chosen on the server for the chosen group and handed in; the section is keyed by the group by the caller, so a change of
 * group starts with every row closed. Nothing is drawn without questions.
 */
export function ServicesFaq({
  locale,
  entries,
  layout,
  drafts = false,
}: {
  locale: Locale;
  entries: readonly FaqEntry[];
  layout: 'all' | 'group';
  /** The review switch: the group layout then also draws the label and the draft heading. */
  drafts?: boolean;
}) {
  if (entries.length === 0) return null;
  const text = getSiteText(locale);
  const label = layout === 'group' && drafts && locale === 'vi';
  return (
    <section className="ls-sl-faq" data-layout={layout} aria-labelledby="services-faq-title">
      {label ? <span className="ls-sl-faq-eyebrow">{text.services.faq}</span> : null}
      <h2 className="ls-sl-faq-title" id="services-faq-title">
        {label ? GROUP_FAQ_HEADING_DRAFT : text.services.faq}
      </h2>
      <Accordion
        marker="plus"
        animate
        headingLevel={3}
        items={entries.map((entry) => ({
          id: entry.id,
          title: entry.question,
          content: <FaqAnswer blocks={entry.blocks} />,
        }))}
      />
    </section>
  );
}
