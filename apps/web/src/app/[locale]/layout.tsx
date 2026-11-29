import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Inter, Playfair_Display } from 'next/font/google';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import {
  FX_COOKIE,
  MOTION_PREPAINT_SCRIPT,
  NAV_GROUPS_COOKIE,
  parseNavGroupCookie,
  parseSidebarCookie,
  ShellPreferencesProvider,
  SIDEBAR_COOKIE,
} from '@lucy-spa/ui';
import '@lucy-spa/ui/tokens.css';
// Seasonal presets (docs/UXUI_REDESIGN_DESIGN.md 20): inert until an element carries data-season (set below, S5).
import '@lucy-spa/ui/season.css';
import '@lucy-spa/ui/season-decor.css';
import '@lucy-spa/ui/season-art.css';
import '@lucy-spa/ui/season-preview.css';
import '@lucy-spa/ui/base.css';
import '@lucy-spa/ui/components.css';
import '@lucy-spa/ui/shell.css';
import '@lucy-spa/ui/staff.css';
import '@lucy-spa/ui/site.css';
import '@lucy-spa/ui/customer.css';
import '@lucy-spa/ui/customer-pages.css';
import '@lucy-spa/ui/components-v2.css';
import '@lucy-spa/ui/chrome-v2.css';
import '@lucy-spa/ui/pages-v2.css';
// Session 10: the interaction states of every area, loaded last.
import '@lucy-spa/ui/foundation-v2.css';
// Session 10 page work (Steps 4-6): one sheet per area, imported by the area layouts ((site)/layout.tsx for the customer
// sheets, workforce/layout.tsx for the staff sheets, season-preview/page.tsx for the customer home), so they load after the
// foundation and only in their own area.
import { getDictionary } from '../../i18n/dictionaries';
import { Suspense } from 'react';
import { ListUrlRecorder, RouteHistoryTracker } from '../../components/navigation/page-back';
import { PrepaintScript } from '../../components/navigation/prepaint-script';
import { isLocale, locales } from '../../i18n/locales';
import { ADMIN_HIDE_COOKIE, seasonRootAttributes } from '../../lib/season-core';
import { fetchActiveSeason } from '../../lib/season-server';
import '../globals.css';

// Designed for Vietnamese (stacked diacritics); self-hosted by next/font at build time.
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-be-vietnam-pro',
});

// Display and italic face (season greetings, legacy headings): Vietnamese subset so every stacked mark (ố ế ữ ặ ỗ ợ)
// draws in the font itself, self-hosted by next/font; never a system serif.
const playfairDisplay = Playfair_Display({
  subsets: ['latin', 'vietnamese'],
  // 400 is the h1-h3 weight of the public site and member area (Owner decision 2026-10-04, earlier 500/600); 500 and 600 stay loaded for the logo wordmark, the seasonal greetings and emphasis.
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
  // Only the season greetings use it: never preloaded on a page that does not show one.
  preload: false,
  variable: '--font-playfair-display',
});

