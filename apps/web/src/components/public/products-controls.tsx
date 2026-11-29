'use client';

import type { PublicProductCategory } from '@lucy-spa/contracts';
import { Pagination, PillChips, PillSelect, SearchInput } from '@lucy-spa/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { fill } from '../../i18n/fill';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import {
  PRODUCT_PAGE_SIZES,
  PRODUCT_PRICE_RANGES,
  PRODUCTS_LIST_ID,
  pageSizeOf,
  productsHref,
  withFilter,
  type ProductPageSize,
  type ProductPriceRange,
  type ProductsState,
} from '../../lib/public-products-core';

const SORTS = ['featured', 'newest', 'price_asc', 'price_desc'] as const;

/**
 * The state of the cosmetics list lives in the address bar: a change goes to the new address and the page is read again on the server, so a
 * filtered list can be shared and the Back button undoes it. Every control below only builds that address.
 */
function useProductsGo(locale: Locale) {
  const router = useRouter();
  return (next: ProductsState) => router.push(productsHref(locale, next), { scroll: false });
}

/** The search field (04-products PNG pair: the sidebar's first block on a desktop, the first control on a phone). */
export function ProductsSearch({ locale, state }: { locale: Locale; state: ProductsState }) {
  const text = getSiteText(locale).products;
  const router = useRouter();
  const [reading, startReading] = useTransition();
  // The box owns its text. `requested` is the last text asked for (not only the one the page has drawn): a clear pressed while the search for
  // the typed text is still being read must not match the old address and be dropped. `value` is what the box is handed: it follows what the
  // person asked for, never an answer that lands late (a pending read for "abc" must not put "abc" back after the clear). The address is
  // adopted only when no read of ours is running and it is not what we asked for (Back, Forward, a reset from outside).
  const requested = useRef(state.q);
  const [value, setValue] = useState(state.q);
  useEffect(() => {
    if (reading || state.q === requested.current) return;
    requested.current = state.q;
    setValue(state.q);
  }, [reading, state.q]);
  return (
    <div role="search" aria-label={text.searchLabel}>
      <SearchInput
        value={value}
        label={text.searchLabel}
        clearLabel={text.searchClear}
        hint={text.searchPlaceholder}
        onSearch={(q) => {
          if (q === requested.current) return;
          requested.current = q;
          setValue(q);
          startReading(() => {
            router.push(productsHref(locale, withFilter(state, { q })), { scroll: false });
          });
        }}
      />
    </div>
  );
}

/**
 * The sort of the list: one choose-one control in the approved filter style (the top bar of a desktop; the last control of a phone). The trigger always shows the order in use; "\u0110\u1eb7t l\u1ea1i"
 * returns to the featured order. The choice is an address, so the list can be shared and Back undoes it (see `useProductsGo`).
 */
export function ProductsSort({
  locale,
  state,
  className,
}: {
  locale: Locale;
  state: ProductsState;
  className?: string;
}) {
  const text = getSiteText(locale).products;
  const go = useProductsGo(locale);
  return (
    <PillSelect
      {...(className ? { className } : {})}
      label={text.sortLabel}
      value={state.sort}
      noneValue="featured"
      showChosen
      align="end"
      resetLabel={text.pickerReset}
      doneLabel={text.filterDone}
      options={SORTS.map((sort) => ({ value: sort, label: text.sorts[sort] }))}
      onChange={(sort) => go(withFilter(state, { sort: sort as ProductsState['sort'] }))}
    />
  );
}

/** A sub-category is listed under its parent, one step in (the panel draws the step; a select could only use spaces). */
function categoryOptions(categories: readonly PublicProductCategory[]) {
  const top = categories.filter((category) => category.parentCode === null);
  return top.flatMap((category) => [
    { value: category.code, label: category.name },
    ...categories
      .filter((entry) => entry.parentCode === category.code)
      .map((entry) => ({ value: entry.code, label: entry.name, indent: true })),
  ]);
}

/**
 * The controls of a phone and a tablet (04-products mobile PNG): the search, then brand, category and sort as three selects in a row. A desktop
 * has the sidebar instead (the stylesheet shows one or the other). The brand and the category are links in the sidebar, selects here.
 */
