import { Band, buttonClass, Icon, PublicMain } from '@lucy-spa/ui';
import Link from 'next/link';
import { customerProfileDictionary } from '../../../i18n/customer-profile';
import type { Locale } from '../../../i18n/locales';
import { NAV_TRANSITION } from '../../../lib/nav-transition';

/**
 * After the deletion the session is gone, so this page sits outside the member area (the 22 PNG pair). A server component (nothing here reacts to
 * the person): a round mark (a person with a cross, drawn from the kit's icons, not a picture), one heading, the sentences, the way home as the
 * primary button and one line to the contact page; a phone closes with the decorative picture (the PNG draws one; the desktop PNG's vector illustration of a card, a leaf and pebbles is not among the provided assets, so it is not drawn).
 */
export function AccountDeletedScreen({ locale }: { locale: Locale }) {
  const text = customerProfileDictionary(locale).deletion;
  return (
    <PublicMain className="ls-main-tall">
      <Band tone="page" className="ls-ac-gone-band">
        <section className="ls-ac-gone" aria-labelledby="account-deleted-title">
          <span className="ls-ac-gone-mark" aria-hidden="true">
            <Icon name="user" size={48} />
            <span className="ls-ac-gone-cross">
              <Icon name="close" size={20} />
            </span>
          </span>
          <h1 id="account-deleted-title" className="ls-ac-gone-title">
            {text.deletedTitle}
          </h1>
          <p className="ls-ac-gone-body">{text.deletedBody}</p>
          <Link
            href={`/${locale}`}
            className={buttonClass('primary', 'lg')}
            transitionTypes={NAV_TRANSITION}
          >
            {text.home}
          </Link>
          <p className="ls-ac-gone-help">
            {text.needHelp}{' '}
            <Link href={`/${locale}/contact`} transitionTypes={NAV_TRANSITION}>
              {text.contactLink}
            </Link>
            .
          </p>
        </section>
      </Band>
    </PublicMain>
  );
}
