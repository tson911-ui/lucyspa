import type { OnlineOrderResponse } from '@lucy-spa/contracts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import Link from 'next/link';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCustomerDictionary } from '../../i18n/customer';
import type { Locale } from '../../i18n/locales';
import { onlineFulfilmentDictionary } from '../../i18n/online-fulfilment';
import { ApiClient } from '../../lib/api/client';
import { CustomerContext } from '../customer/session';
import { OrderFulfilment } from './order-fulfilment';
import { OrderTimeline, orderProgress } from './orders-screens';
import { ShopEmpty } from './shop-empty';
import { ShopScreen } from './shop-frame';

function paint(node: ReactNode, path: string, locale: Locale = 'vi', sessionLost = false): string {
  const api = new ApiClient({ fetch: () => new Promise<Response>(() => undefined) });
  return renderToStaticMarkup(
    <CustomerContext.Provider
      value={{
        locale,
        t: getCustomerDictionary(locale),
        api,
        base: `/${locale}/account`,
        sessionLost,
      }}
    >
      <AppRouterContext.Provider value={{ push: () => undefined } as never}>
        <PathnameContext.Provider value={path}>{node}</PathnameContext.Provider>
      </AppRouterContext.Provider>
    </CustomerContext.Provider>,
  );
}

// Migration (DESIGN.md 18.7), Step 4: the old tests pinned the title band's classes (`ls-h1-display`, `ls-lead`, `ls-shop-content`, a `narrow` column for the
// checkout). The 28 to 30 PNG pairs have a breadcrumb, a serif title and, for the checkout, a two-column page, so the frame is `ls-sh-*` and `narrow` is gone;
// what is kept: one h1 with its sentence, no back control on the cart, the checkout's named chevron to the cart, the lost-session notice in words.
test('shop screen (28 PNG pair): a breadcrumb, one h1 and a sentence, then the content; the cart has no back control', () => {
  const html = paint(
    <ShopScreen title="Giỏ hàng" description="Giao hàng miễn phí.">
      <p>nội dung</p>
    </ShopScreen>,
    '/vi/cart',
  );
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.match(
    html,
    /<h1 class="ls-sh-title">Giỏ hàng<\/h1><p class="ls-sh-lead">Giao hàng miễn phí\.<\/p>/,
  );
  // Trang chủ > Giỏ hàng; the cart is a top-level page: no back control (B7, C40); neither band has a colour of its own.
  assert.match(html, /<nav class="ls-trail" aria-label="Đường dẫn trang">.*Trang chủ.*Giỏ hàng/s);
  assert.doesNotMatch(html, /ls-back/);
  assert.doesNotMatch(html, /ls-band--(base|alt)/);
  assert.match(html, /<div class="ls-sh-content">.*nội dung/s);
});

test('shop screen: the checkout goes back to the cart (a chevron below 768 px, a breadcrumb from it), a lost session is said in words', () => {
  const html = paint(
    <ShopScreen title="Thanh toán">
      <p>x</p>
    </ShopScreen>,
    '/vi/checkout',
    'vi',
    true,
  );
  // The checkout's parent is the cart: the icon-only chevron, named for it (no "← Quay lại" text).
  assert.match(
    html,
    /<a class="[^"]*ls-back ls-btn-icon[^"]*" aria-label="Quay lại giỏ hàng" title="Quay lại giỏ hàng" href="\/vi\/cart"><svg/,
  );
  assert.match(html, /Trang chủ.*<a [^>]*href="\/vi\/cart">Giỏ hàng<\/a>.*Thanh toán/s);
  assert.match(html, /ls-notice/);
  assert.doesNotMatch(html, /ls-description-list|ls-page-header|data-narrow/);
});

test('a page with nothing to show draws its own h1 once, centred, with the round mark and the way on (29 PNG pair)', () => {
  const html = paint(
    <ShopScreen title="Giỏ hàng đang trống" heading={false}>
      <ShopEmpty
        title="Giỏ hàng đang trống"
        action={<Link href="/vi/products">Khám phá mỹ phẩm</Link>}
      >
        Bạn chưa có sản phẩm nào.
      </ShopEmpty>
    </ShopScreen>,
    '/vi/cart',
  );
  assert.equal(html.match(/<h1\b/g)?.length, 1, 'the frame draws no second h1');
  assert.match(html, /<h1 class="ls-sh-title ls-sh-empty-title">Giỏ hàng đang trống<\/h1>/);
  assert.match(html, /class="ls-sh-empty-mark" aria-hidden="true"/);
  assert.match(html, /Khám phá mỹ phẩm/);
});

