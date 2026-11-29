'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CurrentAccountResponse } from '@lucy-spa/contracts';
import { ApiClient } from '../../lib/api/client';
import { loadCustomerSession } from '../../lib/customer/auth';
import { SITE_SESSION_CHANGED } from '../../lib/site-session';

/**
 * Who is signed in, for the parts of the site frame that depend on it (the menu entries for members, the phone tab
 * bar and the account menu). It only reads the session: every page and API call still authorizes on the server. A
 * sign-in or sign-out announces itself on the window (`announceSessionChange`) and this reads the session again.
 */
interface SiteSession {
  /** A customer (member) session is open. A staff session has no member pages, so it counts as not signed in. */
  signedIn: boolean;
  /** The last read of the session failed (and is being tried again): who is signed in is unknown, not "nobody", so an entry that depends on it leaves the decision to the page it leads to. */
  failed: boolean;
  /** A staff session is open (no member pages): the member area answers it with its own notice and a way to sign out, so the booking entries still lead there and not to sign-in. */
  staff: boolean;
  /** The member's own account while signed in (the bell needs it to link a notification), else null. */
  account: CurrentAccountResponse | null;
  api: ApiClient;
  /** False until the first answer (or failure) is in: a page that differs for members waits for it instead of flashing the guest view. */
  ready: boolean;
  /** For a sign-out that has just completed, before the next read confirms it. */
  markSignedOut: () => void;
  /** For a sign-in that has just completed (the call answered with the account), before the next read confirms it: the member area opens at once instead of drawing its "checking" skeleton. */
  markSignedIn: (account: CurrentAccountResponse) => void;
}

// Without a provider (the admin's season preview draws the header too) the visitor is simply not signed in.
const fallback: SiteSession = {
  signedIn: false,
  staff: false,
  failed: false,
  account: null,
  ready: true,
  api: new ApiClient(),
  markSignedOut: () => undefined,
  markSignedIn: () => undefined,
};
const Context = createContext<SiteSession>(fallback);

export const useSiteSession = (): SiteSession => useContext(Context);

/**
 * The last answer this tab has had, kept past the provider's own life. The provider sits under the `[locale]` layout, so a change of language mounts a NEW provider, which began as "not known yet":
 * the member area then showed its loading skeleton in place of the page until the session was read again, a flash between the two languages (frame trace, Owner 2026-10-26). A new provider now
 * starts from this answer and still reads the session again to confirm it, so a sign-out or an expired session is still seen at once. It is written only in the browser, by a completed read
 * or a sign-out (never while rendering on the server), so no request can see another's.
 */
let lastAnswer: {
  account: CurrentAccountResponse | null;
  staff: boolean;
  failed: boolean;
  ready: boolean;
} = {
  account: null,
  staff: false,
  failed: false,
  ready: false,
};

/**
 * Counts the sign-ins and sign-outs this tab has made. A read started before one of them describes the session before it: when it answers late (the provider that started it may be gone, so its
 * own `active` flag does not stop it) it must not write that old answer over `lastAnswer`, which the sign-in or sign-out has just set (a new provider, mounted by a change of language, would start
 * from "nobody" until the confirming read arrives).
 */
let epoch = 0;

/** A failed read of the session is tried again after these waits (a dropped connection or a restarting server must not leave a member looking signed out until the next page). */
const RETRY_AFTER_MS = [1500, 4000] as const;

export function SiteSessionProvider({ children }: { children: ReactNode }) {
  const api = useMemo(() => new ApiClient(), []);
  const [account, setAccount] = useState<CurrentAccountResponse | null>(lastAnswer.account);
  const [staff, setStaff] = useState(lastAnswer.staff);
  const [failed, setFailed] = useState(lastAnswer.failed);
  const [ready, setReady] = useState(lastAnswer.ready);
  const signedIn = account !== null;

  const refresh = useCallback(() => {
    let active = true;
    let timer: number | undefined;
    // Known (either way) once the first answer or failure is in: the phone tab bar shows then (see site.css).
    const known = () => {
      document.documentElement.dataset['lsSession'] = 'ready';
      if (active) setReady(true);
    };
    const read = (attempt: number) => {
      const started = epoch;
      loadCustomerSession(api)
        .then((session) => {
          const next = session.kind === 'customer' ? session.account : null;
          const isStaff = session.kind === 'workforce';
          if (started === epoch)
            lastAnswer = { account: next, staff: isStaff, failed: false, ready: true };
          if (active) {
            setAccount(next);
            setStaff(isStaff);
            setFailed(false);
          }
          known();
        })
        // A failed read keeps what was known (nobody, on a first read: sign-in is always reachable) and says it failed, then tries again.
        .catch(() => {
          if (!active) return;
          if (started === epoch) lastAnswer = { ...lastAnswer, failed: true, ready: true };
          setFailed(true);
          known();
          const wait = RETRY_AFTER_MS[attempt];
          if (wait !== undefined) timer = window.setTimeout(() => read(attempt + 1), wait);
        });
    };
    read(0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [api]);

  useEffect(() => {
    // A provider that starts from a known answer shows the phone tab bar at once (the cleanup of the one before removed the mark).
    if (lastAnswer.ready) document.documentElement.dataset['lsSession'] = 'ready';
    let cancel = refresh();
    const changed = () => {
      cancel();
      cancel = refresh();
    };
    window.addEventListener(SITE_SESSION_CHANGED, changed);
    return () => {
      cancel();
      window.removeEventListener(SITE_SESSION_CHANGED, changed);
      delete document.documentElement.dataset['lsSession'];
    };
  }, [refresh]);

  const value = useMemo<SiteSession>(
    () => ({
      signedIn,
      staff,
      failed,
      account,
      api,
      ready,
      markSignedOut: () => {
        epoch += 1;
        lastAnswer = { account: null, staff: false, failed: false, ready: true };
        setAccount(null);
        setStaff(false);
        setFailed(false);
      },
      markSignedIn: (member) => {
        epoch += 1;
        lastAnswer = { account: member, staff: false, failed: false, ready: true };
        setAccount(member);
        setStaff(false);
        setFailed(false);
        setReady(true);
      },
    }),
    [signedIn, staff, failed, account, api, ready],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
