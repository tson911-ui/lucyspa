'use client';

import {
  Button,
  Checkbox,
  Field,
  Icon,
  InputIcon,
  LargeTextFlag,
  Notice,
  OtpInput,
  PasswordInput,
  PublicMain,
  TextInput,
  parseCssDurationMs,
  useMotion,
  type IconName,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { NAV_TRANSITION } from '../../../lib/nav-transition';
import { usePathname, useRouter } from 'next/navigation';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { fill } from '../../../i18n/customer';
import { ApiError } from '../../../lib/api/client';
import { useEmailDraft } from '../../../lib/customer/auth-draft';
import type { AuthLegal } from '../../../lib/customer/auth-legal';
import {
  completeCustomerReset,
  customerLogin,
  registerCustomer,
  requestCustomerReset,
  resendChallenge,
  safeCustomerNext,
  verifyActivation,
} from '../../../lib/customer/auth';
import { maskEmail } from '../../../lib/customer/mask-email';
import { customerErrorMessage } from '../../../lib/customer/booking';
import { bookingHref } from '../../../lib/site-nav';
import { announceSessionChange } from '../../../lib/site-session';
import { markInPlaceNavigation } from '../../../lib/in-place-navigation';
import {
  authAxis,
  authModeFromPath,
  authModeHref,
  authMounted,
  otherAuthMode,
  type AuthMode,
} from '../../../lib/customer/auth-switch-core';
import { pageTitle } from '../../../lib/page-title';
import { buildAuthSwitch, type AuthSwitchController } from '../auth-switch-motion';
import { useSiteSession } from '../../public/site-session';
import { useCustomer } from '../session';
import { BreakableEmail } from '../breakable-email';
import { useUnsavedGuard } from '../unsaved-guard';

const PASSWORD = { min: 8, max: 128 };
const OTP = /^[0-9]{6}$/;
/** The shape the profile's email change checks too (lib/customer/profile.ts); the server has the last word. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+$/;
const passwordLength = (value: string) => [...value.normalize('NFC')].length;

// ------------------------------------------------------------------ the frame (06 to 10)

/**
 * The page of every auth screen (Owner, 2026-10-30, fourth pasted message): one band that fills the screen and centres the card across and down (the site's announcement, header and footer are not rendered on these routes: `ChromeGate`, 2026-10-31),
 * and the same card for sign-in, registration, the code step, forgot and reset. The pictures and the split / side layouts of the 07 to 10 PNGs are retired.
 */
function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <PublicMain className="ls-main-tall">
      {/* These pages have no header, and the header is what keeps `html[data-text-large]` (every large-text rule reads it): the flag is kept here, by the card's size and the root font size. */}
      <LargeTextFlag watch=".ls-sw-shell" />
      <section className="ls-band ls-band-page ls-au" data-chrome="compact">
        <div className="ls-container">
          <div className="ls-au-grid ls-enter" data-layout="switch">
            {children}
          </div>
        </div>
      </section>
    </PublicMain>
  );
}

/**
 * The wordmark of the auth pages, a link to the home page of the language (Owner, 2026-10-31, eighth pasted message). These pages have no site header, so this is the only LUCY: ONE element at every width, the first thing
 * in the card's panel. From 1024 px the panel is the burgundy part of the card and LUCY is white inside it, above the greeting; below 1024 px the panel is a transparent block and LUCY is burgundy above the greeting of the form,
 * so the cluster reads LUCY, greeting, sentence, form, button, line (the stylesheet decides which). It is outside the words that change, so it travels with the panel and is never faded or doubled.
 */
function PanelBrand() {
  const { t, locale } = useCustomer();
  return (
    <Link
      href={`/${locale}`}
      className="ls-sw-brand"
      aria-label={t.auth.brandLink}
      translate="no"
      transitionTypes={NAV_TRANSITION}
    >
      LUCY
    </Link>
  );
}

/** The line under a form's submit button that leads to the other mode ("Chưa có tài khoản? Đăng ký"): a link to the other form's own address (a new tab opens it); a plain press changes the card in place. */
interface AltLine {
  text: string;
  label: string;
  href: string;
  onSwitch: (event: MouseEvent<HTMLAnchorElement>) => void;
  /** The published terms and privacy pages (the footer's links, which these pages no longer have), drawn as one small line under the switch line of sign-in and registration. */
  legal?: AuthLegal | null | undefined;
}

