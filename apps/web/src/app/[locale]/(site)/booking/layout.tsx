import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BookingFrame } from '../../../../components/customer/booking-frame';
import { CustomerProvider } from '../../../../components/customer/session';
import { getCustomerDictionary } from '../../../../i18n/customer';
import { isLocale } from '../../../../i18n/locales';

interface BookingLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: BookingLayoutProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // The booking flow is a member's page: never indexed. Its tab title names the page ("Đặt lịch – Lucy Spa"), not the member area it left (2026-11-02).
  return {
    title: getCustomerDictionary(locale).meta.bookingTitle,
    robots: { index: false, follow: false },
  };
}

/**
 * The stand-alone booking page (Owner, 2026-11-02): outside the account layout, so no account shell or sidebar. It takes the member session provider and the guard (the page
 * still needs a member); the site frame (header, footer, route transition) is the `(site)` layout's.
 */
export default async function BookingLayout({ children, params }: BookingLayoutProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <CustomerProvider locale={locale}>
      <BookingFrame>{children}</BookingFrame>
    </CustomerProvider>
  );
}
