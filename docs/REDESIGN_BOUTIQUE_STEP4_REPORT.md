# Customer boutique redesign: Step 4 report (28 cart, 29 empty, 30 checkout, 31 pay-pending, 32 success, 42 ticket), 2026-10-21

**Status: APPROVED by the Owner on 2026-10-22 as reported (interface and the checks listed here only); local, uncommitted, not deployed.** Authority: DESIGN.md 18 (18.5.3 pages, 18.5.4 header and announcement bar, 18.8 C35 to C50). Merged Owner directives of the same day: page `#F5F5F7` with white surfaces and burgundy `#782B37`; Newsreader (titles) + Noto Serif (the rest), customer site now; new sticky header; admin-managed announcement bar. Build `RkXD_WPKdKqoaiFpJRiyE`, web `http://localhost:3100`, scratch API 3101 (DB `lucy_spa_uxaudit_20261001`).

## What changed

- **Six pages** built from the PNG pairs (kit classes `ls-sh-*`, `ls-pay-*`, `ls-os-*`, `ls-ok-*`, `ls-tk-*`). The order page shows the real PayOS QR from the order's own payment, and the success view only when the order is really paid. Business logic, API and data of the shop are untouched.
- **Colours/fonts:** one token `--ls-customer-page` (#F5F5F7); warm cream hover/pressed fills retuned to neutral greys (C48); popup, auth cards, header solid white. Newsreader + Noto Serif via `next/font`; heading line height 1.25 (C50). POS/admin keep Be Vietnam Pro: **not yet switched (their own stage)**.
- **Header:** sticky white bar, centred wordmark, Dịch vụ + Mỹ phẩm, EN | VI, Đặt lịch, account, cart; notifications in the account menu. The reference header image is **missing from the repo** (C46).
- **Announcement bar, admin-managed ("Dải thông báo" tab, Website admin):** switch + seconds (3 to 30), up to 20 messages (VI/EN text, own link label + address, on/off, reorder, delete), live preview in the drawer, validation, audit events. Customer: enabled messages in saved order, own link each, crossfade, pause on hover/focus/hidden tab, still under reduced motion, hidden with no gap when off or empty. The earlier facts-based source is removed.
- **Docs unified:** DESIGN.md (18.4, 18.5.3, 18.5.4, 18.8 C45 to C50, 18.9), CLAUDE.md bullet, banners in every bundle file, SKILL_COVERAGE rows 28 to 32 and 42 + Step 4 section.

## Migration, API, permissions

- **Migration `20261217000000_website_announcements`** (additive: `website_announcements`, `website_announcement_settings` created OFF; no seed, no permission change). Applied to the **scratch DB only**. Production: not applied; guide `docs/DEPLOY_ANNOUNCEMENT_BAR.md`.
- API: `/api/v1/website/announcements` (list, get, create, `:id/update`, `:id/enabled`, `reorder`, `settings`, `:id/delete`; `MANAGE_WEBSITE_CONTENT`, global only, versioned, audited) and public `GET /api/v1/public/website/announcements?locale=` (anonymous, cache 10 s). New error `ANNOUNCEMENT_LIMIT`.

## Tests

- web 1276, ui 588, api 438 pass (api not rerun in round 2: no API change) (165 integration skipped without opt-in), `announcement.integration.test.js` **passes on the scratch DB** (real: permission, validation, order, limit, settings, public reads, DB checks), tsc, prettier clean. Browser, all on the final build: `s4-probe` 246/246, `s4-fonts-probe` 365/365, `s4-colors-probe` 216/216, `s4-header-probe` 94/94, `announce-e2e` 35/35 (real admin UI to real customer page).
- **Migrated tests (old assertion, requirement, new assertion):** facts-based announcement tests (source retired by the Owner) now test the admin source; `tokens-v2` / `customer-boutique-css` (cream page, glass header, popup tint) now grey page, white surfaces, neutral steps, solid header; `site-nav`, `account-menu`, `site-frame` (header content); `s10-shop` / `shop-screens` (PayBar, old shop classes) now `ls-sh-*`; the `mask-image` ratchet narrowed to one selector (09 picture edge). No assertion weakened, no baseline deleted.
- Evidence kinds: scratch REAL = admin UI, API, DB, customer pages, cart, checkout quote. STUB (not integration-tested) = pay-pending, success and ticket order reads, made-up QR string.

## UX gate note

Opened 12 page shots at 1440/390, 4 shared-page shots, the admin shots and the two video sheets (header top, scroll down/up, rotation, hover pause: header top 0 and height 85/56 px constant). 130 % and 200 % text checked by `s4-fonts-probe` (chip rail excluded as a deliberate scroller). DOM audit on 6 public pages: counts in SKILL_COVERAGE, all shared header/footer classes. Videos: `.local/boutique/final4/video-header-1440.mp4`, `video-header-390.mp4`.

## Open questions for the Owner (pending, nothing approved by the implementer)

C46 header look and the missing reference image; C48 retuned grey fills; C50 heading line height. C47 and C49 are decided (round 2); the full mapping is DESIGN.md 18.8, "C46 to C50 in full".

## Not done / not checked

Real payment, order, register, booking; real PayOS; real devices, Safari, Firefox; fps and trace; safe-area. Lint: 8 untracked files under `.claude/skills/` fail `no-require-imports` (not part of this Step).

## Round 2 (2026-10-21, build `RkXD_WPKdKqoaiFpJRiyE`): Owner's list before approval + interaction direction

- **Done:** "Tin trước" added (3 controls, strong hover/pressed/focus ring inside the circle); printed ticket = ticket only (measured in print media, `ticket-print.pdf`); C46 to C50 as one table with a row per choice (DESIGN.md 18.8); tsc, lint, format below; header reference image: **not available** (0 user images in the session, none in the repo), asked again.
- **Interaction (Step 4 group only, DESIGN.md 18.5.5):** cart badge pop, confirmed-total glow, returning-line rise, same-size loading placeholders, notice and check settle, header "Đặt lịch" light band. `motion-cart-probe` 27/27 (real scratch cart, quick taps, reduced motion, effects off, slow network CLS 0.000 and 0.002, Back/Forward). Videos: `video-motion-cart-1440.mp4`, `-390.mp4`, `video-header-1440.mp4`, `-390.mp4`.
- **Checks:** tsc 0 errors in ui, web, api, contracts, database; eslint on apps, packages and scripts 0 problems; `check-boundaries` pass; `pnpm format:check` clean. Whole-repo `pnpm lint` fails ONLY in 7 untracked CommonJS files of installed skills, untouched: `.claude/skills/brand/scripts/{extract-colors,inject-brand-context,sync-brand-to-tokens,validate-asset}.cjs` and `.claude/skills/design-system/scripts/{embed-tokens,generate-tokens,validate-tokens}.cjs` (16 errors: `@typescript-eslint/no-require-imports`, plus `no-unused-vars` at `generate-tokens.cjs:148`). Cause: the root TypeScript eslint config also lints these CommonJS scripts. Not excluded, not edited.
- **Owner fixes 2026-10-22 (build `VH6UEnuJ4yJiG4hO3JJWo`):** ticket shows "Đơn giá / Số lượng / Thành tiền" per product (API `unitPriceVnd`, `quantity`, `grossVnd`, nothing recomputed; VI/EN; phone rows, 3 cells from 640 px; print hairline); header = "LUCY SPA" alone, centred on the whole bar, L kept in footer/sign-in card/favicon. Review found the footer L vanished (its `<use>` pointed at the header's drawing): now a 0x0 sprite in the header. `round3-probe` 337/337; web 1278, ui 590; tsc/eslint/format clean. Not opened: the PDF (no renderer); header reference image still missing.
- **Not built yet (next groups, after this report):** the other effects of the Owner's list (tab and chip sliding mark, card lift, FAQ heights, gallery, variants, booking steps, password indicator, copy feedback). No page other than the six is marked done; no fps claim.