function SwitchLine({ alt }: { alt: AltLine }) {
  return (
    <>
      <p className="ls-sw-alt">
        <span>{alt.text}</span>{' '}
        <a href={alt.href} onClick={alt.onSwitch}>
          {alt.label}
        </a>
      </p>
      {alt.legal ? (
        <nav className="ls-sw-legal" aria-label={alt.legal.label}>
          <ul>
            {alt.legal.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} transitionTypes={NAV_TRANSITION}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </>
  );
}

/** The head of a single-step screen: the page's one h1 and its sentence. */
function PlainHead({
  id,
  title,
  intro,
}: {
  id?: string;
  title: string;
  intro?: string | undefined;
}) {
  return (
    <div className="ls-au-head">
      <h1 id={id} className="ls-au-title">
        {title}
      </h1>
      {intro ? <p>{intro}</p> : null}
    </div>
  );
}

/** Back to the top of the page whichever element scrolls it (the phone shell's scroller, or the document from 1024 px). */
function scrollAuthToTop() {
  const scroller = document.querySelector<HTMLElement>('.ls-site-scroll');
  if (scroller && /auto|scroll/.test(getComputedStyle(scroller).overflowY)) {
    if (scroller.scrollTop > 0) scroller.scrollTop = 0;
  } else if (window.scrollY > 0) {
    window.scrollTo(0, 0);
  }
}

/**
 * One step of the auth card for the code, forgot and reset screens: the same white form part and burgundy panel (a greeting that fits the step) as the sign-in card, with no mode switch and no panel motion. A new step
 * rises like a page that opens (8 px, no fade, none under reduced motion) and takes the focus on its heading so a screen reader hears it; the card's height is its content's, down to a lower floor than the two-form card
 * (`data-single`) so a form of one field is not lost in white.
 */
function AuthShell({
  panel,
  step,
  arrived = false,
  children,
}: {
  panel: { title: string; text: string };
  step: string;
  /** The step replaced a form of the same page (the code step after registration), not a page load: it is shown from its top. */
  arrived?: boolean;
  children: ReactNode;
}) {
  const page = useRef<HTMLDivElement | null>(null);
  const first = useRef(true);
  const shown = useRef(false);
  // A form scrolled down (the registration on a phone or in a low window, to reach its button) is replaced by a shorter step: the step starts at its top, where LUCY and the greeting are, never scrolled out of sight (Owner, 2026-10-31; found at 390 x 520
  // and 360 x 480 with the page scrolled 140 to 240 px). A layout effect, so the first painted frame is the right one; a page load or a reload is left to the browser.
  useLayoutEffect(() => {
    if (shown.current || arrived) scrollAuthToTop();
    shown.current = true;
  }, [step, arrived]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const heading = page.current?.querySelector<HTMLElement>('h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [step]);
  return (
    <AuthFrame>
      <div className="ls-sw-shell">
        <div className="ls-sw-card" data-mode="login" data-single="true">
          {/* The panel comes first in the document so LUCY is the first stop of the keyboard on every width (the stylesheet puts it where it is drawn). A new step changes the words only: LUCY stays. */}
          <aside className="ls-sw-panel" aria-label={panel.title}>
            <PanelBrand />
            <div key={step} className="ls-sw-copy ls-enter">
              <div className="ls-sw-words" data-shown="true">
                <p className="ls-sw-title">{panel.title}</p>
                <p className="ls-sw-text">{panel.text}</p>
              </div>
            </div>
          </aside>
          <div className="ls-sw-pages">
            <div key={step} ref={page} className="ls-sw-page ls-enter" data-page="login">
              {children}
            </div>
          </div>
        </div>
      </div>
    </AuthFrame>
  );
}

/** A field with its leading icon (the PNGs' fields all have one). */
function IconInput({ icon, children }: { icon: IconName; children: ReactNode }) {
  return <InputIcon icon={icon}>{children}</InputIcon>;
}

/** Password with its confirmation, checked the way the server counts (NFC code points). */
function PasswordPair({
  password,
  confirmation,
  onPassword,
  onConfirmation,
  label,
  placeholder,
  confirmPlaceholder,
  problem,
  said,
  showHint = true,
}: {
  password: string;
  confirmation: string;
  onPassword: (value: string) => void;
  onConfirmation: (value: string) => void;
  label: string;
  placeholder: string;
  confirmPlaceholder: string;
  /** The line under the password that says the length (the registration says it in the placeholder instead: one row less, 2026-10-30). */
  showHint?: boolean;
  /** A problem of the pair, shown on the field it belongs to (the length on the password, a mismatch on the repeat). */
  problem?: PasswordProblem | null | undefined;
  /** What the browser's check said beside a control (by its name), see `useFieldChecks`. */
  said?: ((name: string) => string | undefined) | undefined;
}) {
  const { t } = useCustomer();
  return (
    <>
      <Field
        label={label}
        required
        requiredLabel={t.common.required}
        hint={showHint ? t.auth.passwordHint : undefined}
        error={problem?.field === 'password' ? problem.text : said?.('new-password')}
      >
        {(control) => (
          <IconInput icon="lock">
            <PasswordInput
              {...control}
              name="new-password"
              showTitle={false}
              showLabel={t.auth.showPassword}
              hideLabel={t.auth.hidePassword}
              autoComplete="new-password"
              placeholder={placeholder}
              minLength={PASSWORD.min}
              maxLength={1024}
              value={password}
              onChange={(event) => onPassword(event.target.value)}
            />
          </IconInput>
        )}
      </Field>
      <Field
        label={t.auth.passwordConfirm}
        required
        requiredLabel={t.common.required}
        error={problem?.field === 'confirmation' ? problem.text : said?.('confirm-password')}
      >
        {(control) => (
          <IconInput icon="lock">
            <PasswordInput
              {...control}
              name="confirm-password"
              showTitle={false}
              showLabel={t.auth.showPassword}
              hideLabel={t.auth.hidePassword}
              autoComplete="new-password"
              placeholder={confirmPlaceholder}
              maxLength={1024}
              value={confirmation}
              onChange={(event) => onConfirmation(event.target.value)}
            />
          </IconInput>
        )}
      </Field>
    </>
  );
}

interface PasswordProblem {
  field: 'password' | 'confirmation';
  text: string;
}

function passwordProblem(
  password: string,
  confirmation: string,
  t: ReturnType<typeof useCustomer>['t'],
): PasswordProblem | null {
  const length = passwordLength(password);
  if (length < PASSWORD.min || length > PASSWORD.max)
    return { field: 'password', text: t.auth.passwordLength };
  if (password !== confirmation) return { field: 'confirmation', text: t.auth.passwordMismatch };
  return null;
}

/** After a submit with a field error: the first field marked invalid takes the focus (wig auth.tsx:302, :406). */
function focusFirstError() {
  requestAnimationFrame(() => {
    document
      .querySelector<HTMLElement>(':is(.ls-au-card, .ls-sw-page) [aria-invalid="true"]')
      ?.focus();
  });
}

/**
 * What the browser's own check says, said beside the field instead of in its bubble (Owner, 2026-10-26). The fields keep `required`, `type="email"`, `pattern` and `minLength`, so the
 * browser still stops a form that is not valid; the form's `invalid` event only has its default (the bubble) cancelled and the message is drawn by `Field` with `aria-invalid` and
 * `aria-describedby`. The first invalid control takes the focus, and a field's message goes as soon as the person types in it.
 */
function useFieldChecks(t: ReturnType<typeof useCustomer>['t']) {
  const [said, setSaid] = useState<Record<string, string>>({});
  const onInvalidCapture = (event: SyntheticEvent<HTMLFormElement>) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement)) return;
    event.preventDefault();
    const validity = control.validity;
    const text = validity.valueMissing
      ? (t.auth.missing[control.name] ?? t.auth.missingGeneric)
      : validity.typeMismatch
        ? t.auth.emailInvalid
        : validity.patternMismatch
          ? (t.auth.missing[control.name] ?? t.auth.otpFailed)
          : validity.tooShort
            ? t.auth.passwordLength
            : control.validationMessage;
    setSaid((current) =>
      current[control.name] === text ? current : { ...current, [control.name]: text },
    );
    if (event.currentTarget.querySelector(':invalid') === control) control.focus();
  };
  // Bubble phase on purpose: a state change in the capture phase re-rendered the controlled field before its own `onChange` ran and gave it back its old value (the first key typed after a message was lost).
  const onInput = (event: SyntheticEvent<HTMLFormElement>) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement) || !control.name) return;
    const { name } = control;
    setSaid((current) => {
      if (!(name in current)) return current;
      const rest = { ...current };
      delete rest[name];
      return rest;
    });
  };
  return {
    /** The message for one control (by its `name`), or nothing. */
    said: (name: string): string | undefined => said[name],
    /** Spread on the `<form>`. */
    formProps: { onInvalidCapture, onInput },
  };
}