// The ONE face of the customer interface (Owner, 2026-10-22, the approved v2 design, DESIGN.md 18.0.3): Inter, the variable file (weight 100 to 900, so the 400, 500 and 600 of the
// system are real masters, never a synthetic bold), upright and italic (the `<em>` of an Owner-written page). The latin-ext and Vietnamese subsets hold every stacked mark and the
// dong sign. Preloaded because the home h1 draws in it above the fold and a swap after the first paint would flash the heading in another face (SMOOTHNESS_QA.md); `next/font`
// adds the size-adjusted fallback so the swap does not move the layout. Only the customer site reads it (the counter and the admin keep Be Vietnam Pro until their own stage);
// Playfair Display stays for the season greetings only.
const inter = Inter({
  subsets: ['latin', 'latin-ext', 'vietnamese'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: true,
  variable: '--font-inter',
});

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

// Owner bug 2026-10-06 (tab bar labels cut off at the bottom): a page wider than the screen made the phone browser zoom
// out to fit it, which leaves the layout viewport (where the fixed bar is anchored) taller than the visible screen.
// `minimumScale: 1` forbids that zoom-out (the visitor can still zoom in), and the site frame clips horizontal overflow.
// `viewportFit: 'cover'` (back after cdde1cf dropped it): without it Android Chrome and the iPhone keep the page above their
// system bar and leave a thin strip of their own below the tab bar (Owner 2026-10-06, after cdde1cf). The page covers the
// whole screen, the bar's opaque background reaches the bottom edge and the bottom inset is padding inside it.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  viewportFit: 'cover',
  // The on-screen keyboard shrinks the page (the shell then ends above it) instead of covering it.
  interactiveWidget: 'resizes-content',
  // Light only (Owner, 2026-10-18): the device setting never changes the app; the browser bar takes the white page base.
  // The favicon is the one exception: it follows the device through `media` on its links (see the head below).
  colorScheme: 'light',
  themeColor: '#ffffff',
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dictionary = getDictionary(locale);
  return {
    title: dictionary.title,
    description: dictionary.description,
    // Not indexable unless a page says otherwise: only the home page, the service list and a service's page do
    // (lib/public-metadata.ts); the member area, the sign-in pages and the staff area stay out of every index.
    robots: { index: false, follow: false },
  };
}

/** Document root shared by the public page and the workforce area. */
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dictionary = getDictionary(locale);
  // The active season (cached 60 s, fail closed) and this device's cookies, read in parallel (rbp async-parallel).
  const [season, jar] = await Promise.all([fetchActiveSeason(locale), cookies()]);
  const adminHidden = jar.get(ADMIN_HIDE_COOKIE)?.value === 'off';
  // The visitor's effects switch is known on the server, so the CSS-only hero sequence is off from the first paint (data-ls-fx).
  const effectsOff = jar.get(FX_COOKIE)?.value === 'off';

  return (
    // MotionGate marks <html> (data-ls-motion) after hydration; for data saver and low-memory devices the inline script below
    // sets the same mark before the first paint. That attribute is not in the server markup, so this element alone may differ
    // from it at hydration (rbp rendering-hydration-suppress-warning; one level deep, children are still checked).
    <html
      lang={locale}
      className={`${beVietnamPro.variable} ${playfairDisplay.variable} ${inter.variable}`}
      {...seasonRootAttributes(season, adminHidden)}
      {...(effectsOff ? { 'data-ls-fx': 'off' } : {})}
      suppressHydrationWarning
    >
      <head>
        <PrepaintScript code={MOTION_PREPAINT_SCRIPT} />
        {/* The owner's favicon pack (public/): the tab icon follows the browser's colour scheme through `media`, with no
            script. Do not add a media-less `rel="icon"` (such as /favicon.ico with sizes="any"): Chrome and Edge then
            keep that one and ignore the dark PNG. Dark comes first so that a browser that ignores `media` ends on the
            light icon; /favicon.ico stays in public/ as the root fallback for agents that do not read links. */}
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-dark-32.png"
          media="(prefers-color-scheme: dark)"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-light-32.png"
          media="(prefers-color-scheme: light)"
        />
        <link rel="apple-touch-icon" sizes="180x180" href="/favicon-light-180.png" />
      </head>
      {/* One token source for every area (DESIGN.md D1, session 10): the v2 tokens on the whole document. */}
      <body data-ui="v2">
        <a className="skip-link" href="#main-content">
          {dictionary.skipToContent}
        </a>
        <RouteHistoryTracker />
        {/* Reads the query, so it renders on the client only, inside its own boundary (C70: lists reopen as they were left). */}
        <Suspense fallback={null}>
          <ListUrlRecorder />
        </Suspense>
        {/* The staff sidebar's remembered state (cookies), so it renders collapsed or with its groups open from the first paint. */}
        <ShellPreferencesProvider
          collapsed={parseSidebarCookie(jar.get(SIDEBAR_COOKIE)?.value)}
          groups={parseNavGroupCookie(jar.get(NAV_GROUPS_COOKIE)?.value)}
        >
          {children}
        </ShellPreferencesProvider>
      </body>
    </html>
  );
}
