import type {
  PublicServiceDetailResponse,
  PublicServiceGroup,
  PublicServicesResponse,
  PublicService,
  PublicSiteResponse,
} from '@lucy-spa/contracts';
import {
  Accordion,
  Band,
  buttonClass,
  EmptyState,
  Icon,
  ImageFrame,
  PublicMain,
  RevealGroup,
  VisuallyHidden,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { BookingLink } from './booking-link';
import type { CSSProperties } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { GROUP_TRANSITION, NAV_TRANSITION } from '../../lib/nav-transition';
import { frameImage } from '../../lib/public-image';
import {
  bookServiceSearch,
  cardPrice,
  serviceEstimate,
  serviceGroupHref,
  serviceHref,
  servicePrice,
} from '../../lib/public-site-core';
import {
  GROUP_BANNER_FOCUS,
  groupPicture,
  overviewCodes,
  servicePicture,
  stripPicture,
} from '../../lib/service-pictures';
import {
  cardDescription,
  heroLine,
  introLine,
  NUMBERED_GROUPS,
  tileLine,
} from '../../lib/services-copy';
import { buildServicesFaq, visibleFaq } from '../../lib/services-faq';
import { HERO_SIZES, preloadPlan, TILE_SIZES } from '../../lib/services-preload';
import { Breadcrumb } from './breadcrumb';
import { ChipRail } from './chip-rail';
import { LoadNotice } from './home-sections';
import { PhotoSlot } from './photo-slot';
import { PicturePreload } from './picture-preload';
import { HeroBook } from './hero-book';
import { ServiceCard } from './service-card';
import { ServicesFaq } from './services-faq';
import { ServicesList, type ServiceListGroup } from './services-list';
import { SharedPhoto } from './shared-photo';

/** The head of the list (the Owner's demo, 2026-10-23): the small label, the page's one h1 and its sentence, centred. */
function ServicesIntro({ locale }: { locale: Locale }) {
  const text = getSiteText(locale);
  return (
    <div className="ls-sl-intro">
      <p className="ls-sl-eyebrow ls-enter">{text.services.eyebrow}</p>
      <h1
        className="ls-sl-h1 ls-enter"
        id="services-title"
        style={{ '--ls-enter-index': 1 } as CSSProperties}
      >
        {text.services.heading}
      </h1>
      <p className="ls-sl-lead ls-enter" style={{ '--ls-enter-index': 2 } as CSSProperties}>
        {text.services.intro}
      </p>
      {/* The booking entry of the page (Owner, 2026-11-02): under the sentence, before the tabs and the search; the header has no such button. */}
      <HeroBook locale={locale} index={3} />
    </div>
  );
}

/**
 * "Tất cả" opens with one tile for each group (Owner's demo, 2026-10-24): the group's picture (the Owner's, else the bundled one of that exact group
 * code) with the words on it: a line (the Owner's sentence, else a draft in the review build) and the name small in capitals. A tile is a link to that
 * group's page (the same address as the group's chip), named by the group. Four across from 29.3 rem of room, two by two below; the head-wash panorama is
 * cropped to keep the guest and the hands (`data-focus`).
 */
function GroupTiles({
  locale,
  groups,
  tagOf,
}: {
  locale: Locale;
  groups: readonly PublicServiceGroup[];
  /** The line over a group's tile (the Owner's sentence, else a draft in the review build), or null. */
  tagOf: (group: PublicServiceGroup) => string | null;
}) {
  const text = getSiteText(locale);
  // The four tiles share their rows (2026-10-24): the sentence's area is as tall as the tallest sentence needs at that width, and so is the name's row, so the first lines, the names and
  // the arrows stand on the same lines whatever one tile's words do. Which text is the tallest depends on the width (the longest string is not always the one with most lines), so every
  // sentence and every name of the four rides on each tile as an invisible, aria-hidden twin in the same grid cell as the real words (visibility hidden: not drawn, not read, not
  // found); the real words are never changed, cut or shrunk.
  const unique = (values: readonly string[]) => [...new Set(values.filter((value) => value))];
  const reserveTags = unique(groups.map((group) => tagOf(group) ?? ''));
  const reserveNames = unique(groups.map((group) => group.name));
  return (
    <section className="ls-sl-tiles" aria-label={text.services.groupsLabel}>
      {groups.map((group, index) => {
        const picture = frameImage(groupPicture(group), TILE_SIZES);
        const tag = tagOf(group);
        return (
          <Link
            key={group.code}
            className="ls-sl-tile"
            href={serviceGroupHref(locale, group.code)}
            aria-label={group.name}
            data-group={group.code}
            data-focus={GROUP_BANNER_FOCUS[group.code]}
            data-picture={picture.src !== null ? 'true' : 'false'}
            transitionTypes={GROUP_TRANSITION}
          >
            {picture.src !== null ? (
              <ImageFrame
                {...picture}
                alt=""
                ratio="4/3"
                holdCommit={false}
                {...(index === 0 ? { fetchPriority: 'high' as const } : {})}
                className="ls-sl-tile-photo"
              />
            ) : null}
            <span className="ls-sl-tile-text">
              <span className="ls-sl-tile-inner">
                {reserveTags.length > 0 ? (
                  <span className="ls-sl-tile-tag">
                    <span>{tag}</span>
                    {reserveTags.map((value) => (
                      <span key={value} className="ls-sl-tile-reserve" aria-hidden="true">
                        {value}
                      </span>
                    ))}
                  </span>
                ) : null}
                <span className="ls-sl-tile-name">
                  <span className="ls-sl-tile-row">
                    <span>{group.name}</span>
                    <Icon name="arrow-right" size={14} aria-hidden="true" />
                  </span>
                  {reserveNames.map((value) => (
                    <span key={value} className="ls-sl-tile-reserve" aria-hidden="true">
                      {value}
                    </span>
                  ))}
                </span>
              </span>
            </span>
          </Link>
        );
      })}
    </section>
  );
}

/** A group's title line on "Tất cả": its name (the h2 the section is named by), the Owner's sentence when there is one, and the link to the whole group. */
function GroupHead({
  locale,
  group,
  tagline,
}: {
  locale: Locale;
  group: PublicServiceGroup;
  tagline: string | null;
}) {
  const text = getSiteText(locale);
  return (
    <div className="ls-sl-group-head">
      <div className="ls-sl-group-title">
        <h2 className="ls-sl-group-name" id={`group-${group.code}`}>
          {group.name}
        </h2>
        {tagline ? <p className="ls-sl-group-tag">{tagline}</p> : null}
      </div>
      <Link
        className="ls-sl-more"
        href={serviceGroupHref(locale, group.code)}
        aria-label={`${text.services.viewAll}: ${group.name}`}
        transitionTypes={GROUP_TRANSITION}
      >
        {text.services.viewAll}
        <Icon name="arrow-right" size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

/**
 * A group's page opens with its hero (Owner's demo, 2026-10-24): one fixed frame with the group's picture beside a white panel holding its name (the h2 the cards
 * are named by) and the sentence when there is one (the Owner's, else a draft in the review build); no count line. The picture is the Owner's, else the bundled banner
 * of that exact group code; with none the panel stands alone.
 */
function GroupHero({ group, tagline }: { group: PublicServiceGroup; tagline: string | null }) {
  const picture = frameImage(groupPicture(group), HERO_SIZES);
  return (
    <div
      className="ls-sl-hero"
      data-group={group.code}
      data-focus={GROUP_BANNER_FOCUS[group.code]}
      data-picture={picture.src !== null ? 'true' : 'false'}
    >
      {picture.src !== null ? (
        <div className="ls-sl-hero-pic">
          <ImageFrame
            {...picture}
            alt=""
            ratio="3/2"
            holdCommit={false}
            fetchPriority="high"
            className="ls-sl-hero-photo"
          />
        </div>
      ) : null}
      <div className="ls-sl-hero-text">
        <h2 className="ls-sl-group-name" id={`group-${group.code}`}>
          {group.name}
        </h2>
        {tagline ? <p className="ls-sl-group-tag">{tagline}</p> : null}
      </div>
    </div>
  );
}

/** The strip at the foot of the list (towel, leaves and a ceramic bottle; an illustration, never the shop): the booking band's words and its one link into the booking flow. */
function ServicesStrip({ locale }: { locale: Locale }) {
  const text = getSiteText(locale);
  const picture = frameImage(stripPicture(), '(min-width: 1024px) 1200px, 100vw');
  return (
    <Band tone="page" labelledBy="services-strip-title" className="ls-sl-strip-band">
      <div className="ls-sl-strip" data-picture={picture.src !== null ? 'true' : 'false'}>
        {picture.src !== null ? (
          <ImageFrame
            {...picture}
            alt=""
            ratio="16/9"
            holdCommit={false}
            loading="lazy"
            className="ls-sl-strip-photo"
          />
        ) : null}
        <div className="ls-sl-strip-text">
          <h2 className="ls-sl-strip-title" id="services-strip-title">
            {text.services.ctaTitle}
          </h2>
          <p className="ls-sl-strip-lead">{text.services.ctaLead}</p>
          <BookingLink locale={locale} className={buttonClass('primary', 'lg', 'ls-cta-sheen')}>
            {text.services.book}
          </BookingLink>
        </div>
      </div>
    </Band>
  );
}

/**
 * The service list (Owner's demo and picture set, 2026-10-23; DESIGN.md 18.5.1, which replaces the price table of the 02-services PNG pair): the head
 * with the search and the group chips (links, so it works without scripts and can be shared; "Tất cả" first and showing every group, a group's chip
 * showing only that group), then "Tất cả": the four group tiles and a few cards of each group with a link to the whole group; or a group's page: its
 * hero, all its cards and the questions; then the strip with the booking link. The cards are drawn here, on the server; the client list
 * only filters them by the search.
 */
export function ServicesView({
  locale,
  data,
  group,
  site = null,
  proposals = false,
}: {
  locale: Locale;
  data: PublicServicesResponse | null;
  /** The chosen group code, or '' for all. */
  group: string;
  /** The shop profile, for the Owner's description of each group; null while it could not be read (the tiles and heroes then have no sentence). */
  site?:
    | (Pick<PublicSiteResponse, 'featuredGroups'> &
        Partial<Pick<PublicSiteResponse, 'hours' | 'address' | 'hotline'>>)
    | null;
  /** The local review switch: draw the drafts that have no source yet (the questions, the group sentences, the card descriptions); never on a live site (lib/services-faq.ts, lib/services-copy.ts). */
  proposals?: boolean;
}) {
  const text = getSiteText(locale);
  // The drafts are Vietnamese: the English page never shows one (the questions are gated the same way in lib/services-faq.ts).
  const drafts = proposals && locale === 'vi';
  const base = `/${locale}/services`;
  if (data === null || data.groups.length === 0) {
    return (
      <PublicMain>
        <Band tone="page" labelledBy="services-title" className="ls-sl-head">
          <ServicesIntro locale={locale} />
        </Band>
        <Band tone="page" className="ls-sl-body">
          {data === null ? (
            <LoadNotice locale={locale} section={text.home.sectionServices} />
          ) : (
            <EmptyState
              icon="info"
              title={text.services.emptyTitle}
              action={
                <Link
                  className={buttonClass('secondary')}
                  href={`/${locale}/contact`}
                  transitionTypes={NAV_TRANSITION}
                >
                  {text.contactPage.title}
                </Link>
              }
            >
              {text.services.empty}
            </EmptyState>
          )}
        </Band>
      </PublicMain>
    );
  }
  const taglineOf = (code: string) =>
    site?.featuredGroups.find((entry) => entry.code === code)?.description ?? null;
  const chosen = group === '' ? null : (data.groups.find((entry) => entry.code === group) ?? null);
  const groups: ServiceListGroup[] = data.groups
    .filter((entry) => chosen === null || entry.code === chosen.code)
    .map((entry) => ({
      code: entry.code,
      name: entry.name,
      head:
        chosen === null ? (
          <GroupHead
            locale={locale}
            group={entry}
            tagline={introLine(entry, taglineOf(entry.code), drafts)}
          />
        ) : null,
      featured: overviewCodes(entry.services.map((service) => service.code)),
      items: entry.services.map((service, index) => {
        const description = cardDescription(service, drafts);
        return {
          code: service.code,
          text: `${service.name} ${description ?? ''}`,
          card: (
            <ServiceCard
              locale={locale}
              service={service}
              group={entry}
              description={description}
              number={chosen !== null && NUMBERED_GROUPS.includes(entry.code) ? index + 1 : null}
            />
          ),
        };
      }),
    }));
  const chip = (key: string, label: string, href: string, current: boolean) => (
    // The whole next view is fetched ahead (`prefetch`), so a choice swaps the content at once from what is already here instead of waiting for the server after the press.
    <Link
      key={key}
      href={href}
      prefetch
      transitionTypes={GROUP_TRANSITION}
      aria-current={current ? 'true' : undefined}
    >
      <span className="ls-chip-label">{label}</span>
    </Link>
  );
  return (
    <PublicMain>
      <ServicesList
        locale={locale}
        groups={groups}
        intro={<ServicesIntro locale={locale} />}
        overview={
          chosen === null ? (
            <GroupTiles
              locale={locale}
              groups={data.groups}
              tagOf={(entry) => tileLine(entry, taglineOf(entry.code), drafts)}
            />
          ) : null
        }
        hero={
          chosen !== null ? (
            <GroupHero group={chosen} tagline={heroLine(chosen, taglineOf(chosen.code), drafts)} />
          ) : null
        }
        faq={
          <ServicesFaq
            key={group === '' ? 'all' : group}
            locale={locale}
            layout={chosen === null ? 'all' : 'group'}
            drafts={drafts}
            entries={visibleFaq(
              buildServicesFaq({
                locale,
                groups: data.groups,
                group: chosen === null ? '' : chosen.code,
                site,
                text: {
                  perNailNote: text.services.perNailNote,
                  closed: text.home.closed,
                  policyLink: text.services.faqPolicyLink,
                },
              }),
              proposals,
            )}
          />
        }
        chips={
          <ChipRail
            label={text.services.groupsLabel}
            previous={text.home.scrollPrevious}
            next={text.home.scrollNext}
          >
            {chip('all', text.services.all, base, group === '')}
            {data.groups.map((entry) =>
              chip(
                entry.code,
                entry.name,
                `${base}?group=${encodeURIComponent(entry.code)}`,
                group === entry.code,
              ),
            )}
          </ChipRail>
        }
      />
      <PicturePreload
        plan={preloadPlan(data.groups)}
        current={chosen === null ? '' : chosen.code}
      />
      <ServicesStrip locale={locale} />
    </PublicMain>
  );
}

/** One related service (03-service-detail PNG pair): the Owner's picture when there is one, the name, the time, the price and a round arrow; the whole card opens the service. */
function RelatedService({
  locale,
  service,
  group,
}: {
  locale: Locale;
  service: PublicService;
  group: Pick<PublicServiceGroup, 'code' | 'name'>;
}) {
  const text = getSiteText(locale).services;
  const picture = frameImage(servicePicture(service, group), '(min-width: 1024px) 280px, 50vw');
  return (
    <li className="ls-sd-rel" data-reveal-item="">
      <article className="ls-sd-rel-card" data-picture={picture.src !== null ? 'true' : 'false'}>
        {picture.src !== null ? (
          <ImageFrame
            {...picture}
            alt=""
            ratio="16/9"
            holdCommit={false}
            loading="lazy"
            className="ls-sd-rel-photo"
          />
        ) : null}
        <div className="ls-sd-rel-body">
          <h3 className="ls-sd-rel-name">
            <Link href={serviceHref(locale, service.code)} transitionTypes={NAV_TRANSITION}>
              {service.name}
            </Link>
          </h3>
          <p className="ls-sd-rel-meta">
            <span className="ls-sd-rel-time">
              <Icon name="clock" size={16} aria-hidden="true" />
              <VisuallyHidden>{text.estimate}: </VisuallyHidden>
              {serviceEstimate(service, locale)}
            </span>
            <span className="ls-sd-rel-price">
              <VisuallyHidden>{text.price}: </VisuallyHidden>
              {cardPrice(service, locale)}
            </span>
          </p>
          <span className="ls-sd-rel-go" aria-hidden="true">
            <Icon name="chevron-right" size={16} />
          </span>
        </div>
      </article>
    </li>
  );
}

/** A related row shows four; the rest of the group is one link away ("Xem tất cả dịch vụ"). */
const RELATED_SHOWN = 4;

/**
 * One service on its own page (03-service-detail PNG pair, DESIGN.md 18): the path above, a split hero with the photo on the left (it
 * arrives from the list row when the Owner chose one: the page's one moment; with none, the group's unbranded illustration, else the flat
 * placeholder) and, on the right, the name, the time, the price and the one "Đặt lịch" primary with the price note under it; then the Owner's
 * description and the optional bands the Owner fills in the service form (what is included, the steps, the FAQ: each is drawn only when it has
 * content), side by side from a desktop; then the other services of the group. No block is drawn for content the shop has not written.
 */
export function ServiceDetailView({
  locale,
  detail,
}: {
  locale: Locale;
  detail: PublicServiceDetailResponse | null;
}) {
  const text = getSiteText(locale);
  const crumbs = (name: string | null) => [
    { label: text.nav.home, href: `/${locale}` },
    ...(name === null
      ? [{ label: text.nav.services }]
      : [{ label: text.nav.services, href: `/${locale}/services` }, { label: name }]),
  ];
  if (detail === null) {
    return (
      <PublicMain>
        <Band tone="page" labelledBy="service-title" className="ls-sd-hero">
          <Breadcrumb label={text.breadcrumb} crumbs={crumbs(null)} />
          <h1 className="ls-sd-title" id="service-title">
            {text.services.title}
          </h1>
        </Band>
        <Band tone="page">
          <LoadNotice locale={locale} section={text.home.sectionServices} />
        </Band>
      </PublicMain>
    );
  }
  const { service, related, content, group } = detail;
  const book = bookServiceSearch(service.code);
  const photo = servicePicture(service, group);
  const hasInfo =
    Boolean(service.description) ||
    content.included.length > 0 ||
    content.steps.length > 0 ||
    content.faq.length > 0;
  const shownRelated = related.slice(0, RELATED_SHOWN);
  return (
    <PublicMain>
      <Band tone="page" labelledBy="service-title" className="ls-sd-hero">
        <Breadcrumb label={text.breadcrumb} crumbs={crumbs(service.name)} />
        <div className="ls-sd-grid">
          <SharedPhoto name={`ls-photo-svc-${service.code}`}>
            <PhotoSlot className="ls-sd-slot" image={photo} bare priority />
          </SharedPhoto>
          <div className="ls-sd-copy ls-enter" style={{ '--ls-enter-index': 1 } as CSSProperties}>
            <p className="ls-sd-kicker">{text.nav.services}</p>
            <h1 className="ls-sd-title" id="service-title">
              {service.name}
            </h1>
            <dl className="ls-sd-facts">
              <div className="ls-sd-fact">
                <Icon name="clock" size={24} aria-hidden="true" />
                <div>
                  <dt>{text.services.durationLabel}</dt>
                  <dd>{serviceEstimate(service, locale)}</dd>
                </div>
              </div>
              <div className="ls-sd-fact">
                <Icon name="wallet" size={24} aria-hidden="true" />
                <div>
                  <dt>{text.services.priceLabel}</dt>
                  <dd>{servicePrice(service, locale)}</dd>
                </div>
              </div>
            </dl>
            <div className="ls-sd-book" data-book-cta="hero">
              <BookingLink
                locale={locale}
                search={book}
                className={buttonClass('primary', 'lg', 'ls-cta-sheen')}
              >
                <Icon name="calendar" size={20} aria-hidden="true" />
                {text.services.book}
              </BookingLink>
            </div>
            <p className="ls-sd-note">
              {service.pricingUnit === 'PER_NAIL'
                ? text.services.perNailNote
                : text.services.priceNote}
            </p>
          </div>
        </div>
      </Band>
      {hasInfo ? (
        <Band tone="page" label={text.services.infoTitle} className="ls-sd-info">
          <div className="ls-sd-info-grid">
            {service.description ? (
              <section className="ls-sd-block" aria-labelledby="info-title">
                <h2 className="ls-sd-h2" id="info-title">
                  {text.services.infoTitle}
                </h2>
                <p className="ls-sd-desc">{service.description}</p>
              </section>
            ) : null}
            {content.included.length > 0 || content.steps.length > 0 ? (
              <div className="ls-sd-block">
                {content.included.length > 0 ? (
                  <section aria-labelledby="included-title">
                    <h2 className="ls-sd-h2" id="included-title">
                      {text.services.included}
                    </h2>
                    <ul className="ls-sd-list">
                      {content.included.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {content.steps.length > 0 ? (
                  <section aria-labelledby="steps-title">
                    <h2 className="ls-sd-h2" id="steps-title">
                      {text.services.steps}
                    </h2>
                    {/* A real sequence, so the steps are numbered (the numbers do work here). */}
                    <ol className="ls-sd-steps">
                      {content.steps.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ol>
                  </section>
                ) : null}
              </div>
            ) : null}
            {content.faq.length > 0 ? (
              <section className="ls-sd-block" aria-labelledby="faq-title">
                <h2 className="ls-sd-h2" id="faq-title">
                  {text.services.faq}
                </h2>
                <Accordion
                  animate
                  headingLevel={3}
                  items={content.faq.map((entry, index) => ({
                    id: `faq-${index}`,
                    title: entry.question,
                    content: <p className="ls-sd-answer">{entry.answer}</p>,
                  }))}
                />
              </section>
            ) : null}
          </div>
        </Band>
      ) : null}
      {shownRelated.length > 0 ? (
        <Band tone="page" labelledBy="related-title" className="ls-sd-related">
          <div className="ls-sd-related-head">
            <h2 className="ls-sd-h2" id="related-title">
              {text.services.related}
            </h2>
            <Link
              className="ls-sd-all"
              href={serviceGroupHref(locale, group.code)}
              transitionTypes={NAV_TRANSITION}
            >
              {text.services.viewAll}
              <Icon name="arrow-right" size={16} aria-hidden="true" />
            </Link>
          </div>
          <RevealGroup>
            <ul className="ls-sd-rel-grid" data-count={shownRelated.length}>
              {shownRelated.map((entry) => (
                <RelatedService key={entry.code} locale={locale} service={entry} group={group} />
              ))}
            </ul>
          </RevealGroup>
        </Band>
      ) : null}
    </PublicMain>
  );
}
