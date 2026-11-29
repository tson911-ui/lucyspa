import type { PublicService, PublicServiceGroup } from '@lucy-spa/contracts';
import { Icon, ImageFrame, VisuallyHidden } from '@lucy-spa/ui';
import Link from 'next/link';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { frameImage } from '../../lib/public-image';
import { cardPrice, serviceHref } from '../../lib/public-site-core';
import { servicePicture } from '../../lib/service-pictures';
import { CARD_SIZES } from '../../lib/services-preload';
import { SharedPhoto } from './shared-photo';

/**
 * One service as a card of the list (the Owner's demo, 2026-10-24; DESIGN.md 18.5.1): its picture inset in the white card, a small number where the group is numbered, the name, the
 * description when there is one (the Owner's, else a draft while the local review switch is on: lib/services-copy.ts), then the listed price ("từ" for a per-nail price) at the start and the round
 * arrow at the end. The card shows no time and no booking link, as the demo has none: both are on the service's page, which the whole card opens (the name's link covers it).
 * The picture is the Owner's, else the bundled illustration of that exact service code (no label over it: Owner, 2026-10-24), and it travels to the service page (`SharedPhoto`; the name is
 * unique on the list). A server component: the list only shows or hides finished cards.
 */
export function ServiceCard({
  locale,
  service,
  group,
  description = null,
  number = null,
}: {
  locale: Locale;
  service: PublicService;
  group: Pick<PublicServiceGroup, 'code' | 'name'>;
  /** The sentence under the name, or null for none. */
  description?: string | null;
  /** The card's place in its group when the group is numbered (1-based), else null. */
  number?: number | null;
}) {
  const labels = getSiteText(locale).services;
  const picture = frameImage(servicePicture(service, group), CARD_SIZES);
  const href = serviceHref(locale, service.code);
  return (
    <article className="ls-sc-card" data-picture={picture.src !== null ? 'true' : 'false'}>
      {picture.src !== null ? (
        <div className="ls-sc-pic">
          <SharedPhoto name={`ls-photo-svc-${service.code}`}>
            <ImageFrame
              {...picture}
              alt=""
              ratio="16/9"
              holdCommit={false}
              loading="lazy"
              className="ls-sc-photo"
            />
          </SharedPhoto>
        </div>
      ) : null}
      <div className="ls-sc-copy">
        {number !== null ? (
          <p className="ls-sc-num" aria-hidden="true">
            {String(number).padStart(2, '0')}
          </p>
        ) : null}
        <h3 className="ls-sc-title">
          <Link className="ls-sc-link" href={href} transitionTypes={NAV_TRANSITION}>
            {service.name}
          </Link>
        </h3>
        {description ? <p className="ls-sc-desc">{description}</p> : null}
        <div className="ls-sc-foot">
          <p className="ls-sc-price">
            <VisuallyHidden>{labels.price}: </VisuallyHidden>
            {cardPrice(service, locale)}
          </p>
          <span className="ls-sc-go" aria-hidden="true">
            <Icon name="arrow-right" size={18} />
          </span>
        </div>
      </div>
    </article>
  );
}