export function ProductsToolbar({
  locale,
  state,
  brands = [],
  categories = [],
  showPrice = false,
}: {
  locale: Locale;
  state: ProductsState;
  /** The brands to choose from (two or more); none draws no brand select. */
  brands?: readonly { code: string; name: string }[];
  categories?: readonly PublicProductCategory[];
  /** The price select: only when the whole catalog is read, so a range is applied to all of it. */
  showPrice?: boolean;
}) {
  const text = getSiteText(locale).products;
  const go = useProductsGo(locale);
  const brandName = brands.find((brand) => brand.code === state.brand)?.name;
  const categoryName = categories.find((category) => category.code === state.category)?.name;
  // What is applied, as removable chips under the controls (the approved demo's row). The desktop's sidebar has its own reset, and this toolbar is not drawn there.
  const chips = [
    ...(state.brand && brandName
      ? [{ key: 'brand', name: text.brands, value: brandName, clear: { brand: '' } }]
      : []),
    ...(state.category && categoryName
      ? [{ key: 'category', name: text.categories, value: categoryName, clear: { category: '' } }]
      : []),
    ...(showPrice && state.price
      ? [
          {
            key: 'price',
            name: text.priceTitle,
            value: text.priceRanges[state.price],
            clear: { price: '' as const },
          },
        ]
      : []),
  ];
  return (
    <div className="ls-pl-tools">
      <ProductsSearch locale={locale} state={state} />
      <div className="ls-pl-selects">
        {brands.length > 1 ? (
          <PillSelect
            label={text.brands}
            value={state.brand}
            noneValue=""
            resetLabel={text.pickerReset}
            doneLabel={text.filterDone}
            options={[
              { value: '', label: text.allBrands },
              ...brands.map((brand) => ({ value: brand.code, label: brand.name })),
            ]}
            onChange={(brand) => go(withFilter(state, { brand }))}
          />
        ) : null}
        {categories.length > 0 ? (
          <PillSelect
            label={text.categories}
            value={state.category}
            noneValue=""
            resetLabel={text.pickerReset}
            doneLabel={text.filterDone}
            options={[{ value: '', label: text.allCategories }, ...categoryOptions(categories)]}
            onChange={(category) => go(withFilter(state, { category }))}
          />
        ) : null}
        {showPrice ? (
          <PillSelect
            label={text.priceTitle}
            value={state.price ?? ''}
            noneValue=""
            resetLabel={text.pickerReset}
            doneLabel={text.filterDone}
            options={[
              { value: '', label: text.allPrices },
              ...PRODUCT_PRICE_RANGES.map((range) => ({
                value: range,
                label: text.priceRanges[range],
              })),
            ]}
            onChange={(price) => go(withFilter(state, { price: price as ProductPriceRange | '' }))}
          />
        ) : null}
        <ProductsSort locale={locale} state={state} />
      </div>
      <PillChips
        label={text.activeFilters}
        clearLabel={text.filterReset}
        onClear={() => go(withFilter(state, { brand: '', category: '', price: '' }))}
        chips={chips.map((chip) => ({
          key: chip.key,
          text: chip.value,
          removeLabel: fill(text.removeFilter, { name: chip.name, value: chip.value }),
          onRemove: () => go(withFilter(state, chip.clear)),
        }))}
      />
    </div>
  );
}

/**
 * Numbered pages of the list; a page is a new address (and a new server read). The page size is chosen here when the whole catalog is
 * read (`sizes`); when only the API's own page of 20 is shown there is no choice.
 */
export function ProductsPager({
  locale,
  state,
  total,
  sizes = false,
}: {
  locale: Locale;
  state: ProductsState;
  total: number;
  sizes?: boolean;
}) {
  const text = getSiteText(locale).products.pager;
  const router = useRouter();
  return (
    <Pagination
      className="ls-prod-pager"
      pillSize
      page={state.page}
      pageSize={pageSizeOf(state)}
      total={total}
      pageSizes={PRODUCT_PAGE_SIZES}
      {...(sizes
        ? {
            onPageSizeChange: (pageSize: number) => {
              document.getElementById(PRODUCTS_LIST_ID)?.scrollIntoView({ block: 'start' });
              router.push(
                productsHref(locale, withFilter(state, { pageSize: pageSize as ProductPageSize })),
                { scroll: false },
              );
            },
          }
        : {})}
      onPageChange={(page) => {
        // The pager is at the bottom of the list: bring the top of the next page into view (works for the phone shell's scroller too).
        document.getElementById(PRODUCTS_LIST_ID)?.scrollIntoView({ block: 'start' });
        router.push(productsHref(locale, { ...state, page }), { scroll: false });
      }}
      labels={{
        nav: text.nav,
        first: text.first,
        previous: text.previous,
        next: text.next,
        last: text.last,
        pageNumber: text.pageNumber,
        summary: text.summary,
        pageSize: text.pageSize,
        pageSizeOption: text.pageSizeOption,
        locale,
      }}
    />
  );
}
