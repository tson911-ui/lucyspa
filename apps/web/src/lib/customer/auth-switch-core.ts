/** The two forms of the sign-in / register card. */
export type AuthMode = 'login' | 'register';

/** The mode an address stands for: `…/register` is registration, anything else under the sign-in routes is sign-in. `fallback` serves a place with no router (a test, the first markup of a server render with no pathname). */
export function authModeFromPath(pathname: string | null, fallback: AuthMode): AuthMode {
  if (!pathname) return fallback;
  const path = pathname.replace(/\/+$/, '');
  if (path.endsWith('/register')) return 'register';
  if (path.endsWith('/login')) return 'login';
  return fallback;
}

export const otherAuthMode = (mode: AuthMode): AuthMode =>
  mode === 'login' ? 'register' : 'login';

/**
 * The address of a mode: `<base>/<mode>`, with the page to return to (`next`) travelling along as it always did between the two forms. Only `next` is carried: the notices of a sign-in address
 * (expired, signed out, activated, reset) belong to that visit.
 */
export function authModeHref(base: string, mode: AuthMode, search: string): string {
  const carry = new URLSearchParams(search).get('next');
  const query = carry ? `?${new URLSearchParams({ next: carry }).toString()}` : '';
  return `${base}/${mode}${query}`;
}

/**
 * Which forms are drawn. At rest only the mode's own form is (nothing hidden is mounted, so a password manager and a screen reader meet one form). While the card changes mode both are: the one that is
 * leaving stays on screen until the motion has ended, and the one that arrives is there from its first frame.
 */
export function authMounted(mode: AuthMode, busy: boolean): Record<AuthMode, boolean> {
  return { login: busy || mode === 'login', register: busy || mode === 'register' };
}

/** The mode the timeline's end stands for: progress 0 is sign-in, 1 is registration. */
export const authProgress = (mode: AuthMode): number => (mode === 'register' ? 1 : 0);

/**
 * Which layout the card has: the panel beside the forms (`x`, from 1024 px) or above them (`y`). It is the stylesheet's decision (`--ls-sw-axis`), read from the card, so the large-text rules and the
 * breakpoint are one source.
 */
export function authAxis(value: string): 'x' | 'y' {
  return value.trim() === 'x' ? 'x' : 'y';
}

/** The share of the card the panel takes (the number of `--ls-sw-panel`) and how far, in percent of its own width, it travels from the right side to the left. */
export function panelTravelPercent(panelShare: number): number {
  if (!(panelShare > 0 && panelShare < 100)) return 0;
  return ((100 - panelShare) / panelShare) * 100;
}
