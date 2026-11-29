'use client';

import type {
  CustomerAddressListResponse,
  CustomerAddressResponse,
  OnlineCartResponse,
  OnlineOrderResponse,
  OnlinePaymentResponse,
} from '@lucy-spa/contracts';
import {
  Badge,
  Button,
  CheckField,
  ConfirmDialog,
  Field,
  Icon,
  Notice,
  Stack,
  TextInput,
  buttonClass,
  focusFirstInvalid,
  useExitHold,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { getShopText } from '../../i18n/online-shop';
import { ApiError } from '../../lib/api/client';
import { customerErrorMessage } from '../../lib/customer/booking';
import { formatVnd } from '../../lib/customer/invoice';
import { fill } from '../../lib/fill';
import { NAV_TRANSITION } from '../../lib/nav-transition';
import {
  EMPTY_ADDRESS,
  addressFieldOf,
  addressProblems,
  announceCartChange,
  cartImageUrl,
  checkoutRequest,
  draftFromProfile,
  draftFromSaved,
  needsCart,
  newRequestId,
  policyParagraphs,
  promiseNumbers,
  reloadsPolicy,
  shopErrorMessage,
  staffCodeOf,
  voucherOf,
  type AddressDraft,
  type AddressField,
  type QuoteResponse,
} from '../../lib/shop/online';
import { useCustomer } from '../customer/session';
import { useUnsavedGuard } from '../customer/unsaved-guard';
import { LoadState, useFetch } from '../customer/screens/bookings';
import { CheckoutAddress } from './checkout-address';
import { lineLabel, lineName } from './cart-screen';
import { ChangeFlash } from './change-flash';
import { ShopEmpty } from './shop-empty';
import { ShopScreen } from './shop-frame';
import { ShopSkeleton } from './shop-skeleton';
import { ShopThumb } from './shop-thumb';
import { isOpen, useOnlineSales } from './shop-data';

type Phase = 'idle' | 'placing' | 'redirecting';

/** How many paragraphs of the purchase policy show before "Xem toàn bộ chính sách". */
const POLICY_PREVIEW = 2;

/**
 * "Thanh toán" (Phase 6 P6-19): the delivery address, an optional voucher, the quote of the order, the policy the customer must
 * accept, and one button that places the order and sends the customer to PayOS. One request id is kept for the whole attempt, and
 * the order, once placed, is kept too, so a double click, a retry or a failed payment link never places a second order; the cart
 * is emptied by the first successful placement. Every refusal is shown in words; the server decides all of it again.
 */
export function CheckoutScreen() {
  const { api, t, locale, base } = useCustomer();
  const s = getShopText(locale);
  const c = s.checkout;
  const router = useRouter();
  const { sales, reload: reloadSales } = useOnlineSales();
  const cartRead = useFetch(() => api.get<OnlineCartResponse>('/api/v1/me/cart'), 'checkout-cart');
  const addressRead = useFetch(
    () => api.get<CustomerAddressListResponse>('/api/v1/me/addresses'),
    'checkout-addresses',
  );
  const formRef = useRef<HTMLFormElement | null>(null);
  // One id for the whole attempt, made once (lazy: not a new id thrown away on every render).
  const [requestId] = useState(newRequestId);
  const placed = useRef<OnlineOrderResponse | null>(null);
  // Set just before the page itself leaves (PayOS or the order page), so the leave question never asks then.
  const leaving = useRef(false);

  const [saved, setSaved] = useState<CustomerAddressResponse[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<AddressDraft>(EMPTY_ADDRESS);
  const [saveAddress, setSaveAddress] = useState(true);
  const [voucherInput, setVoucherInput] = useState('');
  const [voucher, setVoucher] = useState<string | null>(null);
  const [voucherNote, setVoucherNote] = useState<{
    tone: 'success' | 'info' | 'danger';
    text: string;
  } | null>(null);
  const [staffInput, setStaffInput] = useState('');
  const [staff, setStaff] = useState<string | null>(null);
  const [staffNote, setStaffNote] = useState<{ tone: 'success' | 'danger'; text: string } | null>(
    null,
  );
  const [checking, setChecking] = useState(false);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteFailure, setQuoteFailure] = useState<{ message: string; cart: boolean } | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [problems, setProblems] = useState<Partial<Record<AddressField, true>>>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [failure, setFailure] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CustomerAddressResponse | null>(null);
  const heldDeleting = useExitHold(deleting);
  const [policyOpen, setPolicyOpen] = useState(false);
  // Whether the customer typed or chose anything yet (the leave question asks only then).
  const [edited, setEdited] = useState(false);

  // The saved addresses and the profile arrive once: the first saved address (or the profile) fills the form. Set while rendering
  // (React's "adjust state when data arrives"), so the form never paints empty first (react-best-practices
  // rerender-derived-state-no-effect).
  const addressData = addressRead.data;
  if (addressData && saved === null) {
    setSaved(addressData.addresses);
    const first = addressData.addresses[0];
    if (first) {
      setSelected(first.id);
      setDraft(draftFromSaved(first));
    } else {
      setDraft(draftFromProfile(addressData.profile));
    }
  }

  useUnsavedGuard(edited && phase === 'idle', c.leave, { stillDirty: () => !leaving.current });

  // The quote is read when the page opens and when the voucher or the staff code changes. It saves nothing.
  const readQuote = useCallback(
    async (code: string | null, staffCode: string | null = null): Promise<boolean> => {
      setChecking(true);
      try {
        const next = await api.post<QuoteResponse>('/api/v1/me/checkout/quote', {
          ...(code ? { voucherCode: code } : {}),
          ...(staffCode ? { referralCode: staffCode } : {}),
        });
        setQuote(next);
        setStaffNote(staffCode ? { tone: 'success', text: c.staffApplied } : null);
        setQuoteFailure(null);
        setVoucherNote(
          code && next.voucherEffective === false
            ? { tone: 'info', text: c.voucherNotEffective }
            : code && next.voucherEffective
              ? {
                  tone: 'success',
                  text: fill(c.voucherApplied, { amount: formatVnd(next.discountVnd, locale) }),
                }
              : null,
        );
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.code === 'VOUCHER_INVALID' && code) {
          // The code is refused: the order is priced without it, and the field says why.
          setVoucher(null);
          const ok = await readQuote(null, staffCode);
          setVoucherNote({ tone: 'danger', text: s.errors.VOUCHER_INVALID });
          return ok;
        }
        if (error instanceof ApiError && error.code === 'REFERRAL_CODE_INVALID' && staffCode) {
          // The staff code is refused with one answer; the order goes on without it.
          setStaff(null);
          const ok = await readQuote(code, null);
          setStaffNote({ tone: 'danger', text: s.errors.REFERRAL_CODE_INVALID });
          return ok;
        }
        setQuote(null);
        setQuoteFailure({
          message: shopErrorMessage(error, s.errors, (e) => customerErrorMessage(e, t)),
          cart:
            needsCart(error) || (error instanceof ApiError && error.code === 'ONLINE_UNPAID_LIMIT'),
        });
        return false;
      } finally {
        setChecking(false);
      }
    },
    [api, c, locale, s.errors, t],
  );
  useEffect(() => {
    void readQuote(null);
  }, [readQuote]);

  const cart = cartRead.data;
  if (sales === null || (!cart && !cartRead.error) || (!addressRead.data && !addressRead.error)) {
    return (
      <ShopScreen title={c.title} description={c.lead}>
        {cartRead.error ? (
          <LoadState error={cartRead.error} retry={cartRead.retry} />
        ) : (
          <ShopSkeleton kind="checkout" label={t.common.loading} />
        )}
      </ShopScreen>
    );
  }
  if (!cart || sales === 'failed') {
    return (
      <ShopScreen title={c.title}>
        <LoadState error={cartRead.error ?? new ApiError(0, 'NETWORK')} retry={cartRead.retry} />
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
      <ShopScreen title={c.closedTitle} heading={false}>
        <ShopEmpty title={c.closedTitle} action={browse(s.cart.closedAction)}>
          {s.cart.closed}
        </ShopEmpty>
      </ShopScreen>
    );
  }
  if (cart.lines.length === 0 && placed.current === null && phase === 'idle') {
    return (
      <ShopScreen title={c.emptyTitle} heading={false}>
        <ShopEmpty title={c.emptyTitle} action={browse(s.cart.emptyCta)}>
          {c.emptyBody}
        </ShopEmpty>
      </ShopScreen>
    );
  }

  const busy = phase !== 'idle';
  // The quote the page reads by itself when it opens is not a code being applied: the buttons keep their label then (the longer "Đang áp dụng…" wrapped to two lines and the sums
  // under it dropped by 20 px when the quote came; a re-read after the first is the customer's own).
  const applying = checking && (quote !== null || quoteFailure !== null);
  // Until the quote is back the summary lists the cart's own lines (the same variants, the cart's totals), so the voucher fields and the sums under it do not drop by the list's height when
  // the quote arrives (CLS 0.023 at 1440 with a 700 ms server, 150 px).
  const lines: readonly {
    variantId: string;
    quantity: number;
    lineTotalVnd: string;
    mode: 'IN_STOCK' | 'PRE_ORDER' | null;
  }[] = quote?.lines ?? cart.lines;
  const byVariant = new Map(cart.lines.map((line) => [line.variantId, line]));
  const policy = policyParagraphs(sales, locale);

  function changeDraft(patch: Partial<AddressDraft>) {
    // Updater form: two quick changes never drop one (react-best-practices rerender-functional-setstate).
    setDraft((old) => ({ ...old, ...patch }));
    setEdited(true);
    // A field that no longer matches the chosen saved address makes it a new address.
    const current = saved?.find((address) => address.id === selected);
    if (current) {
      const original = draftFromSaved(current);
      const keys = Object.keys(patch) as AddressField[];
      if (keys.some((key) => patch[key] !== original[key])) setSelected(null);
    }
    setProblems((old) => {
      const left = { ...old };
      for (const key of Object.keys(patch) as AddressField[]) delete left[key];
      return left;
    });
  }

  function choose(id: string | null) {
    setSelected(id);
    setEdited(true);
    const address = saved?.find((candidate) => candidate.id === id);
    if (address) setDraft(draftFromSaved(address));
    else
      setDraft({
        ...EMPTY_ADDRESS,
        ...(addressRead.data ? draftFromProfile(addressRead.data.profile) : {}),
      });
    setProblems({});
  }

  async function removeSaved(address: CustomerAddressResponse) {
    const next = await api.post<CustomerAddressListResponse>(
      `/api/v1/me/addresses/${address.id}/delete`,
      {},
    );
    setSaved(next.addresses);
    setDeleting(null);
    const first = next.addresses[0];
    if (first) {
      setSelected(first.id);
      setDraft(draftFromSaved(first));
    } else {
      setSelected(null);
      setDraft(draftFromProfile(next.profile));
    }
  }

  async function applyVoucher() {
    const code = voucherOf(voucherInput);
    setVoucher(code);
    setFailure(null);
    setVoucherNote(null);
    await readQuote(code, staff);
  }

  async function applyStaff() {
    const code = staffCodeOf(staffInput);
    setStaff(code);
    setFailure(null);
    setStaffNote(null);
    await readQuote(voucher, code);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !sales || sales === 'failed') return;
    const found = addressProblems(draft);
    setProblems(found);
    const needsPolicy = !accepted;
    setPolicyError(needsPolicy ? c.policyRequired : null);
    if (Object.keys(found).length > 0 || needsPolicy) {
      requestAnimationFrame(() => {
        if (formRef.current) focusFirstInvalid(formRef.current);
      });
      return;
    }
    setPhase('placing');
    setFailure(null);
    let order = placed.current;
    try {
      if (!order) {
        order = await api.post<OnlineOrderResponse>(
          '/api/v1/me/online-orders',
          checkoutRequest({
            draft,
            saveAddress: selected === null && saveAddress,
            voucher: voucher ?? '',
            staffCode: staff ?? '',
            policyVersion: sales.policyVersion,
            clientRequestId: requestId,
          }),
        );
        placed.current = order;
        announceCartChange();
      }
    } catch (error) {
      setPhase('idle');
      const field = addressFieldOf(error);
      if (field) setProblems({ [field]: true });
      if (reloadsPolicy(error)) {
        setAccepted(false);
        setPolicyError(c.policyChanged);
        await reloadSales();
      }
      if (needsCart(error)) {
        void readQuote(voucher, staff);
        void cartRead.retry();
      }
      setFailure(
        field
          ? t.errors.validation
          : shopErrorMessage(error, s.errors, (e) => customerErrorMessage(e, t)),
      );
      return;
    }
    // The order exists. A payment link that cannot be made leaves the order unpaid and open on its own page.
    try {
      const payment = await api.post<OnlinePaymentResponse>(
        `/api/v1/me/online-orders/${order.id}/pay`,
        { locale },
      );
      if (payment.checkoutUrl) {
        setPhase('redirecting');
        leaving.current = true;
        window.location.assign(payment.checkoutUrl);
        return;
      }
    } catch {
      /* the order page explains it and offers the payment button */
    }
    leaving.current = true;
    router.replace(`${base}/orders/${order.id}?payFailed=1`, { transitionTypes: NAV_TRANSITION });
  }

  const subtotal = quote
    ? formatVnd(quote.subtotalVnd, locale)
    : formatVnd(cart.subtotalVnd, locale);
  const discount = quote && BigInt(quote.discountVnd) > 0n ? quote.discountVnd : null;
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const submitButton = (
    <Button type="submit" variant="primary" size="lg" fullWidth loading={busy}>
      {phase === 'redirecting' ? c.redirecting : phase === 'placing' ? c.placing : c.place}
    </Button>
  );
  return (
    <ShopScreen title={c.title} description={c.lead}>
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      {quoteFailure ? (
        <Notice tone="warning">
          <span className="ls-shop-added">
            {quoteFailure.message}
            {quoteFailure.cart ? (
              <Link
                className={buttonClass('ghost', 'md')}
                href={`/${locale}/cart`}
                transitionTypes={NAV_TRANSITION}
              >
                {c.backToCart}
              </Link>
            ) : null}
          </span>
        </Notice>
      ) : null}
      <form
        ref={formRef}
        noValidate
        onSubmit={(event) => void submit(event)}
        aria-label={c.title}
        className="ls-sh-co"
      >
        <div className="ls-sh-card ls-sh-co-main">
          <CheckoutAddress
            locale={locale}
            s={c}
            draft={draft}
            onDraft={changeDraft}
            saved={saved ?? []}
            selected={selected}
            onSelect={choose}
            onDelete={setDeleting}
            saveAddress={saveAddress}
            onSaveAddress={setSaveAddress}
            problems={problems}
            disabled={busy}
            requiredLabel={t.common.required}
          />
          <section className="ls-sh-sec" aria-labelledby="checkout-payment-title">
            <h2 id="checkout-payment-title" className="ls-sh-sec-title">
              <Icon name="credit-card" size={24} aria-hidden="true" />
              {c.payment}
            </h2>
            {/* One method: a single selected box with its sentence (the PNG's chosen method); no radio, nothing else to choose. */}
            <p className="ls-sh-method">
              <Icon name="check-circle" size={24} aria-hidden="true" />
              <span>
                <strong>{c.paymentPayos}</strong>
                <span className="ls-sh-hint">{c.paymentPayosHint}</span>
              </span>
              <span className="ls-visually-hidden">{c.methodSelected}</span>
            </p>
          </section>
          <section className="ls-sh-sec" aria-labelledby="checkout-policy-title">
            <h2 id="checkout-policy-title" className="ls-sh-sec-title">
              <Icon name="file-text" size={24} aria-hidden="true" />
              {c.policy}
            </h2>
            <Stack gap="block">
              {/* The policy reads in the card at 14 px (no scroll box inside it): the first paragraphs, then the rest on request. */}
              <div className="ls-sh-policy" id="checkout-policy">
                {(policyOpen ? policy : policy.slice(0, POLICY_PREVIEW)).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              {policy.length > POLICY_PREVIEW ? (
                <div>
                  <Button
                    variant="neutral"
                    icon={policyOpen ? 'chevron-up' : 'chevron-down'}
                    aria-expanded={policyOpen}
                    aria-controls="checkout-policy"
                    onClick={() => setPolicyOpen((open) => !open)}
                  >
                    {policyOpen ? c.policyLess : c.policyMore}
                  </Button>
                </div>
              ) : null}
              <CheckField
                label={c.policyAccept}
                checked={accepted}
                invalid={policyError !== null}
                disabled={busy}
                onChange={(event) => {
                  setAccepted(event.target.checked);
                  setEdited(true);
                  if (event.target.checked) setPolicyError(null);
                }}
              />
              {policyError ? (
                <p className="ls-error" role="alert">
                  <Icon name="x-circle" size={16} />
                  <span>{policyError}</span>
                </p>
              ) : null}
            </Stack>
          </section>
        </div>
        <aside className="ls-sh-card ls-sh-co-side" aria-labelledby="checkout-order-title">
          <h2 id="checkout-order-title" className="ls-sh-sec-title">
            <Icon name="shopping-bag" size={24} aria-hidden="true" />
            {c.summary}
          </h2>
          <ul className="ls-sh-mini">
            {lines.map((line) => {
              const source = byVariant.get(line.variantId);
              return (
                <li key={line.variantId}>
                  <span className="ls-sh-mini-thumb" aria-hidden="true">
                    <ShopThumb src={source ? cartImageUrl(source) : null} />
                  </span>
                  <span className="ls-sh-mini-name">
                    {/* The cart is read with the quote; until it is, the line shows no raw id (wig checkout-screen.tsx:449). */}
                    {source ? lineName(source, locale) : null}
                    {source && lineLabel(source, locale) ? (
                      <span className="ls-sh-line-meta">{lineLabel(source, locale)}</span>
                    ) : null}
                    {line.mode === 'PRE_ORDER' ? (
                      <Badge tone="outline" icon={false}>
                        {c.preOrder}
                      </Badge>
                    ) : null}
                  </span>
                  <span className="ls-sh-mini-total">
                    <strong>{formatVnd(line.lineTotalVnd, locale)}</strong>
                    <span className="ls-sh-line-meta">
                      {fill(c.quantityTimes, { quantity: line.quantity })}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="ls-sh-codes">
            <div className="ls-sh-code">
              <Field label={c.voucherLabel} className="ls-sh-code-field">
                {(control) => (
                  <TextInput
                    {...control}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={80}
                    value={voucherInput}
                    disabled={busy}
                    onChange={(event) => {
                      setVoucherInput(event.target.value);
                      setEdited(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        void applyVoucher();
                      }
                    }}
                  />
                )}
              </Field>
              <Button
                variant="secondary"
                loading={applying}
                disabled={busy}
                onClick={() => void applyVoucher()}
              >
                {applying ? c.voucherApplying : c.voucherApply}
              </Button>
            </div>
            {voucherNote ? <Notice tone={voucherNote.tone}>{voucherNote.text}</Notice> : null}
            <div className="ls-sh-code">
              <Field label={c.staffLabel} className="ls-sh-code-field">
                {(control) => (
                  <TextInput
                    {...control}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={40}
                    value={staffInput}
                    disabled={busy}
                    onChange={(event) => {
                      setStaffInput(event.target.value);
                      setEdited(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        void applyStaff();
                      }
                    }}
                  />
                )}
              </Field>
              <Button
                variant="secondary"
                loading={applying}
                disabled={busy}
                onClick={() => void applyStaff()}
              >
                {applying ? c.voucherApplying : c.voucherApply}
              </Button>
            </div>
            {staffNote ? <Notice tone={staffNote.tone}>{staffNote.text}</Notice> : null}
          </div>
          <dl className="ls-sh-sums">
            <div>
              <dt>{fill(c.summaryItems, { count })}</dt>
              <dd>
                {quote ? <ChangeFlash value={quote.subtotalVnd}>{subtotal}</ChangeFlash> : subtotal}
              </dd>
            </div>
            {discount ? (
              <div>
                <dt>{c.discount}</dt>
                <dd>
                  <ChangeFlash value={discount}>{`−${formatVnd(discount, locale)}`}</ChangeFlash>
                </dd>
              </div>
            ) : null}
            <div>
              <dt>{c.shipping}</dt>
              <dd className={quote && BigInt(quote.shippingFeeVnd) > 0n ? undefined : 'ls-sh-free'}>
                {quote && BigInt(quote.shippingFeeVnd) > 0n
                  ? formatVnd(quote.shippingFeeVnd, locale)
                  : c.free}
              </dd>
            </div>
          </dl>
          <p className="ls-sh-sum-total">
            <span>{c.total}</span>
            <strong>
              {quote ? (
                <ChangeFlash value={quote.totalVnd}>
                  {formatVnd(quote.totalVnd, locale)}
                </ChangeFlash>
              ) : (
                '—'
              )}
            </strong>
          </p>
          <p className="ls-sh-note">
            <Icon name="truck" size={16} aria-hidden="true" />
            {fill(getShopText(locale).purchase.promise, promiseNumbers(sales))}
          </p>
          {quote?.hasPreOrder ? (
            <p className="ls-sh-notebox">
              <Icon name="package" size={20} aria-hidden="true" />
              <span>{c.preOrderNote}</span>
            </p>
          ) : null}
          <div className="ls-sh-action">{submitButton}</div>
          <p className="ls-sh-note">{fill(c.payNote, { minutes: sales.unpaidTimeoutMinutes })}</p>
        </aside>
      </form>
      {heldDeleting ? (
        <ConfirmDialog
          open={deleting !== null}
          title={c.savedDeleteTitle}
          description={c.savedDeleteBody}
          tone="danger"
          confirmLabel={c.savedDeleteConfirm}
          busyLabel={c.savedDeleting}
          cancelLabel={t.common.cancel}
          referenceLabel={t.errors.reference}
          describeError={(error) => ({
            message: customerErrorMessage(error, t),
            reference: error instanceof ApiError ? error.requestId : null,
          })}
          onConfirm={() => removeSaved(heldDeleting)}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </ShopScreen>
  );
}
