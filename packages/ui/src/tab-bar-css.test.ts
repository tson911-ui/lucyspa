import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Migration (Owner, 2026-10-29, second order): this file pinned the phone's bottom tab bar (in the flow below the scroller, five tabs, the raised booking tab, the bar stepping aside for the keyboard). The bar is
// gone: the menu, the booking entry and the language are the hamburger's panel (mobile-menu.tsx). What stays pinned is what the bar's removal must not break: the app shell below 1024 px (the scroller is the only
// scroll container and now fills the screen, keeping the bottom safe area itself), the frame's scroll code, the header surface and the viewport. New pins: no sheet and no component names the bar any more.
const css = readFileSync(new URL('site.css', import.meta.url), 'utf8');
const flat = css.replace(/\s+/g, ' ');

test('app shell below 1024 px: the scroller is the only scroll container, fills the screen and keeps the bottom safe area; there is no tab bar', () => {
  // The shell: a fixed-height column (vh, then svh, then dvh), the document never scrolls, the scroller scrolls.
  assert.ok(
    flat.includes(
      '@media (max-width: 1023.98px) { .ls-site { height: 100vh; height: 100svh; height: 100dvh; min-height: 0; overflow: hidden; }',
    ),
    'the shell is a fixed-height column',
  );
  assert.ok(
    flat.includes(
      '.ls-site-scroll { position: relative; display: flex; flex: 1; flex-direction: column; min-height: 0; overflow-x: hidden; overflow-y: auto;',
    ),
    'the scroller is the only scroll container',
  );
  // With no bar under it the scroller ends at the screen's edge, so the bottom safe area (a home indicator) is its own padding.
  assert.match(css, /\.ls-site-scroll \{\s*padding-block-end: var\(--ls-safe-bottom\);/);
  // From 1024 px the wrapper changes nothing: the document scrolls as before.
  assert.ok(flat.includes('.ls-site-scroll { display: contents; }'));
  // The room that was kept for the bar is gone: no bar height token use, no document scroll padding for it.
  assert.ok(!flat.includes('html:has(.ls-tab-bar)'));
  assert.ok(!flat.includes('padding-block-end: calc(var(--ls-tab-bar-h)'));
  assert.ok(!flat.includes('--ls-fab-base: calc(var(--ls-tab-bar-h)'));
});

test('no stylesheet and no component of the customer site names the bottom tab bar', () => {
  const sources = [
    'site.css',
    'chrome-v2.css',
    'foundation-v2.css',
    'pages-v2.css',
    'customer-boutique.css',
  ];
  for (const file of sources) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(
      text,
      /\.ls-tab-bar|ls-tab-bar\)|--ls-tab-bar-h/,
      `${file} has no tab bar rule`,
    );
  }
  const frame = readFileSync(
    new URL('../../../apps/web/src/components/public/site-page-frame.tsx', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(frame, /PublicTabBar|TabBar/);
  const kit = readFileSync(new URL('site.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(kit, /export function TabBar|TabBarItem/);
});

test('the site frame puts everything in the one scroller and the scroll code follows it', () => {
  const frame = readFileSync(
    new URL('../../../apps/web/src/components/public/site-page-frame.tsx', import.meta.url),
    'utf8',
  );
  const scrollerAt = frame.indexOf('data-ls-scroll');
  assert.ok(scrollerAt > 0, 'the scroller is marked');
  assert.ok(frame.indexOf('<SiteScrollManager') > scrollerAt);
  // No scroll reader of the customer pages looks at the window alone.
  // Migration (2026-10-27): the scroll lock moved out of overlay.tsx into scroll-lock.ts so the phone's bottom sheet (popover.tsx) shares it. Old requirement: overlay.tsx follows the scroller. New requirement: the module
  // that locks the scroll for overlay.tsx and popover.tsx follows it (the same `findScroller`), so no lock looks at the window alone.
  for (const file of ['contact-fab.tsx', 'scroll-lock.ts']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(source, /from '\.\/scroller'/, `${file} follows the scroller`);
  }
  // Reveal no longer reads the scroll at all (session 10, G2: a plain wrapper), so it has nothing to follow.
  const reveal = readFileSync(new URL('reveal.tsx', import.meta.url), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  assert.doesNotMatch(reveal, /scroller|scroll|IntersectionObserver|addEventListener/i);
});

test('the header glass hides the text behind it', () => {
  const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
  const mix = /--ls-header-glass-mix:\s*(\d+)%/.exec(tokens);
  assert.ok(mix && Number(mix[1]) >= 94, 'the header surface is at least 94 % opaque');
});

test('the page covers the whole screen (viewport-fit=cover) and can never be zoomed out, so the shell reaches the bottom edge and stays on screen', () => {
  const layout = readFileSync(
    new URL('../../../apps/web/src/app/[locale]/layout.tsx', import.meta.url),
    'utf8',
  );
  assert.match(layout, /viewportFit:\s*'cover'/);
  // A page wider than the screen makes the phone zoom out, which strands the fixed hamburger panel off the visible screen.
  assert.match(layout, /minimumScale:\s*1/);
  assert.match(css, /\.ls-site \{[^}]*overflow-x:\s*clip;/);
});