/** The actions of a form: the one filled button first and full width, then the quiet ones below it (the PNGs), in that order in the page too. */
function SubmitRow({
  pending,
  label,
  pendingLabel,
  arrow = false,
  after,
}: {
  pending: boolean;
  label: string;
  pendingLabel: string;
  /** The trailing arrow of a primary call to action (the registration PNG). */
  arrow?: boolean;
  after?: ReactNode;
}) {
  return (
    <div className="ls-au-actions">
      <Button type="submit" variant="primary" fullWidth loading={pending}>
        {pending ? (
          pendingLabel
        ) : (
          <>
            {label}
            {arrow ? <Icon name="arrow-right" aria-hidden="true" /> : null}
          </>
        )}
      </Button>
      {after}
    </div>
  );
}

// ------------------------------------------------------------------ sign in (06)

/**
 * What the sign-in page's address says. The server page reads the search parameters and passes them down, so the whole
 * card is in the first HTML (no skeleton that swaps for the form after the scripts load).
 */
export interface LoginQuery {
  next?: string | undefined;
  expired?: boolean | undefined;
  signedOut?: boolean | undefined;
  activated?: boolean | undefined;
  reset?: boolean | undefined;
}

/** How long a sign-in that worked waits for the page to leave before it frees the form again (the router answered with nothing: a failed navigation). */
const LEAVE_WAIT_MS = 8000;

/**
 * The head of a form of the switch card: the page's h1 for the form that is shown, a plain line for the other one while it comes or goes (a page has one h1). One heading, two spans: on a desktop the form's title ("Đăng nhập",
 * "Đăng ký", beside the panel that carries the greeting), on a phone the greeting itself ("Chào mừng trở lại!") with its sentence under it (Owner, 2026-10-30: no second large heading of the same meaning); the stylesheet shows
 * one of the two spans and the sentences by width (`display: none` takes the other out of the accessibility tree).
 */
function AuthHead({
  id,
  title,
  greeting,
  intro,
  phoneIntro,
  active,
}: {
  id: string;
  title: string;
  greeting: string;
  intro?: string | undefined;
  phoneIntro?: string | undefined;
  active: boolean;
}) {
  const Heading = active ? 'h1' : 'p';
  return (
    <div className="ls-au-head">
      <Heading id={id} className="ls-au-title">
        <span className="ls-sw-h-desktop">{title}</span>
        <span className="ls-sw-h-phone">{greeting}</span>
      </Heading>
      {intro ? <p className="ls-sw-intro-desktop">{intro}</p> : null}
      {phoneIntro ? <p className="ls-sw-intro-phone">{phoneIntro}</p> : null}
    </div>
  );
}

