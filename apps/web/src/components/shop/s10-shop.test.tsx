import type { OnlineCartLineResponse } from '@lucy-spa/contracts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getShopText } from '../../i18n/online-shop';
import { CartLine, removedAfter } from './cart-screen';
import { OrderStateBadge } from './orders-screens';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const paint = (node: ReactNode) =>
  renderToStaticMarkup(
    <AppRouterContext.Provider value={{ push: () => undefined } as never}>
      {node}
    </AppRouterContext.Provider>,
  );

const line = (patch: Partial<OnlineCartLineResponse> = {}): OnlineCartLineResponse =>
  ({
    variantId: 'v1',
    productCode: 'kem',
    nameVi: 'Kem dưỡng ẩm',
    nameEn: 'Moisturiser',
    variantLabelVi: null,
    variantLabelEn: null,
    imageMediaId: null,
    quantity: 3,
    unitPriceVnd: '100000',
    listPriceVnd: '100000',
    onPromotion: false,
    lineTotalVnd: '300000',
    mode: 'IN_STOCK',
    expectedDaysMin: null,
    expectedDaysMax: null,
    problem: null,
    ...patch,
  }) as OnlineCartLineResponse;

const s = getShopText('vi');

test('cart undo (C72): a removed line is kept with its old quantity so it can be put back; any other change keeps nothing', () => {
  assert.deepEqual(removedAfter(line(), 0, 'vi'), {
    variantId: 'v1',
    quantity: 3,
    name: 'Kem dưỡng ẩm',
  });
  assert.equal(removedAfter(line(), 2, 'vi'), null);
  assert.equal(s.cart.undo, 'Hoàn tác');
});

test('cart line (28 PNG pair): a problem is an icon and words under the name; a line only removing can fix has one remove button, no stepper', () => {
  const props = {
    locale: 'vi' as const,
    s,
    max: 10,
    busy: false,
    disabled: false,
    onChange: () => undefined,
  };
  const shopOnly = paint(<CartLine {...props} first line={line({ problem: 'NOT_SOLD_ONLINE' })} />);
  assert.match(
    shopOnly,
    /<p class="ls-sh-problem" id="cart-first-problem" tabindex="-1"><svg[^>]*>.*?<\/svg>Sản phẩm này chỉ bán tại cửa hàng\./,
  );
  assert.doesNotMatch(shopOnly, /ls-qty/);
  assert.match(
    shopOnly,
    /ls-btn-secondary[^"]*"[^>]*>(<svg[^>]*>.*?<\/svg>)?(<span[^>]*>)?Bỏ khỏi giỏ/,
  );
  // The remove-only line has no second remove control (its one button is the stepper's place).
  assert.doesNotMatch(shopOnly, /ls-sh-remove/);
  // A quantity problem keeps the stepper (lowering it fixes the line); the trash button is named after the line and says "Xóa" for a phone.
  const over = paint(
    <CartLine {...props} first={false} line={line({ problem: 'OUT_OF_STOCK' })} />,
  );
  assert.match(over, /ls-qty/);
  assert.match(over, /aria-label="Bỏ Kem dưỡng ẩm khỏi giỏ hàng"/);
  assert.match(over, /class="ls-sh-remove">.*?Xóa/);
  assert.match(over, /<span class="ls-visually-hidden">Đơn giá: <\/span>/);
  // The line total row is for quantities above one (a phone shows it only then).
  assert.match(over, /data-multi="true"/);
  assert.doesNotMatch(
    paint(<CartLine {...props} first={false} line={line({ quantity: 1 })} />),
    /data-multi/,
  );
  // A pre-order line: the tinted box with its title and the wait (an estimate, never a promise); no blue badge (A3/R26).
  const pre = paint(
    <CartLine
      {...props}
      first={false}
      line={line({ mode: 'PRE_ORDER', expectedDaysMin: 3, expectedDaysMax: 5 })}
    />,
  );
  assert.doesNotMatch(pre, /ls-badge-info/);
  assert.match(
    pre,
    /<span class="ls-sh-preorder"><svg[^>]*>.*?<\/svg><span><strong>Sản phẩm đặt trước<\/strong><span>Dự kiến 3–5\u00a0ngày/,
  );
});

test('order status badges carry an icon with the word (C5); shipped is a status colour, not the accent (B18)', () => {
  for (const state of ['AWAITING_PAYMENT', 'SHIPPED', 'CANCELLED', 'COMPLETED'] as const) {
    const html = renderToStaticMarkup(
      <OrderStateBadge state={state} label={s.orders.state[state]} />,
    );
    assert.match(html, /^<span class="ls-badge ls-badge-[a-z]+"><svg/);
    assert.doesNotMatch(html, /ls-badge-brand/);
  }
});

// Migration (DESIGN.md 18.7), Step 4: the old assertion pinned the phone's sticky pay bar (`PayBar`, `.ls-pay-bar`, hidden from 1024 px). The 28 and 30 phone PNGs
// draw the summary and the one filled button IN the page, at the end of the content (no sticky bar), so the component and its rules are gone. The requirement
// that replaced it: the way on is the summary card's own button on every width, one filled button per screen; the assertion below pins both facts.
test('cart and checkout: no sticky pay bar; the summary card holds the one primary action', () => {
  const css = readFileSync(
    fileURLToPath(new URL('../../../../../packages/ui/src/s10-public.css', import.meta.url)),
    'utf8',
  );
  assert.doesNotMatch(css, /ls-pay-bar|ls-pay-inline/);
  for (const file of ['cart-screen.tsx', 'checkout-screen.tsx']) {
    const source = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');
    assert.doesNotMatch(source, /PayBar|pay-bar/, file);
    assert.match(
      source,
      /className="ls-sh-action"/,
      `${file}: the primary action sits in the summary card`,
    );
  }
});
