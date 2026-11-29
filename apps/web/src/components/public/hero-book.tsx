import { buttonClass } from '@lucy-spa/ui';
import type { CSSProperties } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { CTA_SHEEN } from '../../lib/cta';
import { BookingLink } from './booking-link';

/**
 * The "Đặt lịch" button under the sentence of the home page's hero and of the services page's head (Owner, 2026-11-02; the header's button left the bar): the standard filled
 * burgundy pill at the control height with the approved hover and press, centred under the sentence, through `BookingLink` (the one booking entry: straight to sign-in and back for a
 * visitor whose session was read and is not a member, the booking page otherwise, the stand-alone `/{locale}/booking`). It embeds no booking form. `index` is its place in the page's
 * opening rise (the same stagger as the words above it).
 */
export function HeroBook({ locale, index }: { locale: Locale; index: number }) {
  const text = getSiteText(locale);
  return (
    <div
      className="ls-hero-book ls-enter"
      data-hero-book=""
      style={{ '--ls-enter-index': index } as CSSProperties}
    >
      <BookingLink locale={locale} prefetch className={buttonClass('primary', 'md', CTA_SHEEN)}>
        {text.header.heroBookNow}
      </BookingLink>
    </div>
  );
}
