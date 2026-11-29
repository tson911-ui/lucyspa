import type {
  AcceptedFlowResponse,
  ActivationVerifyRequest,
  ChallengeResendRequest,
  ChallengeResendResponse,
  CurrentAccountResponse,
  LoginRequest,
  PasswordResetCompleteRequest,
  PasswordResetRequest,
  PreferredLocale,
  RegisterCustomerRequest,
} from '@lucy-spa/contracts';
import { ApiError, type ApiClient } from '../api/client';

/**
 * Customer authentication over the unchanged Phase 1 endpoints (design contract section 13).
 * Nothing is stored in web storage: the session is the HttpOnly cookie, and a registration or
 * reset flow token lives only in the page's memory.
 */
export type CustomerSession =
  | { kind: 'customer'; account: CurrentAccountResponse }
  | { kind: 'workforce'; account: CurrentAccountResponse }
  | { kind: 'anonymous' };

export async function loadCustomerSession(api: ApiClient): Promise<CustomerSession> {
  const context = await api.context();
  if (!context.authenticated) return { kind: 'anonymous' };
  try {
    // Passive: resolving the session must never extend the idle timeout.
    const account = await api.get<CurrentAccountResponse>('/api/v1/auth/me', {}, { passive: true });
    return account.kind === 'CUSTOMER'
      ? { kind: 'customer', account }
      : { kind: 'workforce', account };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { kind: 'anonymous' };
    throw error;
  }
}

/** CUSTOMER realm, email only; the login rotates the cookie, so a fresh CSRF context follows. */
export async function customerLogin(
  api: ApiClient,
  email: string,
  password: string,
  /** "Ghi nhớ đăng nhập": sent only when ticked (the field is absent otherwise, not false), so the server's default stays the ordinary session. */
  rememberMe = false,
): Promise<CurrentAccountResponse> {
  await api.context();
  const body: LoginRequest = {
    realm: 'CUSTOMER',
    identifierType: 'EMAIL',
    identifier: email.trim(),
    password,
    ...(rememberMe ? { rememberMe: true } : {}),
  };
  const account = await api.post<CurrentAccountResponse>('/api/v1/auth/login', body);
  // The sign-in has worked. A failure of this refresh of the CSRF token must not turn it into an error message (the visitor would be signed in and told they were not, and sign in
  // again): the next write asks for a fresh token itself (`ApiClient.post`).
  try {
    await api.context();
  } catch {
    // The session cookie is already set; the token is fetched again by the next call that needs it.
  }
  return account;
}

export async function customerLogout(api: ApiClient): Promise<void> {
  try {
    await api.post<void>('/api/v1/auth/logout', {});
  } finally {
    api.resetCsrf();
  }
}

export function registerCustomer(
  api: ApiClient,
  input: RegisterCustomerRequest,
): Promise<AcceptedFlowResponse> {
  return api.post<AcceptedFlowResponse>('/api/v1/auth/register', input);
}

/** 204 without a login cookie: the customer signs in afterwards (contract section 1, gap 2). */
export function verifyActivation(api: ApiClient, flowToken: string, otp: string): Promise<void> {
  const body: ActivationVerifyRequest = { flowToken, otp: otp.trim() };
  return api.post<void>('/api/v1/auth/activation/verify', body);
}

export function resendChallenge(
  api: ApiClient,
  flowToken: string,
): Promise<ChallengeResendResponse> {
  const body: ChallengeResendRequest = { flowToken };
  return api.post<ChallengeResendResponse>('/api/v1/auth/challenges/resend', body);
}

export function requestCustomerReset(
  api: ApiClient,
  email: string,
  locale: PreferredLocale,
): Promise<AcceptedFlowResponse> {
  const body: PasswordResetRequest = { realm: 'CUSTOMER', email: email.trim(), locale };
  return api.post<AcceptedFlowResponse>('/api/v1/auth/password-reset/request', body);
}

export function completeCustomerReset(
  api: ApiClient,
  flowToken: string,
  otp: string,
  newPassword: string,
): Promise<void> {
  const body: PasswordResetCompleteRequest = { flowToken, otp: otp.trim(), newPassword };
  return api.post<void>('/api/v1/auth/password-reset/complete', body);
}

/**
 * The sign-in page an anonymous visitor of a member page is sent to, carrying the page to come back to. The query string travels too
 * (a booking link names the services, the branch, the day and the time; `?service=CODE` of a "Đặt lịch" button): without it the visitor
 * would return to the bare page and lose what the link chose.
 */
export function loginHref(base: string, pathname: string, search: string): string {
  const query = search.startsWith('?') && search.length > 1 ? search : '';
  return `${base}/login?next=${encodeURIComponent(`${pathname}${query}`)}`;
}

/**
 * Pages outside the member area that a sign-in may return to (Phase 6 P6-19: the shop's product pages, cart and checkout; 2026-11-02: the stand-alone booking page, `/{locale}/booking`,
 * which left the member area).
 */
const SHOP_RETURN_PAGES = ['products', 'cart', 'checkout', 'booking'] as const;

/** Only same-area relative paths (and the shop pages of the same language) are accepted as a post-login destination. */
export function safeCustomerNext(next: string | null, base: string): string {
  if (!next || next.includes('\\') || next.startsWith('//')) return base;
  const root = base.endsWith('/account') ? base.slice(0, -'/account'.length) : null;
  // The booking page's old address (a saved link, an older `next`) goes straight to the new one with its query, so the return does not pass through the redirect.
  if (root !== null && (next === `${base}/book` || next.startsWith(`${base}/book?`))) {
    return `${root}/booking${next.slice(`${base}/book`.length)}`;
  }
  const shopPage =
    root !== null &&
    SHOP_RETURN_PAGES.some((page) => {
      const path = `${root}/${page}`;
      return next === path || next.startsWith(`${path}/`) || next.startsWith(`${path}?`);
    });
  if (shopPage) return next;
  if (!(next === base || next.startsWith(`${base}/`))) return base;
  const authPages = ['login', 'register', 'forgot-password'].map((page) => `${base}/${page}`);
  return authPages.some((page) => next.startsWith(page)) ? base : next;
}
