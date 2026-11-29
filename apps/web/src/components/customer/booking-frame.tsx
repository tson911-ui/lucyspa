'use client';

import { ToastProvider } from '@lucy-spa/ui';
import type { ReactNode } from 'react';
import { RequireCustomer, useCustomer } from './session';

/**
 * The frame of the stand-alone booking page (`/{locale}/booking`, Owner, 2026-11-02): the member guard (a visitor who is not signed in goes to the sign-in page and
 * comes back here with the query kept), then the page, which draws its own `main`. There is no account shell, sidebar, title band or "overview" frame around it: the page
 * is the shared site header, the booking flow and the shared footer. The toast region answers an action that can be undone (removing a guest: "Hoàn tác").
 */
export function BookingFrame({ children }: { children: ReactNode }) {
  const { t } = useCustomer();
  return (
    <RequireCustomer>
      <ToastProvider regionLabel={t.common.toastRegion} dismissLabel={t.common.close}>
        {children}
      </ToastProvider>
    </RequireCustomer>
  );
}
