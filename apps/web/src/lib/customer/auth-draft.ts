import { useCallback, useSyncExternalStore } from 'react';

// The email a visitor typed on a sign-in, registration or reset form, kept for this tab only (sessionStorage, never the password or any other field).
// Back from "Quên mật khẩu", a reload, or the switch between sign-in and registration then finds it again instead of an empty field (Step 2 review
// finding, 9 of 9 visits lost it). It is read through `useSyncExternalStore`: the server and the first client render are empty (no hydration
// mismatch), the stored value arrives right after. Storage that is blocked (a private window) simply keeps nothing.

export const AUTH_EMAIL_KEY = 'ls-auth-email';
const CHANGED = 'ls-auth-email-changed';

/** The longest an email may be (the forms' own limit); anything longer in storage is ignored. */
const MAX = 320;

export function readEmailDraft(storage: Pick<Storage, 'getItem'> | null): string {
  try {
    const value = storage?.getItem(AUTH_EMAIL_KEY) ?? '';
    return value.length <= MAX ? value : '';
  } catch {
    return '';
  }
}

export function writeEmailDraft(
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null,
  value: string,
): void {
  try {
    if (value === '') storage?.removeItem(AUTH_EMAIL_KEY);
    else storage?.setItem(AUTH_EMAIL_KEY, value.slice(0, MAX));
  } catch {
    // Storage blocked: the form works, the value is only not kept.
  }
}

function subscribe(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener('storage', listener);
  };
}

/** What was typed while storage is blocked: the field still works, and a client-side Back still finds it. */
let memory = '';

const session = (): Storage | null => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

/** [the kept email, a setter that keeps it, a clearer for when the form has done its work]. */
export function useEmailDraft(): [string, (value: string) => void, () => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => readEmailDraft(session()) || memory,
    () => '',
  );
  const set = useCallback((next: string) => {
    memory = next;
    writeEmailDraft(session(), next);
    window.dispatchEvent(new Event(CHANGED));
  }, []);
  const clear = useCallback(() => set(''), [set]);
  return [value, set, clear];
}
