# Fifteenth pasted message (Owner, 2026-11-02): header rhythm, "Đặt lịch ngay", Taste review

Final build `G_PHVjkMh3zfo3coblZ6B` (Edge headless, production web 3100, scratch API 3101 and scratch DB; local, uncommitted, not deployed).

## What changed

- **Header end group (item 2).** Measured visible white space (ink of a word or icon, edge of the chosen circle): EN to VI was 14.5 px (VI) / 17.1 px (EN) against about 34 px for the other two pairs. Now 35.0 / 35.0 / 34.9 px (VI) and 35.1 / 34.7 / 34.9 px (EN) at 1024, 1280, 1440, 1920 px, top and scrolled. Tokens `--ls-end-gap-ink` and `--ls-end-inset-en / -vi / -icon` (tokens.css), four rules in `customer-boutique.css`. Boxes, 8 px between tools, centre line, LUCY centre, flush menu, mobile bar unchanged.
- **Hero CTA (item 3).** New key `header.heroBookNow` ("Đặt lịch ngay" / "Book now"), used only by `HeroBook` (home, services). 168 x 44 px, 15 px, `BookingLink` and `/{locale}/booking` unchanged. Other booking labels keep "Đặt lịch".
- **Items 4 and 5 were already as asked** (shop empty button 174 / 193 x 44 px; auth LUCY 35.2 / 42 px, above the size in the Owner's screenshots): checked, kept, not enlarged again.
- Bundle `manifest.json`, `README.md`, `index.html`: booking states 23 to 27 now map to `/vi/booking`.
- No migration, no API, no permission, no POS or admin change.

## Taste skill

`~/.claude/skills/design-taste-frontend/SKILL.md` and `references/critique.md` read; used as a review lens over 36 states x phone and desktop. Not used: `draw.mjs`, `inspect.mjs` (their house rules ban pills, glass, hairlines, eyebrows, small tracked labels that the Owner approved). Owner decisions kept over the skill: Inter, burgundy, pills, centred LUCY, glass header, services eyebrow, header current-page mark, accordion hairlines, brand names on product cards.

## Findings

Taste found no new visible defect on the 36 states (VI, 1440 and 390, all looked at); the one real defect was the header rhythm above. Three small proposals, not built (screenshots `.local/v2/ow48/out/walk/`): the lone "Massage" tab on the second row at 390 px (`sheet-a-02-services-vi-p1.png`); the three-line tier-table head at 390 px (`sheet-a-16-loyalty-vi-p1.png`); two related services sitting left when only two exist.

## Tests

ui 772 / 772, web i18n + public 114 / 114, `tsc` web and ui, ESLint and Prettier on changed files clean. Rigs: order 992 / 992 per language, 200 % text 496 / 496, reduced motion 992 / 992 (EN header 610); wordmark 48 / 48; auth 536 / 536; entries and cta-wait ALL OK; chrome walk 18 + 18; header walk 186 rows 0 failed; page walk 144 / 144 (36 x VI, EN x 1440, 390) and 72 / 72 at 200 % text, no sideways scroll, one h1 each. Before / after screenshots: `before-hdr-*.png`, `after-hdr-*.png`, `before-*` / `a-*` in `.local/v2/ow48/out/`.

## Not done

DOM audit not run (CSS gap, one label key). Safari, Firefox, devices, soft keyboard, screen readers, frame rate not used. Screenshots compared by eye, not pixel by pixel. Back / Forward 8 steps at 0 ms is the browser's limit and was not touched. The English wording "Book now" is unchanged by this order; the Vietnamese label and the three numbers (35 px and the insets) are proposals pending the Owner. The Cosmetics banner copy stays pending the Owner.
