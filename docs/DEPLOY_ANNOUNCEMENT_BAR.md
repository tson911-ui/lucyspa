# Applying the announcement bar migration (draft, NOT applied to production)

For the Owner. This is the short list for the one database change of Step 4. It is **not** a pasteable runbook yet: the code is not committed, and production state is known only from the deploy reports in `LUCYSPA_HANDOFF.md`, so the commit and the migration count are filled in when the Owner says to deploy.

**What changes in the database:** migration `20261217000000_website_announcements`, additive only: two new tables, `website_announcements` (the messages) and `website_announcement_settings` (one row, created **OFF**, 6 seconds). No existing table or row is touched, no permission is added (`MANAGE_WEBSITE_CONTENT`, global only, already covers it), nothing is seeded: **no announcement exists until the Owner writes one**, so after deploying the bar stays hidden.

**Applied so far:** the scratch database `lucy_spa_uxaudit_20261001` only (tests and review). Not applied to `lucy_spa_dev` or production.

## Steps (when the Owner approves a deploy)

1. Back up the database first (the project's usual backup block); note the current count of applied migrations from the handoff.
2. Install the commit the Owner names, build, and run `pnpm db:deploy` (the same command every earlier migration used): it must report exactly one new migration, `20261217000000_website_announcements`. Never `db push`, never reset.
3. Restart the API (new routes) and reload the web (new bar and admin tab). The worker does not change.
4. Check: Website admin has a **Dải thông báo** tab; the public answer `GET /api/v1/public/website/announcements?locale=vi` is `{"intervalSeconds":6,"items":[]}`; a customer page has no bar and no gap.
5. The Owner writes the messages and link labels in the admin, adds a link only to a page that exists, then switches the bar on. A change shows on the customer site within about 20 seconds on the next page load.

## Rollback

Switch the bar off in the admin (instant, no code change). To remove the tables as well: take the new API and web code back to the previous commit first, then `DROP TABLE website_announcements; DROP TABLE website_announcement_settings;` and delete the row of `_prisma_migrations` named `20261217000000_website_announcements`. Audit events (`ANNOUNCEMENT_*`) stay as history and are never deleted.