/** The sign-in form (06). `active` is false while the card is changing to registration and this form is on its way out. */
function LoginBody({ query, active, alt }: { query: LoginQuery; active: boolean; alt: AltLine }) {
  const { api, t, base, locale } = useCustomer();
  const router = useRouter();
  // The email is kept for this tab (Back from "Quên mật khẩu", a reload, the switch to registration); the password never is.
  const [email, setEmail, clearEmail] = useEmailDraft();
  const [password, setPassword] = useState('');
  // "Ghi nhớ đăng nhập" (Owner, 2026-10-30): off by default; a ticked box asks the server for the remember policy's longer session, never kept in the page.
  const [remember, setRemember] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const checks = useFieldChecks(t);
  const destination = safeCustomerNext(query.next ?? null, base);

  // A member who is already signed in goes on at once. The site frame's session answers this (no third read of the session,
  // rbp auth.tsx:199-209); sign-out marks it signed out before it comes here, so it never bounces a visitor who just left.
  const site = useSiteSession();
  const signedIn = site.ready && site.account !== null;
  // Set by a sign-in that worked: the page is on its way out (one replace, with its transition), so the effect below does not send a second one, and the form
  // stays as it was, filled and busy, until the page has left (clearing the fields and freeing the button showed an empty, live form for the length of the change).
  const leaving = useRef(false);
  const giveUp = useRef<number | undefined>(undefined);
  // Set in the same turn as the first press: state alone (`pending`) is read from the render, so presses that come before it (a held Enter key, a double tap) would each send a sign-in.
  const sending = useRef(false);
  useEffect(() => {
    if (signedIn && !leaving.current) router.replace(destination);
  }, [signedIn, router, destination]);
  // The typed email is dropped, and the wait is ended if the page never left (a navigation that failed), only when this form goes away or gives up.
  useEffect(
    () => () => {
      window.clearTimeout(giveUp.current);
      if (leaving.current) clearEmail();
    },
    [clearEmail],
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || sending.current) return;
    sending.current = true;
    setPending(true);
    setMessage(null);
    try {
      const member = await customerLogin(api, email, password, remember);
      leaving.current = true;
      // The frame knows the member before the page changes (the member area opens at once, with no "checking" skeleton in between); the announced re-read still confirms it.
      site.markSignedIn(member);
      announceSessionChange();
      router.replace(destination, { transitionTypes: NAV_TRANSITION });
      giveUp.current = window.setTimeout(() => {
        leaving.current = false;
        sending.current = false;
        setPending(false);
      }, LEAVE_WAIT_MS);
    } catch (error) {
      setPassword('');
      setMessage(
        error instanceof ApiError &&
          (error.code === 'AUTHENTICATION_FAILED' || error.status === 401)
          ? t.auth.loginFailed
          : customerErrorMessage(error, t),
      );
    } finally {
      if (!leaving.current) {
        sending.current = false;
        setPending(false);
      }
    }
  }

  // C68: one line under the title says why an account is needed; arriving from the booking page, it says booking goes on after sign-in.
  const booking = bookingHref(locale);
  const fromBooking = destination === booking || destination.startsWith(`${booking}?`);
  const titleId = useId();
  return (
    <>
      <AuthHead
        id={titleId}
        title={t.auth.loginTitle}
        greeting={t.auth.loginGreeting}
        intro={fromBooking ? t.auth.loginIntroBooking : undefined}
        phoneIntro={fromBooking ? t.auth.loginIntroBooking : t.auth.loginGreetingText}
        active={active}
      />
      {query.expired ? <Notice tone="warning">{t.auth.sessionExpired}</Notice> : null}
      {query.signedOut ? <Notice tone="info">{t.auth.signedOut}</Notice> : null}
      {query.activated ? <Notice tone="success">{t.auth.activated}</Notice> : null}
      {query.reset ? <Notice tone="success">{t.auth.passwordReset}</Notice> : null}
      {message ? <Notice tone="danger">{message}</Notice> : null}
      <form
        className="ls-au-form"
        aria-labelledby={titleId}
        onSubmit={(event) => void submit(event)}
        {...checks.formProps}
      >
        <Field
          label={t.auth.email}
          required
          requiredLabel={t.common.required}
          error={checks.said('email')}
        >
          {(control) => (
            <IconInput icon="mail">
              <TextInput
                {...control}
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                placeholder={t.auth.emailPlaceholder}
                maxLength={320}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </IconInput>
          )}
        </Field>
        <div className="ls-au-field-note">
          <Field
            label={t.auth.password}
            required
            requiredLabel={t.common.required}
            error={checks.said('password')}
          >
            {(control) => (
              <IconInput icon="lock">
                <PasswordInput
                  {...control}
                  name="password"
                  showTitle={false}
                  showLabel={t.auth.showPassword}
                  hideLabel={t.auth.hidePassword}
                  autoComplete="current-password"
                  placeholder={t.auth.passwordPlaceholder}
                  maxLength={1024}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </IconInput>
            )}
          </Field>
          <div className="ls-au-remember-row">
            <Checkbox
              className="ls-au-remember ls-check-field"
              name="remember"
              label={t.auth.rememberMe}
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <Link
              className="ls-au-forgot"
              href={`${base}/forgot-password`}
              transitionTypes={NAV_TRANSITION}
            >
              {t.auth.forgot}
            </Link>
          </div>
        </div>
        <SubmitRow pending={pending} label={t.auth.signIn} pendingLabel={t.auth.signingIn} />
      </form>
      <SwitchLine alt={alt} />
    </>
  );
}

// ------------------------------------------------------------------ register + activation (07, 08)

/** The OTP step shared by activation: verify, or resend after the server's wait. */
function OtpStep({
  flowToken,
  email,
  onVerified,
}: {
  flowToken: string;
  email: string;
  onVerified: () => void;
}) {
  const { api, t, locale } = useCustomer();
  const [otp, setOtp] = useState('');
  const [pending, setPending] = useState(false);
  // The resend has its own busy state (C38): its button shows the spinner, the verify button keeps its label.
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState<{ tone: 'danger' | 'info'; text: string } | null>(null);
  // A code in the wrong form is said on the field itself, which takes the focus.
  const [otpError, setOtpError] = useState<string | null>(null);
  const checks = useFieldChecks(t);
  const [wait, setWait] = useState(60);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1_000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (pending || resending) return;
    if (!OTP.test(otp.trim())) {
      setOtpError(t.auth.otpFailed);
      focusFirstError();
      return;
    }
    setOtpError(null);
    setPending(true);
    setMessage(null);
    try {
      await verifyActivation(api, flowToken, otp);
      onVerified();
    } catch (error) {
      setMessage({
        tone: 'danger',
        text:
          error instanceof ApiError && error.code === 'VERIFICATION_FAILED'
            ? t.auth.otpFailed
            : customerErrorMessage(error, t),
      });
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (pending || resending || wait > 0) return;
    setResending(true);
    try {
      const response = await resendChallenge(api, flowToken);
      setWait(response.resendAfterSeconds);
      setMessage({ tone: 'info', text: t.auth.resent });
    } catch (error) {
      setMessage({ tone: 'danger', text: customerErrorMessage(error, t) });
    } finally {
      setResending(false);
    }
  }

  return (
    <>
      <p className="ls-au-sentto">
        {t.auth.otpSentTo}{' '}
        <strong translate="no">
          <BreakableEmail address={maskEmail(email)} />
        </strong>
      </p>
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      <form className="ls-au-form" onSubmit={(event) => void verify(event)} {...checks.formProps}>
        <Field
          label={t.auth.otp}
          required
          requiredLabel={t.common.required}
          error={otpError ?? checks.said('one-time-code')}
          {...(wait > 0 ? { hint: fill(t.auth.resendWait, { seconds: wait }) } : {})}
        >
          {(control) => (
            <OtpInput {...control} name="one-time-code" value={otp} onValueChange={setOtp} />
          )}
        </Field>
        <SubmitRow
          pending={pending}
          label={t.auth.verify}
          pendingLabel={t.auth.verifying}
          after={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={pending || wait > 0}
              loading={resending}
              onClick={() => void resend()}
            >
              {t.auth.resend}
            </Button>
          }
        />
      </form>
      <p className="ls-au-help-text">{t.auth.otpHelp}</p>
      {/* The phone's support row (08 mobile PNG). */}
      <Link
        className="ls-au-help ls-au-help-phone"
        href={`/${locale}/contact`}
        transitionTypes={NAV_TRANSITION}
      >
        <span className="ls-au-chip" aria-hidden="true">
          <Icon name="mail" />
        </span>
        <span>
          <strong>{t.auth.otpSupportTitle}</strong>
          <span>{t.auth.otpSupportText}</span>
          <span className="ls-au-help-link">
            {t.auth.helpLink}
            <Icon name="arrow-right" size={16} aria-hidden="true" />
          </span>
        </span>
      </Link>
    </>
  );
}

