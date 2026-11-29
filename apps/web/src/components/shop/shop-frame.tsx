'use client';

import { Band, Icon, Notice, PublicMain, ToastProvider, buttonClass } from '@lucy-spa/ui';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { getShopText } from '../../i18n/online-shop';
import { getSiteText } from '../../i18n/site';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import { RequireCustomer, useCustomer } from '../customer/session';
import { Breadcrumb } from '../public/breadcrumb';

/**
 * The frame of the cart and the checkout (Phase 6 P6-19): the member guard (a visitor who is not signed in goes to the sign-in
 * page and comes back here afterwards), then the page's `main`. Each screen draws its own title band and content with `ShopScreen`.
 */
export function ShopFrame({ children }: { children: ReactNode }) {
  const { locale } = useCustomer();
  const cart = getShopText(locale).cart;
  // The toast region of the cart and the checkout: removing a line answers with a toast that can undo it (C72).
  return (
    <RequireCustomer>
      <ToastProvider regionLabel={cart.toastRegion} dismissLabel={cart.dismiss}>
        <PublicMain className="ls-main-tall">{children}</PublicMain>
      </ToastProvider>
    </RequireCustomer>
  );
}

/**
 * One screen of the shop (28 to 30 PNG pairs, DESIGN.md 18.5.3): a breadcrumb from 768 px (Trang chủ > Giỏ hàng, and for the checkout
 * Trang chủ > Giỏ hàng > Thanh toán), the page's one h1 in the serif with a sentence, then the content. The cart is a top-level
 * destination and has no back control (B7, C40); the checkout, whose parent is the cart, has the icon-only chevron below 768 px, named for it
 * ("Quay lại giỏ hàng"), where the breadcrumb is not drawn. `heading={false}` leaves the h1 to the content (the empty cart draws its own, centred).
 */
export function ShopScreen({
  title,
  description,
  heading = true,
  children,
}: {
  title: string;
  description?: string | undefined;
  heading?: boolean;
  children: ReactNode;
}) {
  const { t, locale, sessionLost } = useCustomer();
  const pathname = usePathname();
  const checkout = pathname?.endsWith('/checkout') ?? false;
  const shop = getShopText(locale);
  const home = getSiteText(locale).nav.home;
  const crumbs = checkout
    ? [
        { label: home, href: `/${locale}` },
        { label: shop.cart.title, href: `/${locale}/cart`, remember: false },
        { label: shop.checkout.title },
      ]
    : [{ label: home, href: `/${locale}` }, { label: shop.cart.title }];
  const backLabel = shop.checkout.backToCart;
  return (
    <>
      <Band tone="page" className="ls-sh-head">
        {checkout ? (
          <div className="ls-back-row ls-sh-back">
            <Link
              href={`/${locale}/cart`}
              className={buttonClass('ghost', 'md', 'ls-back ls-btn-icon')}
              transitionTypes={NAV_TRANSITION}
              aria-label={backLabel}
              title={backLabel}
            >
              <Icon name="chevron-left" />
            </Link>
          </div>
        ) : null}
        <div className="ls-sh-crumbs">
          <Breadcrumb label={shop.cart.crumbs} crumbs={crumbs} />
        </div>
        {heading ? (
          <div className="ls-sh-titles">
            <h1 className="ls-sh-title">{title}</h1>
            {description ? <p className="ls-sh-lead">{description}</p> : null}
          </div>
        ) : null}
      </Band>
      <Band tone="page" className="ls-sh-body">
        <div className="ls-sh-content">
          {sessionLost ? <Notice tone="warning">{t.errors.sessionLost}</Notice> : null}
          {children}
        </div>
      </Band>
    </>
  );
}
