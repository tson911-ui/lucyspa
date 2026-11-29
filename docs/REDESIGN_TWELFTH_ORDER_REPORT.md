# Twelfth order (Owner, 2026-10-29): hamburger panel, larger wordmark, smaller type and controls

Final build `Zo4s_5nOTyP03dIYY1k8B` (Edge headless, production build, scratch DB; nothing committed, pushed, deployed or written to the shop). Contract: DESIGN.md 18.5.1 "Twelfth order". Scope: customer pages 01 to 32 and 42 (with 03b, 05b, 42b), VI and EN; POS, admin and Step 6 untouched.

## What changed

- **Bottom tab bar removed** (component, CSS, tokens, view-transition names, tests). Below 1024 px the header is hamburger, "LUCY", account (and cart); "EN | VI" left the bar. Breakpoint 1024 px is my decision (the tab bar's width), not the Owner's words.
- **Panel** (`MobileMenu`, `PublicMobileMenu`): left sheet `min(20rem, 86vw)` over a scrim, entries from `menuItems` by session (a member now also sees Mỹ phẩm: six), `BookingLink` for "Đặt lịch", Tiếng Việt / English keeping path and query, current entry `#782B37` with white words. Modal: page `inert`, scroll locked and given back, focus in / trapped / returned, Escape, close button, scrim, new page and a 1024 px window close it. GSAP presence (`menuPresence`), reduced motion shows and hides at once. Destinations prefetched through invisible links (`.ls-mm-prefetch`).
- **Wordmark** "LUCY" 600, 0.14em, 26 / 30 / 34 px. **Type by tokens:** page titles 24 / 26 / 28 (was 26 to 44), section titles and home card titles 22 / 24 / 26, hero 28 / 34 / 40 kept, prices 17, labels 15, fields 16. **Controls:** `--ls-control-h` 44 px (phone, touch) / 40 px (mouse from 1024); standard button that high, large button 44 (was 52).
- Pins that named the bar or a fixed 44 px box were migrated with `Migration (Owner, 2026-10-29, second order)` comments; new `mobile-menu.test.tsx` (7). `scripts/uxui-page-audit.js` now accepts the sizes the new customer tokens define.

## Checked on the final build

- Panel 232 / 232 (116 per language, five widths); header 330 / 360 (30 rows of states 25 to 27 not runnable at the end: calendar prep found < 3 selectable days after midnight; 30 / 30 on build `_0Qk…`, not re-measured); matrix 224 rows clean; chain 50 / 55 (the known 8-step 0 ms scenario); booking x4, double press, staff, CTA wait, entries, session faults, draft, header jump, history, latency: as before.
- ui 732 / 732, web 1338 / 1338, `tsc` clean, eslint and prettier clean, `next-env.d.ts` untouched. DOM audit 962 to 851; one row +1 (`acct-book` 1440, stub aside cards 518 / 525 px).

## Open / not claimed

- The Owner's AEVI and Lucy images were not in the session (wordmark sizes not compared). Decisions to confirm: 1024 px breakpoint, Mỹ phẩm for members.
- slow-data stress: products to services draws its skeleton about 250 ms through the panel (4 of 5 pairs as before). Rig faults found and fixed (Playwright tap scrolls a sticky control, presses during a page transition are lost): not product faults.
- Safari, Firefox, real devices, screen readers, frame rate: not checked.
