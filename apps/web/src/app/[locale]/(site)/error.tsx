'use client';

import { buttonClass, Button, Icon } from '@lucy-spa/ui';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { isLocale } from '../../../i18n/locales';
import { getSiteText } from '../../../i18n/site';
import { NAV_TRANSITION } from '../../../lib/nav-transition';
import { Stage } from '../../../components/public/stage';

/**
 * A page of the customer side that failed while it was drawn (44 PNG pair, v2 Step 6): the site frame stays and the visitor is told what to do, in
 * the visitor's language, without the technical message (it is not shown, the server already logged it). One centred column: a round icon, the
 * title, one sentence (announced when the page appears), "Tải lại" (the boundary's `retry`, which asks the server for the page again: `reset` would only draw the same failed answer once more; the one filled button) and "Về trang chủ";
 * on a phone a short "what you can try" list follows, as the PNG draws it (the network hint, the same reload, the same way home).
 */
export default function SiteError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const params = useParams<{ locale?: string }>();
  const locale = params.locale && isLocale(params.locale) ? params.locale : 'vi';
  const text = getSiteText(locale).errors;
  return (
    <Stage
      layout="center"
      alert
      title={text.errorTitle}
      lead={text.errorBody}
      media={
        <span className="ls-stage-disc">
          <Icon name="alert-triangle" size={40} />
        </span>
      }
      actions={
        <>
          <Button variant="primary" size="lg" icon="refresh" onClick={() => retry()}>
            {text.retry}
          </Button>
          <Link
            className={buttonClass('secondary', 'lg')}
            href={`/${locale}`}
            transitionTypes={NAV_TRANSITION}
          >
            <Icon name="home" size={20} aria-hidden="true" />
            {text.home}
          </Link>
        </>
      }
      extra={
        <section className="ls-stage-try" aria-labelledby="stage-try-title">
          <h2 className="ls-stage-try-title" id="stage-try-title">
            {text.tryTitle}
          </h2>
          <ul>
            <li>
              <Icon name="globe" size={20} aria-hidden="true" />
              <span>{text.tryNetwork}</span>
            </li>
            <li>
              <button type="button" onClick={() => retry()}>
                <Icon name="refresh" size={20} aria-hidden="true" />
                <span>{text.tryReload}</span>
              </button>
            </li>
            <li>
              <Link href={`/${locale}`} transitionTypes={NAV_TRANSITION}>
                <Icon name="home" size={20} aria-hidden="true" />
                <span>{text.tryHome}</span>
              </Link>
            </li>
          </ul>
        </section>
      }
    />
  );
}