/** The registration form (07). `active` is false while the card is changing to sign-in and this form is on its way out; `onRegistered` hands the code step to the card. */
function RegisterBody({
  active,
  onRegistered,
  alt,
}: {
  active: boolean;
  onRegistered: (flowToken: string) => void;
  alt: AltLine;
}) {
  const { api, t, locale } = useCustomer();
  const [email, setEmail] = useEmailDraft();
  // The birthday and the address are not asked here any more (Owner, 2026-10-30): nothing of them is held or sent. The referrer's phone is always shown and optional.
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    referrerPhone: '',
  });
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pairProblem, setPairProblem] = useState<PasswordProblem | null>(null);
  const checks = useFieldChecks(t);
  // A field the API refused by name (VALIDATION_FAILED names it): said beside that field, and the field takes the focus.
  const [serverField, setServerField] = useState<string | null>(null);
  // The email is checked once the person leaves the field (C52, H12), and said beside it.
  const [emailLeft, setEmailLeft] = useState(false);
  const emailError =
    (emailLeft && email.trim() !== '' && !EMAIL_SHAPE.test(email.trim())) || serverField === 'email'
      ? t.auth.emailInvalid
      : undefined;
  // Unsent entries: the visitor is asked before leaving (never once the form is sent: the code step has its own card).
  const dirty =
    !pending &&
    (Object.values(form).some((value) => value.trim() !== '') ||
      email.trim() !== '' ||
      password !== '' ||
      confirmation !== '');
  // Only while this form is the one on show: one that is on its way out no longer asks, and a press that brings it back asks again.
  useUnsavedGuard(dirty && active, t.auth.leaveRegister);
  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const problem = passwordProblem(password, confirmation, t);
    setPairProblem(problem);
    if (problem) {
      focusFirstError();
      return;
    }
    setPending(true);
    setMessage(null);
    setServerField(null);
    try {
      const flow = await registerCustomer(api, {
        fullName: form.fullName.trim(),
        email: email.trim(),
        phone: form.phone.trim(),
        password,
        locale,
        // Optional and always shown (Owner, 2026-10-30); sent only when something is typed. The server never says whether it matched a member.
        ...(form.referrerPhone.trim() ? { referrerPhone: form.referrerPhone.trim() } : {}),
      });
      setPassword('');
      setConfirmation('');
      onRegistered(flow.flowToken);
    } catch (error) {
      setMessage(customerErrorMessage(error, t));
      if (
        error instanceof ApiError &&
        error.code === 'VALIDATION_FAILED' &&
        error.field !== null &&
        ['email', 'phone', 'referrerPhone'].includes(error.field)
      ) {
        setServerField(error.field);
        focusFirstError();
      }
    } finally {
      setPending(false);
    }
  }

  const required = { required: true, requiredLabel: t.common.required } as const;
  const titleId = useId();
  return (
    <>
      <AuthHead
        id={titleId}
        title={t.auth.registerTitle}
        greeting={t.auth.registerGreeting}
        intro={t.auth.registerIntro}
        phoneIntro={t.auth.registerGreetingText}
        active={active}
      />
      {message ? <Notice tone="danger">{message}</Notice> : null}
      <form
        className="ls-au-form ls-au-form-grid"
        aria-labelledby={titleId}
        onSubmit={(event) => void submit(event)}
        {...checks.formProps}
      >
        <Field
          label={t.auth.fullName}
          error={checks.said('name')}
          className="ls-au-wide"
          {...required}
        >
          {(control) => (
            <IconInput icon="user">
              <TextInput
                {...control}
                name="name"
                autoComplete="name"
                placeholder={t.auth.fullNamePlaceholder}
                maxLength={200}
                value={form.fullName}
                onChange={(event) => set('fullName')(event.target.value)}
              />
            </IconInput>
          )}
        </Field>
        <Field label={t.auth.email} error={emailError ?? checks.said('email')} {...required}>
          {(control) => (
            <IconInput icon="mail">
              <TextInput
                {...control}
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
                placeholder={t.auth.emailPlaceholder}
                maxLength={320}
                value={email}
                onChange={(event) => {
                  setServerField(null);
                  setEmail(event.target.value);
                }}
                onBlur={() => setEmailLeft(true)}
              />
            </IconInput>
          )}
        </Field>
        <Field
          label={t.auth.phone}
          error={serverField === 'phone' ? t.auth.phoneInvalid : checks.said('phone')}
          {...required}
        >
          {(control) => (
            <IconInput icon="phone">
              <TextInput
                {...control}
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder={t.auth.phonePlaceholder}
                maxLength={32}
                value={form.phone}
                onChange={(event) => {
                  setServerField(null);
                  set('phone')(event.target.value);
                }}
              />
            </IconInput>
          )}
        </Field>
        <PasswordPair
          label={t.auth.password}
          password={password}
          confirmation={confirmation}
          onPassword={setPassword}
          onConfirmation={setConfirmation}
          placeholder={t.auth.passwordRulePlaceholder}
          confirmPlaceholder={t.auth.confirmPlaceholder}
          problem={pairProblem}
          said={checks.said}
          showHint={false}
        />
        <Field
          label={t.auth.referrerPhone}
          optionalLabel={t.common.optional}
          className="ls-au-wide"
          error={serverField === 'referrerPhone' ? t.auth.referrerInvalid : undefined}
        >
          {(control) => (
            <IconInput icon="phone">
              <TextInput
                {...control}
                name="referrer-phone"
                type="tel"
                autoComplete="off"
                inputMode="tel"
                placeholder={t.auth.referrerPlaceholder}
                maxLength={32}
                value={form.referrerPhone}
                onChange={(event) => {
                  setServerField(null);
                  set('referrerPhone')(event.target.value);
                }}
              />
            </IconInput>
          )}
        </Field>
        <div className="ls-au-wide">
          <SubmitRow
            pending={pending}
            label={t.auth.createAccount}
            pendingLabel={t.auth.creating}
            arrow
          />
        </div>
      </form>
      <SwitchLine alt={alt} />
    </>
  );
}

