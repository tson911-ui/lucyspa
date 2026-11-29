'use client';

import { buttonClass, Icon, PublicPage } from '@lucy-spa/ui';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { isLocale } from '../../../../i18n/locales';
import { getSiteText } from '../../../../i18n/site';
import { shopBandIllustration } from '../../../../lib/hero-pair-core';
import { NAV_TRANSITION } from '../../../../lib/nav-transition';
import { ProductImage } from '../../../../components/public/product-image';
import { Stage } from '../../../../components/public/stage';

/**
 * A public page that does not exist (a paused service, a product that is no longer sold, a wrong address): the site chrome stays, and the page is
 * the `Stage` of the 43 PNG pair (v2, Step 6): "404", the title, one sentence, "Về trang chủ" (the one filled button) and "Xem dịch vụ" (outline) with
 * an arrow, and an illustration (never the shop; no label over it, Owner 2026-10-24). A product or a service that is gone says so and leads back to its own list. A pre-order
 * ticket link that is wrong stays the plain narrow page (the ticket's header is minimal and reveals nothing). The words all come from the site
 * dictionary, so the 404 loads no shop dictionary (rbp not-found.tsx:7).
 */
export default function PublicNotFound() {
  const params = useParams<{ locale?: string }>();
  const pathname = usePathname();
  const locale = params.locale && isLocale(params.locale) ? params.locale : 'vi';
  const site = getSiteText(locale);
  if (pathname.startsWith(`/${locale}/ticket`)) {
    // A pre-order ticket link that is wrong or was revoked: nothing is revealed about why.
    return (
      <PublicPage
        title={site.errors.ticketTitle}
        lead={site.errors.ticketBody}
        width="narrow"
        centered
      >
        <div className="ls-site-actions">
          <Link
            className={buttonClass('primary', 'lg')}
            href={`/${locale}`}
            transitionTypes={NAV_TRANSITION}
          >
            {site.errors.home}
          </Link>
        </div>
      </PublicPage>
    );
  }
  const isProduct = pathname.startsWith(`/${locale}/products`);
  const isService = pathname.startsWith(`/${locale}/services`);
  const picture = shopBandIllustration();
  const media = <ProductImage image={picture} sizes="(min-width: 768px) 560px, 100vw" priority />;
  if (!isProduct && !isService) {
    // Any other address that does not exist: the same chrome, a plain explanation and two ways on.
    return (
      <Stage
        layout="split"
        code="404"
        title={site.errors.notFoundTitle}
        lead={site.errors.notFoundBody}
        media={media}
        actions={
          <>
            <Link
              className={buttonClass('primary', 'lg')}
              href={`/${locale}`}
              transitionTypes={NAV_TRANSITION}
            >
              {site.errors.home}
              <Icon name="arrow-right" size={16} aria-hidden="true" />
            </Link>
            <Link
              className={buttonClass('secondary', 'lg')}
              href={`/${locale}/services`}
              transitionTypes={NAV_TRANSITION}
            >
              {site.errors.viewServices}
              <Icon name="arrow-right" size={16} aria-hidden="true" />
            </Link>
          </>
        }
      />
    );
  }
  const text = isProduct ? site.products : site.services;
  return (
    <Stage
      layout="split"
      code="404"
      title={text.notFoundTitle}
      lead={text.notFoundBody}
      media={media}
      actions={
        <Link
          className={buttonClass('primary', 'lg')}
          href={`/${locale}/${isProduct ? 'products' : 'services'}`}
          transitionTypes={NAV_TRANSITION}
        >
          {text.back}
          <Icon name="arrow-right" size={16} aria-hidden="true" />
        </Link>
      }
    />
  );
}
