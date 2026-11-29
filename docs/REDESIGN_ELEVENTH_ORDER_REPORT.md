# Eleventh order (Owner, 2026-10-29): header of every customer page, home brand strip, home contact block

Final build `w2ncCAXYnWhrUVStSLdAY` (Edge headless, production build, scratch DB; nothing committed, pushed, deployed or written to the shop). Contract: DESIGN.md 18.5.1 "Eleventh order" (18.4 header superseded in part). Evidence and the lists of done / not done: `docs/redesign/lucyspa-all-pages/SKILL_COVERAGE.md` "Lệnh lần mười một"; tools and outputs `.local/v2/ow38/`.

## What changed

- **Header (all customer pages):** flat `#F5F5F7` at the top; white glass (`#FFFFFF` 82 %, 14 px blur, hairline, soft depth) once the page scrolls under the stuck bar; two layers behind the row faded by GSAP through `runMotion` (opacity, 300 ms, reversible); instant after a route change, Back, Forward, reload, reduced motion; right on the first paint (inline script, and CSS scroll-state in the quiet window). Wordmark "LUCY", 600, 0.16em, exactly centred. No filter, transform or backdrop-filter on the bar itself.
- **Brand strip:** no title, no frame, no corner; a `#782B37` band across the whole window; white logos (an opaque file becomes its own white silhouette; a solid block is not drawn); loop, speed and pauses unchanged.
- **Contact block:** moved (not copied) under the pair of cards: white, 24 px, three columns address / hours / phone, by its own width; the old sentence and button are gone. Order: pair, contact, services, strip, products.
- Removed keys `brandBandTitle`, `brandBandLabel`, `shopBandTitle`, `shopBandCta`; new `HeaderSurface`, `header-surface-core`, `header-prepaint`, `ContactBand`; migrated the pins that said "no scrolled state", "LUCY SPA", "white card", "no shadow", "logos never recoloured".

## Checked on the final build

- Header on 36 states (01–32, 03b, 05b, 42, 42b) × VI/EN × 1440/768/390: 216 / 216; account menu flush (0 px, edge ≤ 0.5 px) in 126 scrolled openings; motion probes 65 / 65; painted frames (screencast): 28 reloads (1947 frames) and 12 navigations / Back / Forward (1032 frames), 0 wrong.
- Whole regression on this build: matrix 224 rows clean, chain 50 / 55 (the 5 are the known 8-step 0 ms history scenario), entries, booking x4, double press, CTA wait, session faults, draft, header jump 9 / 9, history bursts.
- ui 726 / 726, web 1338 / 1338, `tsc` 0, eslint and prettier clean, `next-env.d.ts` untouched. DOM audit 983 → 962, no row up (home 41 → 32, 29 → 23, 28 → 22).

## Open / not claimed

- The Owner's contact-block image was not in the session (built from the written order); the admin's real logos could not be seen (scratch: 7 fixtures + 1 solid block, not drawn); Safari, Firefox, real devices, screen readers and a frame rate were not used.
- Decisions for the Owner: fixed order address / hours / phone; a switched-off item is not drawn; a custom fact stays on the contact page; 300 ms, 82 %, 14 px and 40 px/s are proposals, not approved numbers.
- Kept open, not from this order: the 8-step 0 ms history scenario (Chromium), the member pages' small "Đang tải…" lines, the draft kept on Back versus asked on a link, the missing per-service picture of PNG 23, the chat panel's missing entry point.
