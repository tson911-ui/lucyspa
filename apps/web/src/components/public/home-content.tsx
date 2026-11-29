import { PublicMain, RevealOnce } from '@lucy-spa/ui';
import type { CSSProperties } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { heroProductSlides, heroServiceSlides } from '../../lib/hero-pair-core';
import { homeBrands, homeGroups, type HomeData } from '../../lib/public-site-core';
import { AccountPerks } from './account-perks';
import { ExploreBanner } from './explore-banner';
import { BrandBand } from './brand-band';
import { HeroBook } from './hero-book';
import { HeroPanel } from './hero-panel';
import { HeroPair } from './home-pair';
import { HomeProductRow, HomeServiceRow } from './home-rows';
import { ContactBand } from './home-sections';
import { PromoPopup } from './promo-popup';

/**
 * The public home page's content: the approved v2 design is the layout (DESIGN.md 18.0.4). Services and cosmetics carry equal weight. In order: the intro (the
 * page's one h1 and its sentence), the pair of equal hero cards (pictures the visitor moves with previous and next, a heading, one line and one compact link each), the contact block (address,
 * hours, phone; Owner, 2026-10-29), a row of three services, the brand strip (the Owner's logos in one slow, endless line on a full-width burgundy band) and a row of three cosmetics; the footer is the shared one.
 * Not drawn here, because the PNG has no such block and no business rule needs it on the home page (Owner directive 2026-10-20; DESIGN.md 18.5): the price
 * list, the featured-products row, the offers slider, the "why choose us" cards and the running-offer ribbon. Their data, settings, admin screens and routes
 * are untouched, and their components stay available (`TopServices`, `LazyProductRow`, `HomeSlider`, `WhyCards`, `HomeOffer`). It only draws what it is given:
 * the page reads the shop profile and the catalogue on the server, and the admin's season preview reads them in the browser. There is no reviews band (Q5).
 * The preview leaves the promotional popup out. The shop's single hero photo (Admin > Website) is not drawn in the hero pair.
 */
export function HomeContent({
  locale,
  data,
  popup = true,
}: {
  locale: Locale;
  data: HomeData;
  popup?: boolean;
}) {
  const text = getSiteText(locale);
  const home = text.home;
  const { site, services, products } = data;
  const perks = site?.accountPerks ?? null;

  const groups = services && services.groups.length > 0 ? homeGroups(services, site) : [];
  const brands = homeBrands(products);
  const heroLabels = {
    previous: home.heroPrevious,
    next: home.heroNext,
    position: home.heroPosition,
  };

  return (
    <PublicMain>
      <section className="ls-hero-intro" aria-labelledby="home-title">
        <div className="ls-container">
          <h1 className="ls-site-display ls-hero-h1 ls-enter" id="home-title">
            {site?.tagline ?? home.fallbackTitle}
          </h1>
          <p
            className="ls-lead ls-hero-sub ls-enter"
            style={{ '--ls-enter-index': 1 } as CSSProperties}
          >
            {site?.intro ?? home.lead}
          </p>
          {/* The booking entry of the page (Owner, 2026-11-02): under the sentence, before the pair of cards; the header has no such button. */}
          <HeroBook locale={locale} index={2} />
        </div>
      </section>

      <div
        className="ls-container ls-hero-wrap ls-enter"
        style={{ '--ls-enter-index': 3 } as CSSProperties}
      >
        <HeroPair>
          <HeroPanel
            id="hero-services-title"
            kind="services"
            title={home.heroServicesTitle}
            lead={home.heroServicesLead}
            cta={home.viewServices}
            href={`/${locale}/services`}
            region={home.heroServicesRegion}
            labels={heroLabels}
            slides={heroServiceSlides(groups, locale)}
          />
          <HeroPanel
            id="hero-cosmetics-title"
            kind="products"
            title={home.heroProductsTitle}
            lead={home.heroProductsLead}
            cta={home.heroProductsCta}
            href={`/${locale}/products`}
            region={home.heroProductsRegion}
            labels={heroLabels}
            slides={heroProductSlides(products, locale)}
          />
        </HeroPair>
      </div>

      {/* The contact block sits right under the pair of cards, before "Một số dịch vụ" (Owner, 2026-10-29). It is drawn only when the shop profile was read and holds an address, hours or a phone. */}
      {site ? <ContactBand locale={locale} site={site} /> : null}

      <HomeServiceRow locale={locale} groups={groups} />

      {/* The brand strip sits between the services row and the featured-products row (Owner, 2026-10-26; from 2026-10-29 a straight-edged burgundy band across the whole window, with no title). It is NOT held in a
          container: the band is the outer element and runs edge to edge; its logos rise in once, when they first come into view (MOTION_SPEC.md 2). */}
      <div className="ls-band-brands">
        <RevealOnce>
          <BrandBand locale={locale} brands={brands} />
        </RevealOnce>
      </div>

      <HomeProductRow locale={locale} items={products?.items ?? []} />

      {/* The account section closes the page, after the featured products and before the footer (Owner, 2026-10-30): the benefits that stood under the sign-in form, moved here as an accordion. Since 2026-10-31 it is the
          Owner's content (Admin > Website > Shop info); since 2026-11-01 it is the HOME page's alone (the cosmetics list has its own questions instead) and has no place to choose. */}
      {perks ? <AccountPerks locale={locale} perks={perks} id="home-perks-title" /> : null}

      {/* The last section of the content, whether or not the account section is on: the home banner "Khám phá Lucy Spa tại đây" with its two buttons to the cosmetics and services lists (Owner, 2026-11-01). The cosmetics list has its own banner. */}
      <ExploreBanner locale={locale} id="home-explore-title" />

      {popup ? <PromoPopup locale={locale} /> : null}
    </PublicMain>
  );
}
