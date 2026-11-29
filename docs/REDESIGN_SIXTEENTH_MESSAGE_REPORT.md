# Sixteenth pasted message (Owner, 2026-11-02): compact header group, Taste review of the pages

Final build `4jFD_mG4noEj8Iyd9cw4L` (Edge headless, production web 3100, scratch API 3101 and scratch DB; local, uncommitted, not deployed). Earlier builds `-upAhMqq8T-8YUumckYG_` and `Cmz7-_lTUGviirU-cay7w` are NOT final for the fixed code. Evidence: `docs/redesign/lucyspa-all-pages/SKILL_COVERAGE.md` "tin nhắn thứ mười chín"; images and logs `.local/v2/ow49/out/` (`b1/`, `b2/`) and `.local/v2/ow48/out/walk/`.

## What changed

- **Header end group** (the Owner's screenshot showed the 35 px rule too loose; the rule is withdrawn): EN | VI as one language group, then the cart, then the account; 4 px between boxes (`--ls-end-gap`), 12 px more after the group only when the chosen language is the circle drawn last (`--ls-end-circle-extra`), icons bag 24 / figure 22 px (`--ls-end-icon-cart` / `-account`, **in px**: as rem they drew 48 / 44 px at root 200 % and the bag sat 5.8 px low; fixed and rebuilt in this build). Visible gaps: EN to VI 14.5 / 17.1 px (VI / EN), group to cart 28.3 / 29.4 px, cart to account 28.2 px (were 35 px each). Chosen by eye from four injected-CSS variants (`ow49/proto.py`). Boxes 40 / 44 px, LUCY centred, flush account menu, mobile bar unchanged.
- **Three real imbalances found by the Taste review and fixed:** (1) services tabs: one scrolling row up to 30 rem (and below 1024 px at a large text size), no lone "Massage"; `ChipRail` brings the chosen chip into view; (2) member tier table: the last column has a 4.75 rem least width under 26 rem of card, so all heads break in two lines at 360 to 430 px; (3) related services: one to three cards keep the quarter-row width and are centred as a group from 1024 px (`data-count`).
- Taste review by eye: 36 VI states (build `G_PHVjkMh3zfo3coblZ6B`), 24 EN states (build `-upAhMqq8T-8YUumckYG_`) and the last 12 EN states (03b, 05b, 08, 09, 10, 13, 15, 18, 21, 22, 32, 42b) at 1440 and 390 on the final build (`.local/v2/ow48/out/walk/montage-e-1…4.png`): nothing new found. Kept by decision: order-status chips wrap three and two on a phone; booking technician cards two by two.
- Tests migrated, not loosened: `owner-2026-11-02-fifteenth-css.test.ts` replaced by `owner-2026-11-02-sixteenth-css.test.ts`; the fourteenth's tools-gap test kept only for the count's pointer-events; `public-pages.test.tsx` expects `data-count`; `order.py` criteria changed (old: three equal 35 px gaps; new: language group tightest, other two within 6 px, none above 32 px, 4 px boxes, icons one visual size).
- No migration, no API, no permission, no POS or admin change.

## Tests on `4jFD_mG4noEj8Iyd9cw4L`

- Batch 1 (header and icons): `order.py` header part normal VI 642 / 642, EN 642 / 642; root 200 % VI 224 / 224, EN 224 / 224 (the 32 failures of the previous build are gone); reduced motion VI 642 / 642, EN 642 / 642; `wordmark.py` VI 48 / 48, EN 48 / 48; `fixes.py` (tabs, tier, related) VI 96 / 96, EN 95 / 95, 200 % 88 / 88 each.
- Batch 2 (regression): `order.py` all parts normal VI 1024 / 1024, EN 1024 / 1024; `auth-eighth.py` 536 / 536 per language; `entries.py` 1440 and 390 in both languages ALL OK; `cta-wait.py` VI and EN ALL OK; `chrome-nav.py` 18 / 18 at 1440 and 18 / 18 at 390; `header-walk.py` 186 rows, 0 failed; page walk 144 / 144 normal and 144 / 144 at root 200 % (no sideways overflow, one h1; 20 booking rows report no HTTP status because the rig clicks through them).
- Unit (earlier, source unchanged since except the px tokens re-checked by the two CSS tests 10 / 10): ui 776 / 776, web public + shop + i18n 134 / 134, `tsc`, ESLint, Prettier clean on changed files.

## Open, not done, not claimed

- Not run: DOM audit; `order.py` root 200 % for the non-header parts; `header-shrink.py` (known stale criteria, see the fourteenth message).
- The walk's "CUT" flag (clipped text with overflow hidden, mostly carousels and chips) was not triaged row by row; the images were looked at instead.
- Safari, Firefox, real devices, soft keyboard, screen readers, frame rate, a real browser's 200 % text setting: not used.
- The numbers 4 px, 12 px, 24 / 22 px, 30 rem, 4.75 rem, 26 rem are mine, not approved. The Cosmetics banner copy and CTA stay pending the Owner. No large design proposal this time.
