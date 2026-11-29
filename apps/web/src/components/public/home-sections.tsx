import type { PublicSiteResponse, PublicWhy } from '@lucy-spa/contracts';
import { Band, Icon, Notice, RevealOnce } from '@lucy-spa/ui';
import Link from 'next/link';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { fill } from '../../lib/fill';
import {
  cardPrice,
  directionsUrl,
  hoursHeadline,
  serviceHref,
  telHref,
  type HomeGroup,
} from '../../lib/public-site-core';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { ReloadButton } from './reload-button';

/** A section that could not be read: a notice with a way to try again; the rest of the page still renders. */
export function LoadNotice({ locale, section }: { locale: Locale; section: string }) {
  const text = getSiteText(locale).home;
  return (
    <div className="ls-page-notice">
      <Notice tone="warning">{fill(text.loadError, { section })}</Notice>
      <div className="ls-site-actions">
        <ReloadButton label={text.reload} />
      </div>
    </div>
  );
}

/**
 * The contact block of the home page (Owner, 2026-10-29, DESIGN.md 18.5.1 "Contact block"; it replaces the shop band of the 01-home PNG with its line "Một tiệm nhỏ, dành thời gian cho bạn.", its photo and its
 * "Ghé Lucy Spa" button, and it sits right under the pair of cards, before "Một số dịch vụ"): one white block with 24 px corners and three columns in a fixed order, address, opening hours, phone. Each is a main line
 * in semibold and a secondary line in regular with an icon: the address and "Chỉ đường" (the Owner's map link, a new tab), the headline hours and the days they hold ("Mỗi ngày"), the number (it dials) and "Điện thoại". The
 * words are the shop profile's own (Admin > Website > Shop info): nothing here is typed in. The order is the block's, not the admin list's: each of the three is drawn only when the Owner kept it on in the facts, so a hidden
 * one is not drawn; a custom line of the facts (not drawn here, the design has three places) stays on the contact page. Nothing at all when none of the three can be drawn. The block is a size container: three columns
 * from 52 rem of its own width, a row for each item from 36 rem, stacked below it, so a tablet is laid out by the room it has and not by a window width. It is not a button and does not lift; only the two links answer.
 */
export function ContactBand({ locale, site }: { locale: Locale; site: PublicSiteResponse }) {
  const text = getSiteText(locale);
  const home = text.home;
  const kept = new Set(site.facts.map((fact) => fact.kind));
  const headline = hoursHeadline(site.hours, locale, home.closed);
  const items = [
    kept.has('ADDRESS') && site.address ? (
      <li key="address" className="ls-contact-item" data-fact="address">
        <p className="ls-contact-main">{site.address}</p>
        <a
          className="ls-contact-sub ls-visit-fact-link"
          href={directionsUrl(site)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${home.directions} (${text.infoPage.newTab})`}
        >
          <Icon name="map-pin" size={18} aria-hidden="true" />
          <span>{home.directions}</span>
        </a>
      </li>
    ) : null,
    kept.has('HOURS') && headline ? (
      <li key="hours" className="ls-contact-item" data-fact="hours">
        <p className="ls-contact-main">{headline.value}</p>
        <p className="ls-contact-sub">
          <Icon name="clock" size={18} aria-hidden="true" />
          <span>{headline.label}</span>
        </p>
      </li>
    ) : null,
    kept.has('HOTLINE') && site.hotline ? (
      <li key="hotline" className="ls-contact-item" data-fact="hotline">
        <a className="ls-contact-main ls-visit-fact-tel" href={telHref(site)} translate="no">
          {site.hotline}
        </a>
        <p className="ls-contact-sub">
          <Icon name="phone" size={18} aria-hidden="true" />
          <span>{home.hotline}</span>
        </p>
      </li>
    ) : null,
  ].filter((item) => item !== null);
  if (items.length === 0) return null;
  return (
    <Band tone="page" label={home.factsLabel} className="ls-band-contact">
      <RevealOnce>
        <div className="ls-contact-block">
          <ul className="ls-contact-list">{items}</ul>
        </div>
      </RevealOnce>
    </Band>
  );
}

/**
 * The price list (DESIGN.md 9.1, item 3): one column for each of the first groups in the Owner's order, with the Owner's short
 * description when there is one, and the group's first services as name and price. Each row is one link to the service; its hover is
 * the neutral grey step inside the row's own box (B5: never black, nothing drawn outside the column).
 */
export function TopServices({ locale, columns }: { locale: Locale; columns: HomeGroup[] }) {
  return (
    <div className="ls-home-top">
      {columns.map(({ group, description }) => (
        <section key={group.code} className="ls-home-top-col" aria-labelledby={`top-${group.code}`}>
          <h3 className="ls-home-top-title" id={`top-${group.code}`}>
            {group.name}
          </h3>
          {description ? <p className="ls-home-top-desc">{description}</p> : null}
          <ul className="ls-home-top-list">
            {group.services.map((service) => (
              <li key={service.code}>
                <Link
                  className="ls-home-top-row"
                  href={serviceHref(locale, service.code)}
                  transitionTypes={NAV_TRANSITION}
                >
                  <span className="ls-home-top-name">{service.name}</span>
                  <span className="ls-home-top-price">{cardPrice(service, locale)}</span>
                  <Icon name="chevron-right" size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * The optional "why choose us" cards, written by the Owner in Shop info: an icon, a heading and a short description on the card step
 * (no border, no shadow). Drawn only when the page has a section.
 */
export function WhyCards({ why }: { why: PublicWhy }) {
  return (
    <ul className="ls-home-why">
      {why.cards.map((card, index) => (
        <li key={`${card.heading}-${index}`}>
          <article className="ls-home-why-card">
            <Icon name={card.icon} size={24} aria-hidden="true" />
            <h3 className="ls-home-why-title">{card.heading}</h3>
            <p className="ls-home-why-text">{card.description}</p>
          </article>
        </li>
      ))}
    </ul>
  );
}
