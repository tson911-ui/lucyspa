import type { PublicSiteResponse } from '@lucy-spa/contracts';
import { ContactPage, Icon, Notice, PublicMain, RevealOnce } from '@lucy-spa/ui';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { hoursLines } from '../../lib/hours';
import { Breadcrumb } from './breadcrumb';
import { ContactMap } from './contact-map';

/**
 * The address on a map with no key and no paid service: Google's own embed of a search for the address
 * (`maps?q=...&output=embed`). It only loads when the visitor scrolls to it; the frame's own controls are the provider's and are not touched.
 */
export function mapEmbedUrl(address: string, locale: Locale): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&hl=${locale}&output=embed`;
}

/**
 * The contact page (33 PNG pair, v2 Step 6): the path and the title, then two blocks: the facts on the left (a white card as tall as its three facts),
 * the framed map on the right (stacked on a phone, facts first). Each fact is a round icon, a small label ("Địa chỉ", "Giờ mở cửa", "Điện thoại": as the
 * PNG draws them) and its value; the phone number stays selectable text. Owner, 2026-11-01: the page draws NO call, Zalo, Messenger or directions button
 * and no note about the map; the only status it may say is a short line over the map's foot when the frame has not loaded (`ContactMap`). There is no
 * email line and no message form: the shop profile has no email and the API has no contact form, and nothing is drawn that could not be sent. The shop's
 * own data comes from the shop profile; without it the page says so under its h1.
 */
export function ContactView({ locale, site }: { locale: Locale; site: PublicSiteResponse | null }) {
  const text = getSiteText(locale);
  const page = text.contactPage;
  if (!site) {
    return (
      <PublicMain>
        <div className="ls-site-state">
          <h1 className="ls-h1-display">{page.title}</h1>
          <Notice tone="warning">{page.loadError}</Notice>
        </div>
      </PublicMain>
    );
  }
  const hours = hoursLines(site.hours, locale, text.home.closed);
  return (
    <ContactPage
      title={page.title}
      lead={page.lead}
      back={
        <Breadcrumb
          label={text.breadcrumb}
          crumbs={[{ label: text.nav.home, href: `/${locale}` }, { label: page.title }]}
        />
      }
      className="ls-contact-band"
      place={
        <RevealOnce>
          <div className="ls-contact-text">
            <ul className="ls-contact-lines">
              <li>
                <span className="ls-contact-disc" aria-hidden="true">
                  <Icon name="map-pin" size={20} />
                </span>
                <span className="ls-contact-fact">
                  <span className="ls-contact-key">{page.address}</span>
                  <span className="ls-contact-value">{site.address}</span>
                </span>
              </li>
              {hours.length > 0 ? (
                <li>
                  <span className="ls-contact-disc" aria-hidden="true">
                    <Icon name="clock" size={20} />
                  </span>
                  <span className="ls-contact-fact">
                    <span className="ls-contact-key">{page.hours}</span>
                    <ul className="ls-contact-hours">
                      {hours.map((line) => (
                        <li key={line.label}>
                          {line.label}: {line.value}
                        </li>
                      ))}
                    </ul>
                  </span>
                </li>
              ) : null}
              <li>
                <span className="ls-contact-disc" aria-hidden="true">
                  <Icon name="phone" size={20} />
                </span>
                <span className="ls-contact-fact">
                  <span className="ls-contact-key">{page.hotline}</span>
                  <span className="ls-contact-value" translate="no">
                    {site.hotline}
                  </span>
                </span>
              </li>
            </ul>
          </div>
        </RevealOnce>
      }
      details={
        <RevealOnce index={1}>
          <div className="ls-contact-place">
            <ContactMap
              title={page.mapTitle}
              src={mapEmbedUrl(site.address, locale)}
              failedText={page.mapFailed}
            />
          </div>
        </RevealOnce>
      }
    />
  );
}
