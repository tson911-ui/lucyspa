import { useUrlState, type DataTablePaging } from '@lucy-spa/ui';
import { useMemo } from 'react';
import type { CustomerDictionary } from '../../i18n/customer';
import { memberPagingLabels } from './member-format';

/** The member lists show 20 rows a page (DESIGN.md 8.8). */
export const MEMBER_PAGE_SIZE = 20;

const atLeastOne = (value: number) =>
  Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1;

/**
 * The page of one member list, kept in the address bar under `param` (wig: list state in the URL): Back from a booking returns to the
 * same page, and a reload or a shared link opens it. Two lists on one screen use two names ("upcomingPage", "historyPage").
 */
export function useUrlPage(param: string): [number, (page: number, replace?: boolean) => void] {
  const defaults = useMemo(() => ({ [param]: 1 }), [param]);
  const options = useMemo(
    () => ({
      normalize: (state: Record<string, number>) => ({
        ...state,
        [param]: atLeastOne(state[param] ?? 1),
      }),
    }),
    [param],
  );
  const [state, update] = useUrlState<Record<string, number>>(defaults, options);
  return [
    state[param] ?? 1,
    (page: number, replace = false) => update({ [param]: atLeastOne(page) }, { replace }),
  ];
}

/**
 * One choice of a short list (a state filter), kept in the address bar under `param` like the page: Back/Forward, a reload and a shared link keep it.
 * A value that is not one of `values` (an edited address) falls back to `fallback`; the fallback is not written to the address.
 */
export function useUrlChoice<T extends string>(
  param: string,
  values: readonly T[],
  fallback: T,
): [T, (value: T) => void] {
  const defaults = useMemo(() => ({ [param]: fallback }), [param, fallback]);
  const options = useMemo(
    () => ({
      normalize: (state: Record<string, string>) => ({
        ...state,
        [param]: values.includes(state[param] as T) ? (state[param] as string) : fallback,
      }),
    }),
    [param, values, fallback],
  );
  const [state, update] = useUrlState<Record<string, string>>(defaults, options);
  return [(state[param] as T | undefined) ?? fallback, (value: T) => update({ [param]: value })];
}

/** Pager of a client-side member list: 20 rows a page, the page in the address bar under `param`. */
export function useMemberPaging(
  t: CustomerDictionary,
  list: string,
  param = 'page',
): DataTablePaging {
  const [page, setPage] = useUrlPage(param);
  return {
    page,
    pageSize: MEMBER_PAGE_SIZE,
    onPageChange: setPage,
    labels: memberPagingLabels(t, list),
  };
}
