import type { Metadata } from 'next';
import { CustomerLoginScreen } from '../../../../../components/customer/screens/auth';
import { isLocale } from '../../../../../i18n/locales';
import { authLegal } from '../../../../../lib/customer/auth-legal';
import { authPageMetadata } from '../../../../../lib/customer/page-metadata';
import { fetchPublicSite } from '../../../../../lib/public-site';

export function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  return authPageMetadata(params, (auth) => auth.loginTitle);
}

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// The page reads its own address on the server, so the sign-in card (with its notices) is in the first HTML. It has no footer, so the published terms and privacy pages are linked inside the form.
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Query>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const next = first(query['next']);
  const legal = isLocale(locale) ? authLegal(locale, (await fetchPublicSite(locale))?.pages) : null;
  return (
    <CustomerLoginScreen
      legal={legal}
      query={{
        next,
        expired: Boolean(first(query['expired'])),
        signedOut: Boolean(first(query['signedOut'])),
        activated: Boolean(first(query['activated'])),
        reset: Boolean(first(query['reset'])),
      }}
    />
  );
}
