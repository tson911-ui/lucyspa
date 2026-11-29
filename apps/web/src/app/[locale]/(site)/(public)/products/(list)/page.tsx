import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ProductsView } from '../../../../../../components/public/products-view';
import { isLocale } from '../../../../../../i18n/locales';
import { productsMetadata } from '../../../../../../lib/public-metadata';
import {
  fetchOnlineOpen,
  fetchPublicCampaigns,
  fetchPublicSite,
} from '../../../../../../lib/public-site';
import { loadProductsList } from '../../../../../../lib/products-list';
import {
  lastPage,
  pageSizeOf,
  productsHref,
  productsStateOf,
} from '../../../../../../lib/public-products-core';

interface ProductsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return productsMetadata(locale, productsStateOf(await searchParams));
}

export default async function ProductsPage({ params, searchParams }: ProductsPageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const state = productsStateOf(await searchParams);
  // The running campaigns are read beside the list; when they cannot be read the page simply shows none.
  // The shop profile is read beside them for the account section the Owner may have placed on this page (remembered for a minute like every public read; a profile that could not be read draws none).
  const [{ data, facets, limited }, campaigns, onlineOpen, site] = await Promise.all([
    loadProductsList(locale, state),
    fetchPublicCampaigns(locale),
    fetchOnlineOpen(),
    fetchPublicSite(locale),
  ]);
  const size = pageSizeOf(state);
  // A page past the end (a stale link, or products that were taken down) goes to the last page that exists.
  if (
    data &&
    data.items.length === 0 &&
    data.total > 0 &&
    state.page > lastPage(data.total, size)
  ) {
    redirect(productsHref(locale, { ...state, page: lastPage(data.total, size) }));
  }
  return (
    <ProductsView
      locale={locale}
      data={data}
      state={state}
      facets={facets}
      limited={limited}
      campaigns={campaigns}
      onlineOpen={onlineOpen}
      faq={site?.cosmeticsFaq ?? null}
    />
  );
}
