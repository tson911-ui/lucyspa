# Seventh order (Owner, 2026-10-25): cards, choice rows, header, text links, sticky sidebars

Build `hZohkqqBUFensPg-2d5Zx` (production, `next start` on 3100 against the scratch API 3101), Edge headless, 1440 / 1280 / 1024 / 768 / 390, VI and EN, 200 % text, reduced motion, touch emulation. Recipes and images: `.local/v2/ow25/`. Contract: DESIGN.md 18.5.1 "Seventh order".

## What changed

- **Cards.** Cause of the jerk, confirmed on the previous build (computed style: products list 150 ms border only, services 320 ms): `customer-boutique.css` rule `... :is(.ls-pl-grid, .ls-pdp-rel-grid) .ls-pcard` (0,4,0) declared `transition: border-color` and out-ranked the card's own (0,3,0). Removed at its source. New tokens `--ls-dur-card-lift` 400 ms, `--ls-dur-card-zoom` 580 ms, `--ls-ease-card`; used by the services card, the home service tile, the related service card and every product card. Lift 5 px and zoom 1.035 unchanged. The name keeps its colour: two card rules removed, and the bare-link rule `a:not([class]):hover` (the name link covers the card) now excludes card names.
- **Choice rows** (tab tokens, 1 px line reserved): cosmetics filter rows, account sidebar and "Đăng xuất", the phone's list of places, `PillSelect` panel rows (so phone and tablet agree), language pills, account menu (`MenuItem.current` -> `aria-current`, from the path). Account button and round tools: pale pink with the burgundy line, no grey, no scale-up. A ticked box on a chosen row is white with a burgundy tick.
- **Text links**: colour of the words only (hover `--ls-brand-fill`, press deeper); pill/tint removed. Announcement link keeps a white layer (colour step impossible on the bar).
- **Sticky**: `--ls-side-top` / `--ls-side-max`; header-not-sticky cases (<= 560 px high, `data-fit`, 200 % text) handled.
- **Overview**: both rows `1.7fr / 1fr`.

## Measured (matched / differs / not checked)

- Matched: `cards-motion.py` 20/20 (lift 5 px over 394 ms in 24 frames, biggest frame 11 %; zoom 1.035, visible 500 ms of the nominal 580; reversal at 180 ms smooth; 6-card sweep leaves none lifted; no flicker on the item's bottom edge; placeholder never scales; names keep colour on all four card types); `states.py` 26/26; `sticky.py` 31/31; `extras.py` 7/7 (related service and product cards, reduced motion = no movement, touch = no hover media, Tab through 14 sidebar controls clear of the header, focus ring on the language link). UI package 639/639, web `account-menu`, `public-pages`, `products-view`, `account-frame` 67/67, `tsc --noEmit` for ui and web.
- Differs / decisions to review: the VI pill is 44 px (S1 target) beside the 40 px "Đặt lịch"; the bar between EN and VI is not drawn; `PillSelect` rows now burgundy when chosen (shared by sort, page size, branch, notification view); the phone's list of places is burgundy for the current place.
- Not checked: Safari, Firefox, real devices, screen readers; real product pictures (zoom measured on an injected picture); a branch select with more than one branch; DOM audit (`uxui-audit-capture`) not run this turn; no frame rate claimed.

## Tests migrated (old requirement -> new), none weakened

`customer-boutique-css.test.ts` (related-card 2 px lift -> 5 px; home tile 1.02 -> service card), `tab-states-css.test.ts` (320 ms -> 400/580 ms tokens, no transition in the list rule, name keeps colour), `no-underline-css.test.ts` (pale tint -> colour only), `pill-select-css.test.ts` (pink chosen row -> burgundy), `account-menu.test.tsx` (new: current entry).

## Open questions for the Owner

None new. Uncommitted, undeployed; `next-env.d.ts` unchanged. POS and admin continue at their own stage.
