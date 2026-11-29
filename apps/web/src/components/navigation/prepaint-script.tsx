'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

/**
 * The inline script that marks `<html>` before the first paint (data saver, low memory) must exist in the HTML the SERVER sends, and in the
 * hydration pass that has to match it. React cannot run a script it creates in the browser ("Encountered a script tag while rendering React
 * component", minified in production as error #441): that is exactly what happens when Next.js falls back to rendering the whole document in the
 * browser, which it does for a server error that no Suspense boundary holds (the error page, 44). A browser render therefore draws nothing here;
 * `MotionGate` marks `<html>` after hydration in that case, as it already does for every other page.
 */
export function PrepaintScript({ code }: { code: string }) {
  const sent = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
  return sent ? <script dangerouslySetInnerHTML={{ __html: code }} /> : null;
}
