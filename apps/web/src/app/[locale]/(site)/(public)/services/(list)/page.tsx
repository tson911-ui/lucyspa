import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ServicesView } from '../../../../../../components/public/services-view';
import { isLocale } from '../../../../../../i18n/locales';
import { servicesMetadata } from '../../../../../../lib/public-metadata';
import { fetchPublicServices, fetchPublicSite } from '../../../../../../lib/public-site';
import { groupFilter } from '../../../../../../lib/public-site-core';

interface ServicesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ group?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: Pick<ServicesPageProps, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return servicesMetadata(locale);
}

export default async function ServicesPage({ params, searchParams }: ServicesPageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // The shop profile only adds the Owner's sentence under each group's name; a failed read leaves the banners without it.
  const [data, site] = await Promise.all([fetchPublicServices(locale), fetchPublicSite(locale)]);
  const { group } = await searchParams;
  return (
    <ServicesView
      locale={locale}
      data={data}
      group={data ? groupFilter(group, data.groups) : ''}
      site={site}
      proposals={process.env['LUCY_SERVICES_FAQ_PREVIEW'] === '1'}
    />
  );
}
