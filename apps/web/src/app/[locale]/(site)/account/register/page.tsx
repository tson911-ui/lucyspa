import type { Metadata } from 'next';
import { CustomerRegisterScreen } from '../../../../../components/customer/screens/auth';
import { isLocale } from '../../../../../i18n/locales';
import { authLegal } from '../../../../../lib/customer/auth-legal';
import { authPageMetadata } from '../../../../../lib/customer/page-metadata';
import { fetchPublicSite } from '../../../../../lib/public-site';

export function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  return authPageMetadata(params, (auth) => auth.registerTitle);
}

// The registration has no footer, so the published terms and privacy pages are linked inside the form (the shop profile is the footer's own read, remembered for a minute).
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const legal = isLocale(locale) ? authLegal(locale, (await fetchPublicSite(locale))?.pages) : null;
  return <CustomerRegisterScreen legal={legal} />;
}