test('order progress (32 phone PNG): paid, preparing (or waiting for goods), on the way, received; only the moments the order has carry a date', () => {
  const steps = (state: OnlineOrderResponse['state'], patch: Partial<OnlineOrderResponse> = {}) =>
    orderProgress({
      state,
      paidAt: '2026-10-08T03:05:00.000Z',
      shipment: null,
      deliveredAt: null,
      ...patch,
    });
  assert.deepEqual(
    steps('PAID')?.map((step) => [step.key, step.status]),
    [
      ['paid', 'done'],
      ['preparing', 'current'],
      ['shipping', 'todo'],
      ['done', 'todo'],
    ],
  );
  assert.equal(
    steps('WAITING_GOODS')?.[1]?.key,
    'waiting',
    'goods not in yet says so, not "preparing"',
  );
  const shipped = steps('SHIPPED', {
    shipment: {
      carrierName: 'GHN',
      trackingCode: 'X1',
      trackingUrl: null,
      shippedAt: '2026-10-09T03:00:00.000Z',
    },
  });
  assert.deepEqual(
    shipped?.map((step) => step.status),
    ['done', 'done', 'current', 'todo'],
  );
  assert.equal(shipped?.[2]?.at, '2026-10-09T03:00:00.000Z');
  assert.equal(shipped?.[0]?.at, '2026-10-08T03:05:00.000Z');
  assert.equal(shipped?.[1]?.at, null, 'no date is invented for the preparing step');
  assert.deepEqual(
    steps('COMPLETED', { deliveredAt: '2026-10-10T03:00:00.000Z' })?.map((step) => step.status),
    ['done', 'done', 'done', 'done'],
  );
  // An order off this road keeps its own list of moments: no progress to draw.
  assert.equal(steps('CANCELLED'), null);
  assert.equal(steps('DELIVERY_FAILED'), null);
  assert.equal(steps('AWAITING_PAYMENT'), null);
});

const placed = (patch: Partial<OnlineOrderResponse> = {}): OnlineOrderResponse =>
  ({
    id: 'o1',
    code: 'ON000001',
    state: 'PAID',
    placedAt: '2026-10-08T03:00:00.000Z',
    paidAt: '2026-10-08T03:05:00.000Z',
    shipment: null,
    deliveredAt: null,
    ...patch,
  }) as OnlineOrderResponse;

test('order timeline: only moments the order has, each with an icon and a word', () => {
  const dates = onlineFulfilmentDictionary('vi').customer;
  const waiting = paint(
    <OrderTimeline order={placed({ paidAt: null, state: 'AWAITING_PAYMENT' })} locale="vi" />,
    '/vi/account/orders/o1',
  );
  assert.equal(waiting.match(/<li>/g)?.length, 1, 'placed only');
  assert.match(waiting, /Ngày đặt/);
  const paid = paint(<OrderTimeline order={placed()} locale="vi" />, '/vi/account/orders/o1');
  assert.equal(paid.match(/<li>/g)?.length, 2);
  assert.equal(
    paid.match(/<svg[^>]*aria-hidden="true"/g)?.length,
    2,
    'an icon for each, hidden from readers (the word says it)',
  );
  const delivered = paint(
    <OrderTimeline
      order={placed({
        state: 'COMPLETED',
        shipment: {
          carrierName: 'GHN',
          trackingCode: 'X1',
          trackingUrl: null,
          shippedAt: '2026-10-09T03:00:00.000Z',
        },
        deliveredAt: '2026-10-10T03:00:00.000Z',
      })}
      locale="vi"
    />,
    '/vi/account/orders/o1',
  );
  assert.equal(delivered.match(/<li>/g)?.length, 4);
  assert.match(delivered, new RegExp(dates.shippedAt));
  assert.match(delivered, new RegExp(dates.deliveredAt));
  // The order of the list is the order of events.
  const at = ['Ngày đặt', dates.shippedAt, dates.deliveredAt].map((word) =>
    delivered.indexOf(word),
  );
  assert.deepEqual(
    [...at].sort((a, b) => a - b),
    at,
  );
});

test('the shipment card leaves the dates out when the page lists them in its timeline', () => {
  const shipped = placed({
    state: 'SHIPPED',
    can: { pay: false, cancel: false, confirmReceived: false },
    shipment: {
      carrierName: 'GHN',
      trackingCode: 'X1',
      trackingUrl: null,
      shippedAt: '2026-10-09T03:00:00.000Z',
    },
  });
  const dates = onlineFulfilmentDictionary('vi').customer;
  const withDates = paint(<OrderFulfilment order={shipped} locale="vi" />, '/vi/account/orders/o1');
  const without = paint(
    <OrderFulfilment order={shipped} locale="vi" hideDates />,
    '/vi/account/orders/o1',
  );
  assert.match(withDates, new RegExp(dates.shippedAt));
  assert.doesNotMatch(without, new RegExp(dates.shippedAt));
  assert.match(without, /GHN/);
});