/** The code step after registration (08): the same card as sign-in, one step of it, in place of the switch card. */
function RegisterOtpFrame({ flowToken }: { flowToken: string }) {
  const { t, base } = useCustomer();
  const router = useRouter();
  const [email, , clearEmail] = useEmailDraft();
  return (
    <AuthShell step="activate" panel={t.auth.panelActivate} arrived>
      <PlainHead title={t.auth.otpTitle} intro={t.auth.otpIntro} />
      <OtpStep
        flowToken={flowToken}
        email={email}
        onVerified={() => {
          clearEmail();
          // The page the visitor wanted comes back through sign-in after the account is activated.
          const carry = new URLSearchParams(window.location.search).get('next');
          const query = new URLSearchParams({
            activated: '1',
            ...(carry ? { next: carry } : {}),
          });
          router.replace(`${base}/login?${query.toString()}`, {
            transitionTypes: NAV_TRANSITION,
          });
        }}
      />
    </AuthShell>
  );
}

// ------------------------------------------------------------------ the switch card: sign-in and registration (06, 07)

/**
 * The height the card has at rest with `page` as its only form (a script cannot read it while both forms are drawn): the form's own height, at least the card's minimum, or on a phone the panel above
 * and the form below.
 */
function restHeight(card: HTMLElement, page: HTMLElement | null): number {
  const style = getComputedStyle(card);
  const border =
    Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth);
  const pageHeight = page ? page.offsetHeight : 0;
  if (authAxis(style.getPropertyValue('--ls-sw-axis')) === 'x') {
    return Math.max(Number.parseFloat(style.minHeight) || 0, pageHeight + border);
  }
  const panel = card.querySelector<HTMLElement>('.ls-sw-panel');
  return (panel ? panel.offsetHeight : 0) + pageHeight + border;
}

/**
 * Sign-in and registration as one card (Owner, 2026-10-30, third order; DESIGN.md 18.5.1 "Thirteenth order"): a white block with the forms and a burgundy panel that carries the greeting and the button that
 * changes the mode. Pressing it slides the panel to the other side while the two forms change places, in one reversible timeline (`auth-switch-motion.ts`). The address is the mode's own (`/login`,
 * `/register`, the `next` page travelling along) and is written with `history.pushState`, which the router follows (`usePathname` is the mode): a direct address, a reload and Back / Forward show the
 * right form from the first markup or run the motion the other way, and the card is never replaced (these pages have no header or footer). At rest only the mode's form is drawn; while the card changes both are, the
 * one that leaves stays until the motion has ended, and neither is interactive until it has. Without motion (reduced motion, the effects switch, GSAP not loaded) the change is at once.
 */
