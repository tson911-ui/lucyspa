'use client';

import type { OnlineCartLineResponse, OnlineCartResponse } from '@lucy-spa/contracts';
import {
  Button,
  FlipTracker,
  Icon,
  Notice,
  buttonClass,
  flipSignature,
  useOptionalToast,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { useState } from 'react';
import type { Locale } from '../../i18n/locales';
import { getShopText, type ShopText } from '../../i18n/online-shop';
import { customerErrorMessage } from '../../lib/customer/booking';
import { formatVnd } from '../../lib/customer/invoice';
import { fill } from '../../lib/fill';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import {
  announceCartChange,
  cartImageUrl,
  problemLines,
  shopErrorMessage,
  waitRange,
} from '../../lib/shop/online';
import { useCustomer } from '../customer/session';
import { LoadState, useFetch } from '../customer/screens/bookings';
import { FeaturedProducts } from './featured-products';
import { QuantityStepper } from './quantity-stepper';
import { ShopEmpty } from './shop-empty';
import { ShopScreen } from './shop-frame';
import { ChangeFlash } from './change-flash';
import { ShopSkeleton } from './shop-skeleton';
import { ShopThumb } from './shop-thumb';
import { isOpen, useOnlineSales } from './shop-data';

/** The name of a cart line in the reader's language, with its variant label. */
export function lineName(line: OnlineCartLineResponse, locale: Locale): string {
  return locale === 'vi' ? line.nameVi : line.nameEn;
}

export function lineLabel(line: OnlineCartLineResponse, locale: Locale): string | null {
  return locale === 'vi' ? line.variantLabelVi : line.variantLabelEn;
}

/** A line can only be removed (no quantity makes it valid): sold in the shop only, or not on sale. */
const REMOVE_ONLY = new Set<OnlineCartLineResponse['problem']>(['NOT_SOLD_ONLINE', 'UNAVAILABLE']);

/** The id of the first problem row, where the checkout button takes the focus while the cart has problems. */
const FIRST_PROBLEM_ID = 'cart-first-problem';

/** A line just removed, kept so it can be put back (C72): the variant, how many, and its name for the message. */
export interface Removed {
  variantId: string;
  quantity: number;
  name: string;
}

/**
 * What the undo row holds after a successful change of `line` to `quantity`: the line when it was removed (0), so it can be put back with
 * its old quantity; nothing after any other change (only the last removal can be undone).
 */
export function removedAfter(
  line: OnlineCartLineResponse,
  quantity: number,
  locale: Locale,
): Removed | null {
  return quantity === 0
    ? { variantId: line.variantId, quantity: line.quantity, name: lineName(line, locale) }
    : null;
}

/**
 * "Giỏ hàng" (28 and 29 PNG pairs, DESIGN.md 18.5.3; Phase 6 P6-19 rules unchanged): the lines of the member's cart priced today as one white
 * card (a column head from 768 px: Sản phẩm, Đơn giá, Số lượng, Thành tiền), a quantity stepper and a remove button per line, the problem
 * of a line as a status line (icon + words) under its name, and the summary card beside it from 1024 px (the subtotal, "Miễn phí", the
 * total in the accent, the way to the checkout, the delivery notes). Removing a line can be undone (C72): a toast names the line with
 * "Hoàn tác", which puts it back with the same cart call the product page uses. While lines need a change, "Tiếp tục thanh toán" stays enabled
 * and takes the focus to the first of them (the reason is said beside it). Online ordering closed and an empty cart read as one centred
 * empty state (a round mark, the h1, a sentence, one way on; the empty cart adds the shop's first products). The cart is a top-level page,
 * so it has no back control.
 */
export function CartScreen() {
  const { api, t, locale } = useCustomer();
  const s = getShopText(locale);
  const { sales } = useOnlineSales();
  const first = useFetch(() => api.get<OnlineCartResponse>('/api/v1/me/cart'), 'cart');
  const [override, setOverride] = useState<OnlineCartResponse | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [removed, setRemoved] = useState<Removed | null>(null);
  const toast = useOptionalToast();
  const cart = override ?? first.data;

  if (sales === null || !cart) {
    return (
      // While loading the sentence is one blank line, the height of the real one ("Bạn có N sản phẩm…"), so the cards below do not move when the cart arrives.
      <ShopScreen title={s.cart.title} description={first.error ? s.cart.lead : ' '}>
        {first.error ? (
          <LoadState error={first.error} retry={first.retry} />
        ) : (
          <ShopSkeleton kind="cart" label={t.common.loading} />
        )}
      </ShopScreen>
    );
  }
  const browse = (label: string) => (
    <Link
      className={buttonClass('primary', 'lg')}
      href={`/${locale}/products`}
      transitionTypes={NAV_TRANSITION}
    >
      {label}
      <Icon name="arrow-right" aria-hidden="true" />
    </Link>
  );
  if (!isOpen(sales)) {
    return (
      <ShopScreen title={s.cart.closedTitle} heading={false}>
        <ShopEmpty title={s.cart.closedTitle} action={browse(s.cart.closedAction)}>
          {s.cart.closed}
        </ShopEmpty>
      </ShopScreen>
    );
  }

  async function send(key: string, call: () => Promise<OnlineCartResponse>): Promise<boolean> {
    if (busy) return false;
    setBusy(key);
    setFailure(null);
    try {
      setOverride(await call());
      announceCartChange();
      return true;
    } catch (error) {
      setFailure(shopErrorMessage(error, s.errors, (e) => customerErrorMessage(e, t)));
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function change(line: OnlineCartLineResponse, quantity: number) {
    const done = await send(line.variantId, () =>
      api.post<OnlineCartResponse>('/api/v1/me/cart/set', { variantId: line.variantId, quantity }),
    );
    if (!done) return;
    const gone = removedAfter(line, quantity, locale);
    // The kit toast carries the undo (8 s, "Hoàn tác"); without a toast region (a test renders the screen alone) the same words and
    // button sit in a status row above the lines.
    if (gone && toast) {
      toast.push({
        tone: 'success',
        message: fill(s.cart.removed, { name: gone.name }),
        action: { label: s.cart.undo, onAction: () => void undo(gone) },
      });
    } else {
      setRemoved(gone);
    }
  }

  async function undo(line: Removed) {
    const done = await send('undo', () =>
      api.post<OnlineCartResponse>('/api/v1/me/cart/add', {
        variantId: line.variantId,
        quantity: line.quantity,
      }),
    );
    if (done) setRemoved(null);
  }

  const undoRow = removed ? (
    <div className="ls-sh-undo" role="status">
      <Icon name="check-circle" size={20} aria-hidden="true" />
      <p>{fill(s.cart.removed, { name: removed.name })}</p>
      <Button variant="neutral" loading={busy === 'undo'} onClick={() => void undo(removed)}>
        {busy === 'undo' ? s.cart.undoing : s.cart.undo}
      </Button>
      <Button
        variant="ghost"
        icon="close"
        aria-label={s.cart.dismiss}
        onClick={() => setRemoved(null)}
      />
    </div>
  ) : null;

  if (cart.lines.length === 0) {
    return (
      <ShopScreen title={s.cart.emptyTitle} heading={false}>
        {undoRow}
        <ShopEmpty title={s.cart.emptyTitle} action={browse(s.cart.emptyCta)}>
          {s.cart.emptyLead}
        </ShopEmpty>
        <FeaturedProducts locale={locale} title={s.cart.featured} />
      </ShopScreen>
    );
  }

  const problems = problemLines(cart);
  const firstProblem = problems[0]?.variantId ?? null;
  const unpaidLimit = cart.unpaidOrders >= sales.maxUnpaidOrders;
  const count = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  // The way on, in the summary card (below the lines on a phone, beside them from 1024 px).
  const action = unpaidLimit ? (
    <Link
      className={buttonClass('secondary', 'lg', 'ls-btn-block')}
      href={`/${locale}/account/orders`}
      transitionTypes={NAV_TRANSITION}
    >
      {s.cart.viewOrders}
    </Link>
  ) : problems.length > 0 ? (
    // Enabled with the reason beside it: pressing it takes the focus to the first line that needs a change.
    <Button
      variant="primary"
      size="lg"
      fullWidth
      aria-describedby="cart-fix-reason"
      onClick={() => document.getElementById(FIRST_PROBLEM_ID)?.focus()}
    >
      {s.cart.continue}
      <Icon name="arrow-right" aria-hidden="true" />
    </Button>
  ) : (
    <CheckoutLink
      href={`/${locale}/checkout`}
      label={s.cart.continue}
      disabled={!cart.checkoutReady || busy !== null}
    />
  );
  return (
    <ShopScreen title={s.cart.title} description={fill(s.cart.leadCount, { count })}>
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      {undoRow}
      <div className="ls-sh-layout">
        <section className="ls-sh-card ls-sh-lines" aria-label={s.cart.lines}>
          <div className="ls-sh-cols" aria-hidden="true">
            <span>{s.cart.colProduct}</span>
            <span>{s.cart.unit}</span>
            <span>{s.cart.quantity}</span>
            <span>{s.cart.lineTotal}</span>
          </div>
          {/* A removed line (or its undo) moves the lines below it: they glide to their new places (a layout move, nothing is cloned). */}
          <FlipTracker signature={flipSignature(cart.lines.map((line) => line.variantId))} />
          <ul className="ls-sh-line-list">
            {cart.lines.map((line) => (
              <CartLine
                key={line.variantId}
                line={line}
                locale={locale}
                s={s}
                max={sales.maxLineQuantity}
                first={line.variantId === firstProblem}
                busy={busy === line.variantId}
                disabled={busy !== null}
                // A line that arrives after a confirmed change (the undo of a removal) rises in softly; the lines of the first load do not.
                animateIn={override !== null}
                onChange={(quantity) => void change(line, quantity)}
              />
            ))}
          </ul>
        </section>
        <aside className="ls-sh-card ls-sh-summary" aria-labelledby="cart-summary-title">
          <h2 id="cart-summary-title" className="ls-sh-card-title">
            {s.cart.summary}
          </h2>
          <dl className="ls-sh-sums">
            <div>
              <dt>{fill(s.cart.summaryItems, { count })}</dt>
              <dd>
                <ChangeFlash value={cart.subtotalVnd}>
                  {formatVnd(cart.subtotalVnd, locale)}
                </ChangeFlash>
              </dd>
            </div>
            <div>
              <dt>{s.cart.shipping}</dt>
              <dd className="ls-sh-free">{s.cart.free}</dd>
            </div>
          </dl>
          <p className="ls-sh-sum-total">
            <span>{s.cart.total}</span>
            <strong>
              <ChangeFlash value={cart.subtotalVnd}>
                {formatVnd(cart.subtotalVnd, locale)}
              </ChangeFlash>
            </strong>
          </p>
          {problems.length > 0 ? (
            <p className="ls-sh-note" data-tone="warning" id="cart-fix-reason">
              <Icon name="alert-triangle" size={16} aria-hidden="true" />
              {fill(s.cart.fixCount, { count: problems.length })}
            </p>
          ) : null}
          {unpaidLimit ? (
            <Notice tone="warning">
              {fill(s.cart.unpaidLimit, { count: cart.unpaidOrders, max: sales.maxUnpaidOrders })}
            </Notice>
          ) : null}
          <div className="ls-sh-action">{action}</div>
          <ul className="ls-sh-assure">
            <li>
              <Icon name="truck" size={20} aria-hidden="true" />
              <span>{s.cart.intro}</span>
            </li>
            {cart.hasPreOrder ? (
              <li>
                <Icon name="package" size={20} aria-hidden="true" />
                <span>{s.cart.preOrderNote}</span>
              </li>
            ) : null}
            <li>
              <Icon name="tag" size={20} aria-hidden="true" />
              <span>{s.cart.discountNote}</span>
            </li>
          </ul>
        </aside>
      </div>
    </ShopScreen>
  );
}

/** The checkout button: a link while the cart is ready, a disabled button (never a dead link) while a change is being saved. */
function CheckoutLink({
  href,
  label,
  disabled,
}: {
  href: string;
  label: string;
  disabled: boolean;
}) {
  if (disabled) {
    return (
      <Button variant="primary" size="lg" fullWidth disabled>
        {label}
        <Icon name="arrow-right" aria-hidden="true" />
      </Button>
    );
  }
  return (
    <Link
      className={buttonClass('primary', 'lg', 'ls-btn-block')}
      href={href}
      transitionTypes={NAV_TRANSITION}
    >
      {label}
      <Icon name="arrow-right" aria-hidden="true" />
    </Link>
  );
}

export function CartLine({
  line,
  locale,
  s,
  max,
  first,
  busy,
  disabled,
  animateIn = false,
  onChange,
}: {
  line: OnlineCartLineResponse;
  locale: Locale;
  s: ShopText;
  max: number;
  /** The first line with a problem: the checkout button brings the focus to its message. */
  first: boolean;
  busy: boolean;
  disabled: boolean;
  /** Whether this line mounts after a confirmed change: decided once, at mount (a line that is already on screen never replays it). */
  animateIn?: boolean;
  onChange: (quantity: number) => void;
}) {
  const [enter] = useState(animateIn);
  const name = lineName(line, locale);
  const label = lineLabel(line, locale);
  const wait = waitRange(line.expectedDaysMin, line.expectedDaysMax);
  const problem = line.problem;
  const problemId = `cart-problem-${line.variantId}`;
  const removeOnly = problem !== null && REMOVE_ONLY.has(problem);
  const href = `/${locale}/products/${line.productCode}`;
  return (
    <li
      className="ls-sh-line"
      data-problem={problem ?? undefined}
      data-multi={line.quantity > 1 ? 'true' : undefined}
      data-enter={enter ? 'true' : undefined}
      data-flip-key={line.variantId}
      aria-busy={busy || undefined}
    >
      <Link
        className="ls-sh-thumb"
        href={href}
        transitionTypes={NAV_TRANSITION}
        tabIndex={-1}
        aria-hidden="true"
      >
        <ShopThumb src={cartImageUrl(line)} />
      </Link>
      <div className="ls-sh-line-main">
        <Link className="ls-sh-line-name" href={href} transitionTypes={NAV_TRANSITION}>
          {name}
        </Link>
        {label ? <span className="ls-sh-line-meta">{label}</span> : null}
        {line.mode === 'PRE_ORDER' ? (
          <span className="ls-sh-preorder">
            <Icon name="calendar" size={20} aria-hidden="true" />
            <span>
              <strong>{s.cart.preOrderBoxTitle}</strong>
              {wait ? <span>{fill(s.cart.preOrderWait, { range: wait })}</span> : null}
            </span>
          </span>
        ) : null}
        {problem ? (
          <p
            className="ls-sh-problem"
            id={first ? FIRST_PROBLEM_ID : problemId}
            tabIndex={first ? -1 : undefined}
          >
            <Icon name="alert-triangle" size={16} aria-hidden="true" />
            {fill(s.cart.problems[problem], { max })}
          </p>
        ) : null}
      </div>
      <p className="ls-sh-unit">
        <span className="ls-visually-hidden">{s.cart.unit}: </span>
        <strong>{formatVnd(line.unitPriceVnd, locale)}</strong>
        {line.onPromotion ? <del>{formatVnd(line.listPriceVnd, locale)}</del> : null}
      </p>
      <div className="ls-sh-qty">
        {removeOnly ? (
          // Nothing but removing makes this line valid: the stepper is replaced by that one action.
          <Button variant="secondary" icon="trash" disabled={disabled} onClick={() => onChange(0)}>
            {s.cart.remove}
          </Button>
        ) : (
          <QuantityStepper
            value={line.quantity}
            max={Math.max(max, line.quantity)}
            onChange={onChange}
            label={`${s.cart.quantity}: ${name}`}
            decreaseLabel={fill(s.cart.decrease, { name })}
            increaseLabel={fill(s.cart.increase, { name })}
            disabled={disabled}
          />
        )}
      </div>
      <p className="ls-sh-total">
        <span className="ls-sh-total-label">{s.cart.lineTotal}</span>
        <strong>
          <ChangeFlash value={line.lineTotalVnd}>
            {formatVnd(line.lineTotalVnd, locale)}
          </ChangeFlash>
        </strong>
      </p>
      {removeOnly ? null : (
        <div className="ls-sh-remove">
          <Button
            variant="ghost"
            icon="trash"
            aria-label={fill(s.cart.removeNamed, { name })}
            disabled={disabled}
            onClick={() => onChange(0)}
          >
            {s.cart.removeShort}
          </Button>
        </div>
      )}
    </li>
  );
}
