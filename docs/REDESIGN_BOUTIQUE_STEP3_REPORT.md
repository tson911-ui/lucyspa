# Customer boutique redesign: Step 3 report (06 to 10 auth, 23 to 27 booking), 2026-10-21, round 3

**Status: APPROVED by the Owner on 2026-10-21 for the interface and the checks reported here only.** Flows that used stubs (register, verify, reset, the contract probe) are NOT integration-tested; the illustrations are NOT approved for production release (C27); real register, verify, reset and booking, mail and SMS stay unchecked. Approved with the Owner's follow-ups of that day: the soft fade of the 09 picture edge (done in Step 4, see its report), and this paragraph.

Authority: DESIGN.md 18 (+18.5.2; 18.8 C26 to C34: the Owner answered on 2026-10-21, see below). Local, uncommitted, not deployed, nothing sent or booked. Skills: web-design-guidelines, webapp-testing, frontend-design, react-best-practices, ui-ux-pro-max (SKILL.md and `search.py --domain ux` in round 2; round 3 re-applied the relevant parts only).

## What changed in round 3

- **Owner decisions recorded** (18.8): C26 (sidebar on desktop from 1024 px for the account area; the other account pages take it at their Step, not now), C27 (illustrations for local review only), C28, C29, C30, C32, C34 approved; C31 and C33 corrected and rebuilt.
- **C31, 08 and 09 stand on a picture:** `AuthFrame` `backdrop` (`.ls-au-backdrop`): 08 desktop the picture fills the band behind the card; 09 desktop on the right half; 09 phone behind the title line and the card; 08 phone keeps its banner strip. Card 98 % opaque; worst-pixel text contrast 4.5 or more (measured). Exceptions: illustration not photograph, straight edge (gradients are forbidden by the CSS ratchet), 1200 px sources scaled up.
- **C33, 26 is one card:** `.ls-bk-confirm` holds the services and the booking facts (side by side from 1280 px, stacked from 1024 px, two cards on a phone), the price note under it, Back left and Confirm right on one row; no aside; no policy lines, no picture.
- **C30:** the reset step explains "Gửi mã mới" (back to the email step, email kept).
- **DOM audit fixes:** the 06 help chevron sits on the title line (finding gone); real footer defect found by hit-test and fixed (Zalo icon covered 8 px by the row below at 360 px: 16 px gap under 768 px).
- Migrations, API, schema, permissions: none.

## Tests

- web 1246, ui 583, tsc, `pnpm format:check` clean. Old assertion `ls-au-side-picture` (a picture beside the card) replaced by `data-backdrop="end"` + `.ls-au-backdrop` (C31). Ratchets not weakened (no gradient, tokens only: the first draft was caught and rewritten).
- Probes on build `jI_BQ…` and the final one: `r3-probe` 128/128 (backdrop, contrast, one confirm card, C30; register/reset requests stubbed, no booking call), `s3-auth` 130, `s3-book` 147, `s3-contract` 103 (STUB, not integration), `s3-real-api` 23 (real API, nothing written).

## DOM audit (details in SKILL_COVERAGE.md "Step 3 vòng 3")

- Captured: login, register, forgot (the booking pages need a customer cookie and the audit signs in as staff): 103 findings (round 2: 104). 102 belong to the shared Step 1 header and footer; 1 is Step 3's, the 36 px panel title on 07, valid (token `--ls-type-marketing-h2`, the PNG's ratio) and not changed.
- The shell findings were re-measured with real hit areas, mouse and touch: overflow 96>88 and "EN" 26×44 are measurement artefacts (hit-area `::after`, negative margin; the real hit area is 44×44); the 24 px footer links are real with a mouse and are the Owner's 2026-10-18 decision (44 px with touch and below 1024 px); 31/43/14/18 px are tokens measured from the PNG (Step 1). The same findings appear in the Step 2 audit, so none is a Step 3 regression. The baseline is unchanged and the staff pages were not touched.

## Not done / not checked / blocked

- Real register, verify, reset and booking (no permission to send codes/email/SMS or create a booking); mail and SMS; real devices, Safari, Firefox; fps; `c24` header probe not rerun (header unchanged).
- Production use of the illustrations (not approved). Other account pages' sidebar (their Step).