export function AuthSwitchScreen({
  initial,
  loginQuery = {},
  legal = null,
}: {
  /** The mode of the route, used where the router gives no pathname (a test, a render outside the app). */
  initial: AuthMode;
  /** What the sign-in address said when the page was rendered (notices and `next`). */
  loginQuery?: LoginQuery;
  /** The published terms and privacy pages, linked under both forms (these pages have no footer); null when none is published. */
  legal?: AuthLegal | null;
}) {
  const { t, base } = useCustomer();
  const pathname = usePathname();
  const mode = authModeFromPath(pathname, initial);
  const motion = useMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const controller = useRef<AuthSwitchController | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  // The side the card rests at, whether a motion is running, and the words the panel shows while it runs.
  const [settled, setSettled] = useState<AuthMode>(mode);
  const [running, setRunning] = useState(false);
  const [copyMode, setCopyMode] = useState<AuthMode>(mode);
  const [flowToken, setFlowToken] = useState<string | null>(null);
  // The sign-in form keeps what its address said when it was drawn: the notices do not follow the address while the form comes or goes.
  const [loginSeed, setLoginSeed] = useState<LoginQuery>(loginQuery);
  const busy = mode !== settled || running;
  const mounted = authMounted(mode, busy);
  const shown = busy ? copyMode : mode;
  const hasCard = flowToken === null;
  // Set when the visitor pressed the line under a form: once the card is at rest in the other mode, the focus goes to that mode's own line (the pressed one left with its form).
  const switchedByLine = useRef(false);
  const lastHeight = useRef(0);
  const heightAnimation = useRef<Animation | null>(null);
  const heightTarget = useRef(0);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return undefined;
    let live: AuthSwitchController | null = null;
    const stop = motion.run(
      card,
      (kit) => {
        live = buildAuthSwitch(kit, card, modeRef.current, {
          onCopy: setCopyMode,
          onSettled: (side) => {
            setSettled(side);
            setCopyMode(side);
            setRunning(false);
          },
        });
        controller.current = live;
      },
      // The card belongs to the layout of the sign-in pages, not to one page: the address it writes must not revert its own motion.
      {
        persist: true,
        onUnavailable: () => {
          controller.current = null;
        },
      },
    );
    return () => {
      stop();
      live?.destroy();
      controller.current = null;
    };
  }, [motion.run, motion.enabled, hasCard]);

  // Motion turned off in the middle of a change (the effects switch): the card is at rest in the mode it was changing to.
  useEffect(() => {
    if (motion.enabled || !running) return;
    setSettled(mode);
    setCopyMode(mode);
    setRunning(false);
  }, [motion.enabled, running, mode]);

  // The mode changed (a press, Back, Forward): run to it, or show it at once when nothing can move.
  const previous = useRef(mode);
  useLayoutEffect(() => {
    if (previous.current === mode) return;
    previous.current = mode;
    const card = cardRef.current;
    const ctl = controller.current;
    if (!ctl || !card) {
      setSettled(mode);
      setCopyMode(mode);
      return;
    }
    // The card's height follows the form it holds: from the height it had to the one it will have, the same length and curve as the motion (CSS-side layout, outside the timeline, which moves transform and opacity only).
    // A custom property's value is what the browser serialised (`.72s` for the token's 720ms): read it as a CSS time, not as a number (`parseFloat('.72s')` was 0.72 ms and the height jumped in one frame).
    const full = parseCssDurationMs(
      getComputedStyle(card).getPropertyValue('--ls-dur-auth-switch'),
    );
    // A press in the middle of a motion reverses the panel's timeline, which has only the part it had travelled to run back: the height takes that long too (and leaves like a thing already moving), so both end together.
    const left = ctl.remaining(mode);
    const duration = full > 0 && left > 0 ? Math.min(full, left) : full;
    const easing =
      duration < full * 0.98 ? 'cubic-bezier(0.33, 1, 0.68, 1)' : 'cubic-bezier(0.76, 0, 0.24, 1)';
    // A change in the middle of another starts from the height the card has now: it is read before the running animation is cancelled (after, it is the form's own height and the card jumped).
    const from = heightAnimation.current ? card.getBoundingClientRect().height : lastHeight.current;
    heightAnimation.current?.cancel();
    heightAnimation.current = null;
    const to = restHeight(
      card,
      card.querySelector<HTMLElement>(`.ls-sw-page[data-page="${mode}"]`),
    );
    const timing: KeyframeAnimationOptions = { duration, easing, fill: 'forwards' };
    heightTarget.current = to;
    if (duration > 0 && from > 0 && Math.abs(from - to) > 1) {
      heightAnimation.current = card.animate(
        [{ height: `${from}px` }, { height: `${to}px` }],
        timing,
      );
    }
    setRunning(true);
    ctl.go(mode);
  }, [mode]);
  // At rest the card's own height is back: the held one is dropped in the commit that removes the form that left, before the next paint.
  useLayoutEffect(() => {
    if (busy) return;
    heightAnimation.current?.cancel();
    heightAnimation.current = null;
  }, [busy]);
  // The panel's words change in the middle of the motion. Where the panel is in the flow (a phone, a large text size) the new words may take another number of lines, so the card's end height is not the one measured when the motion began:
  // the running height animation is aimed again, from the height the card has now to the one it will really have, over what is left of it (found by sampling every frame on a 390 px phone: the card shrank by a line, 30 px, in one frame at the end).
  useLayoutEffect(() => {
    const card = cardRef.current;
    const running = heightAnimation.current;
    if (!card || !running || !busy) return;
    const to = restHeight(
      card,
      card.querySelector<HTMLElement>(`.ls-sw-page[data-page="${mode}"]`),
    );
    if (Math.abs(to - heightTarget.current) <= 1) return;
    const now = card.getBoundingClientRect().height;
    const left = Math.max(
      0,
      Number(running.effect?.getComputedTiming().endTime ?? 0) - Number(running.currentTime ?? 0),
    );
    running.cancel();
    heightTarget.current = to;
    heightAnimation.current =
      left > 0 && Math.abs(now - to) > 1
        ? card.animate([{ height: `${now}px` }, { height: `${to}px` }], {
            duration: left,
            easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
            fill: 'forwards',
          })
        : null;
  }, [copyMode]);
  // The height the card has after each commit (what the next change starts from). It is declared after the effect above on purpose: at rest it must read the height once the held one is dropped (read before, it kept the height of
  // the mode that was left and the next press made the card jump in one frame; found by sampling every frame, 2026-10-30, fourth order of the day).
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (card && !heightAnimation.current) lastHeight.current = card.getBoundingClientRect().height;
  });

  // Once the card is at rest in the other mode after a press on the line under a form, that mode's own line takes the focus (programmatic focus after a press shows no ring; a keyboard user finds the same control where the pressed one was).
  useEffect(() => {
    if (busy || !switchedByLine.current) return;
    switchedByLine.current = false;
    document
      .querySelector<HTMLElement>('.ls-sw-page:not([inert]) .ls-sw-alt a')
      ?.focus({ preventScroll: true });
  }, [busy, mode]);

  // The tab and the history name the page the card shows (the server wrote the title of the address it was asked for).
  useEffect(() => {
    document.title = pageTitle(mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle);
  }, [mode, t.auth.loginTitle, t.auth.registerTitle]);

  function go(target: AuthMode) {
    if (target === modeRef.current) return;
    const search = window.location.search;
    if (target === 'login')
      setLoginSeed({ next: new URLSearchParams(search).get('next') ?? undefined });
    // A page scrolled down (a long form on a phone) comes back to the top while the card changes.
    const scroller = document.querySelector<HTMLElement>('.ls-site-scroll');
    const scrolls = scroller && /auto|scroll/.test(getComputedStyle(scroller).overflowY);
    const top = scrolls ? scroller.scrollTop : window.scrollY;
    if (top > 0) {
      const options: ScrollToOptions = { top: 0, behavior: motion.enabled ? 'smooth' : 'auto' };
      if (scrolls) scroller.scrollTo(options);
      else window.scrollTo(options);
    }
    markInPlaceNavigation();
    window.history.pushState(null, '', authModeHref(base, target, search));
  }

  if (flowToken) return <RegisterOtpFrame flowToken={flowToken} />;
  const copy = {
    login: { title: t.auth.loginGreeting, text: t.auth.loginGreetingText },
    register: { title: t.auth.registerGreeting, text: t.auth.registerGreetingText },
  };
  const target = otherAuthMode(mode);
  // A link to the other form's own address (a new tab opens it); a plain press changes the card in place. A form that holds entries asks first (the unsaved guard watches links).
  const onSwitch = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    switchedByLine.current = true;
    go(target);
  };
  // Each form carries the line that leads to the other one (Owner, 2026-10-30: "Chưa có tài khoản? Đăng ký" under the sign-in button, "Đã có tài khoản? Đăng nhập" under the registration's); it fades with its form.
  const altLine = (page: AuthMode): AltLine =>
    page === 'login'
      ? {
          text: t.auth.noAccount,
          label: t.auth.registerTab,
          href: `${base}/register`,
          onSwitch,
          legal,
        }
      : { text: t.auth.haveAccount, label: t.auth.signIn, href: `${base}/login`, onSwitch, legal };
  return (
    <AuthFrame>
      <div className="ls-sw-shell">
        <div
          ref={cardRef}
          className="ls-sw-card"
          data-mode={mode}
          data-busy={busy ? 'true' : undefined}
        >
          {/* LUCY and the greeting of the form that is shown. Both modes' words are drawn in one grid cell (the one that is not shown is invisible and left out of the accessibility tree), so the cluster is as tall as the taller of the two
              and LUCY does not step when the words change in the middle of the motion. The panel is first in the document: LUCY is the first stop of the keyboard. */}
          <aside className="ls-sw-panel" aria-label={copy[shown].title}>
            <PanelBrand />
            <div className="ls-sw-copy">
              {(['login', 'register'] as const).map((page) => (
                <div
                  key={page}
                  className="ls-sw-words"
                  data-shown={shown === page ? 'true' : 'false'}
                  aria-hidden={shown === page ? undefined : true}
                >
                  <p className="ls-sw-title">{copy[page].title}</p>
                  <p className="ls-sw-text">{copy[page].text}</p>
                </div>
              ))}
            </div>
          </aside>
          <div className="ls-sw-pages">
            {(['login', 'register'] as const).map((page) => (
              <div
                key={page}
                className="ls-sw-page"
                data-page={page}
                inert={busy || mode !== page}
                aria-hidden={mode === page ? undefined : true}
              >
                {!mounted[page] ? null : page === 'login' ? (
                  <LoginBody query={loginSeed} active={mode === 'login'} alt={altLine('login')} />
                ) : (
                  <RegisterBody
                    active={mode === 'register'}
                    onRegistered={setFlowToken}
                    alt={altLine('register')}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="ls-visually-hidden" role="status">
        {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
      </span>
    </AuthFrame>
  );
}

export function CustomerLoginScreen({
  query = {},
  legal = null,
}: {
  query?: LoginQuery;
  legal?: AuthLegal | null;
}) {
  return <AuthSwitchScreen initial="login" loginQuery={query} legal={legal} />;
}

export function CustomerRegisterScreen({ legal = null }: { legal?: AuthLegal | null }) {
  return <AuthSwitchScreen initial="register" legal={legal} />;
}

// ------------------------------------------------------------------ forgot password (09) and reset (10)

export function CustomerForgotPasswordScreen() {
  const { api, t, base, locale } = useCustomer();
  const router = useRouter();
  const [email, setEmail, clearEmail] = useEmailDraft();
  const [flowToken, setFlowToken] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // Field problems are said on the field (the code, the password pair), not in the notice at the top.
  const [otpError, setOtpError] = useState<string | null>(null);
  const [pairProblem, setPairProblem] = useState<PasswordProblem | null>(null);
  const checks = useFieldChecks(t);
  const busy = useRef(false);
  const titleId = useId();

  async function run(work: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setMessage(null);
    try {
      await work();
    } catch (error) {
      setMessage(
        error instanceof ApiError && error.code === 'VERIFICATION_FAILED'
          ? t.auth.otpFailed
          : customerErrorMessage(error, t),
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const request = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      // The same neutral outcome whatever the account state (anti-enumeration).
      const flow = await requestCustomerReset(api, email, locale);
      setFlowToken(flow.flowToken);
    });
  };
  const complete = (event: FormEvent) => {
    event.preventDefault();
    const codeProblem = OTP.test(otp.trim()) ? null : t.auth.otpFailed;
    const problem = passwordProblem(password, confirmation, t);
    setOtpError(codeProblem);
    setPairProblem(problem);
    if (codeProblem || problem) {
      focusFirstError();
      return;
    }
    void run(async () => {
      await completeCustomerReset(api, flowToken ?? '', otp, password);
      clearEmail();
      router.replace(`${base}/login?reset=1`, { transitionTypes: NAV_TRANSITION });
    });
  };

  // Back to sign-in: a quiet text link under the form on both steps (Owner, 2026-10-30: not an outline button as long as the input).
  const back = (
    <Link className="ls-au-back" href={`${base}/login`} transitionTypes={NAV_TRANSITION}>
      <Icon name="arrow-left" size={16} aria-hidden="true" />
      {t.auth.backToLogin}
    </Link>
  );
  const required = { required: true, requiredLabel: t.common.required } as const;
  if (flowToken) {
    return (
      <AuthShell step="reset" panel={t.auth.panelReset}>
        <PlainHead id={titleId} title={t.auth.resetPassword} intro={t.auth.otpIntro} />
        {message ? <Notice tone="danger">{message}</Notice> : null}
        <form
          className="ls-au-form"
          aria-labelledby={titleId}
          onSubmit={complete}
          {...checks.formProps}
        >
          <div className="ls-au-field-note">
            <Field
              label={t.auth.otp}
              {...required}
              error={otpError ?? checks.said('one-time-code')}
            >
              {(control) => (
                <TextInput
                  {...control}
                  name="one-time-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  spellCheck={false}
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder={t.auth.codePlaceholder}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                />
              )}
            </Field>
            {/* The reset has no resend of its own (the API has none): a new code is asked for from the first step, with the email kept. */}
            <p className="ls-au-resend">
              {t.auth.noCode}{' '}
              <button
                type="button"
                className="ls-au-linkbutton"
                disabled={pending}
                onClick={() => {
                  setFlowToken(null);
                  setOtp('');
                  setOtpError(null);
                  setMessage(null);
                }}
              >
                {t.auth.newCode}
              </button>
            </p>
            <p className="ls-au-resend-hint">{t.auth.newCodeHint}</p>
          </div>
          <PasswordPair
            label={t.auth.newPassword}
            password={password}
            confirmation={confirmation}
            onPassword={setPassword}
            onConfirmation={setConfirmation}
            placeholder={t.auth.newPasswordPlaceholder}
            confirmPlaceholder={t.auth.confirmNewPlaceholder}
            problem={pairProblem}
            said={checks.said}
          />
          <SubmitRow
            pending={pending}
            label={t.auth.resetPassword}
            pendingLabel={t.auth.resetting}
          />
        </form>
        {back}
      </AuthShell>
    );
  }
  return (
    <AuthShell step="request" panel={t.auth.panelForgot}>
      <PlainHead id={titleId} title={t.auth.forgotTitle} intro={t.auth.forgotIntro} />
      {message ? <Notice tone="danger">{message}</Notice> : null}
      <form
        className="ls-au-form"
        aria-labelledby={titleId}
        onSubmit={request}
        {...checks.formProps}
      >
        <Field label={t.auth.email} {...required} error={checks.said('email')}>
          {(control) => (
            <IconInput icon="mail">
              <TextInput
                {...control}
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                autoCapitalize="none"
                placeholder={t.auth.emailPlaceholder}
                maxLength={320}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </IconInput>
          )}
        </Field>
        <SubmitRow pending={pending} label={t.auth.sendCode} pendingLabel={t.auth.sending} />
      </form>
      {back}
    </AuthShell>
  );
}
