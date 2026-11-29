# Deploying the customer redesign v2 (orders of 2026-10-22 to 2026-11-03) to production

For the Owner. Paste each numbered block into the iNET web terminal (logged in to the server) **one at a time**, in order, and wait for the last line before the next. Every block is wrapped in `( ... )`: copy from the `(` on the first line to the `)` on the last line. Every block checks itself and **stops with a `STOP:` line** when anything differs from what is expected. When you see `STOP:`: do **not** rerun, take a screenshot from the `STOP:` line upwards, and send it to Claude. Claude never touches the server; only the Owner runs commands.

**Code to install:** the newest commit on `origin/main` after you push the redesign from VS Code. Block 2 reads it, prints it and saves it; **compare the printed hash with the commit you made in VS Code** (Source Control, the commit's hash) before block 3. Start only when GitHub Actions is green on that commit.
**Code running now (Owner report of 2026-10-18):** `facc6b3a851d11cd70443ccb1d2b2fdcaae7b823`, **139 migrations, 82 permissions**. Block 1 stops unless the server is exactly in that state.
**Database:** 139 to **144** migrations, five, additive (nothing is dropped, no existing row is rewritten):

- `20261217000000_website_announcements`: two new tables for the announcement bar; the settings row is created **OFF**, so no bar shows until you write a message and switch it on.
- `20261218000000_registration_optional_birthday_address`: birthday and address are no longer required at registration (`registration_intents` allows them empty; the profile guard keys on `users.deleted_at`).
- `20261219000000_session_remember`: `sessions.remembered` for "Ghi nhớ đăng nhập" (default `false` for every existing session).
- `20261220000000_account_perks`: `website_shop_info.account_perks`; its default is the four rows the site already showed, **shown on the home page**, editable in Admin > Website > Shop info.
- `20261221000000_cosmetics_faq`: `website_shop_info.cosmetics_faq`; default **OFF and empty** (no question is published by the deploy).

**Permissions:** unchanged, still 82. **`.env`:** nothing required. "Ghi nhớ đăng nhập" uses 14 days idle / 30 days absolute unless `AUTH_REMEMBER_IDLE_TTL_SECONDS` / `AUTH_REMEMBER_ABSOLUTE_TTL_SECONDS` are set (these numbers are still a proposal pending your approval). No new pm2 process, no nginx change.
**Not published by this deploy:** the draft English policies (`docs/policies.en.md`), the 7 draft cosmetics questions, the draft service texts. "Hari wash" stays until you edit the group `GOI_DAU` in the admin (`docs/CATALOG_FIX_HAIR_WASH.md`).
**Goes live as built, NOT yet approved by you** (say so before block 1 if any of these must wait):

- the cosmetics banner: heading "Tìm sản phẩm phù hợp với bạn", its line and the one button "Tư vấn mỹ phẩm" to the contact page;
- the English words written by Claude (banners, account section, auth panel sentences, the "Có người giới thiệu?" toggle) and the Vietnamese panel sentences of sign-in, registration and recovery;
- the cart shown to every visitor (a guest is sent to sign in; with online ordering closed the cart page says so);
- the numbers: hero "Đặt lịch ngay" 168 x 44 px, header sizes and gaps, the 1024 px phone/desktop width, the sign-in card 800 x 568 px, "Ghi nhớ đăng nhập" 14 / 30 days;
- registration without birthday and address.

**The live policy text is not touched by this deploy:** the published Vietnamese policies still say that registration asks for a birthday and mention a light/dark setting cookie. The corrected sentences exist only in `docs/POLICIES_REVIEW_2026-11-01.md` and the local scratch database; edit the pages in Admin > Website if you want them changed.
**Known and shipped as is:** the header can draw its large bar for one frame after Back or reload on a scrolled page (intermittent, not fixed, your decision).
**Time:** about 30 to 40 minutes (the build is the longest). Between block 4 and block 5 the API and worker are **stopped for 1 to 2 minutes**: POS is briefly unavailable, so tell the cashier first.

## Block 1: checks, state and backups (read-only except the backup files)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
OLD=facc6b3a851d11cd70443ccb1d2b2fdcaae7b823
DB=lucy_spa_dev
dung() { echo; echo "STOP: $1"; echo "Screenshot from the STOP line upwards, send to Claude. Do NOT rerun."; exit 1; }
sqlq() { printf '%s\n' "$2" | docker exec -i lucy-spa-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$1" -At' _ "$1"; }
expect() { [ "$2" = "$3" ] || dung "$1: got '$2', expected '$3'"; echo "OK  $1: $2"; }
at_least() { [ "$2" -ge "$3" ] 2>/dev/null || dung "$1: got '$2', expected $3 or more"; echo "OK  $1: $2 (>= $3)"; }
count_online() { pm2 jlist | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const l=JSON.parse(s);console.log(l.filter(p=>p.name===process.argv[1]&&p.pm2_env.status==='online').length)})" "$1"; }
COUNTS="select (select count(*) from _prisma_migrations where finished_at is not null)||'|'||(select count(*) from permissions)"
NEWOBJ="select (select count(*) from information_schema.tables where table_schema='public' and table_name in ('website_announcements','website_announcement_settings'))||'|'||(select count(*) from information_schema.columns where table_schema='public' and ((table_name='sessions' and column_name='remembered') or (table_name='website_shop_info' and column_name in ('account_perks','cosmetics_faq'))))"
echo "=== 1a. Preconditions ==="
expect "running code (exactly the 2026-10-18 commit)" "$(git rev-parse HEAD)" "$OLD"
expect "migrations and permissions before" "$(sqlq $DB "$COUNTS")" "139|82"
expect "new tables and columns not there yet (tables | columns)" "$(sqlq $DB "$NEWOBJ")" "0|0"
expect "no website page uses the new reserved address 'booking'" "$(sqlq $DB "select count(*) from website_pages where slug='booking'")" "0"
expect "server working tree clean" "$(git status --short | wc -l | tr -d ' ')" "0"
at_least "web online" "$(count_online lucyspa-web)" 1
expect "api online" "$(count_online lucyspa-api)" "1"
expect "worker online" "$(count_online lucyspa-worker)" "1"
FREE=$(df -BG / | awk 'NR==2{gsub("G","",$4);print $4}')
[ "$FREE" -ge 4 ] || dung "disk has $FREE GB free, need at least 4 GB"
echo "OK  free disk: $FREE GB"
echo "=== 1b. Backups ==="
mkdir -p /root/backups
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
pm2 save >/dev/null 2>&1
cp ~/.pm2/dump.pm2 /root/backups/pm2-dump-pre-v2-$STAMP.pm2 || dung "could not back up the pm2 list"
BACKUP=/root/backups/lucyspa-db-pre-v2-$STAMP.dump
docker exec lucy-spa-postgres-1 sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$BACKUP" || dung "pg_dump failed"
chmod 600 "$BACKUP"
[ "$(stat -c %s "$BACKUP")" -gt 102400 ] || dung "the database backup is too small"
docker cp "$BACKUP" lucy-spa-postgres-1:/tmp/check.dump || dung "docker cp failed"
LISTED=$(docker exec lucy-spa-postgres-1 sh -c 'pg_restore --list /tmp/check.dump | wc -l; rm -f /tmp/check.dump' | tr -d ' ')
[ "$LISTED" -gt 1000 ] || dung "the backup lists only $LISTED entries"
echo "OK  database backup: $BACKUP ($LISTED entries)"
WEBBACKUP=/root/backups/lucyspa-web-pre-v2-$STAMP.tar.gz
tar -czf "$WEBBACKUP" apps/web/.next apps/api/dist apps/worker/dist $(ls -d packages/*/dist) || dung "could not pack the web backup"
chmod 600 "$WEBBACKUP"
[ "$(stat -c %s "$WEBBACKUP")" -gt 10485760 ] || dung "the web backup is too small"
[ "$(tar -tzf "$WEBBACKUP" | wc -l)" -gt 500 ] || dung "the web backup has unusually few files"
echo "OK  web backup: $WEBBACKUP"
echo "=== 1c. Record the numbers that must not change ==="
{
  echo "STAMP=$STAMP"
  echo "OLD=$OLD"
  echo "BACKUP=$BACKUP"
  echo "WEBBACKUP=$WEBBACKUP"
  echo "SERVICE_TEXTS_BEFORE='$(sqlq $DB "select md5(string_agg(coalesce(name_vi,'')||'~'||coalesce(name_en,'')||'~'||coalesce(description_vi,''), '#' order by id::text)) from services")'"
  echo "TEXTS_BEFORE='$(sqlq $DB "select md5(string_agg(coalesce(name_vi,'')||'~'||coalesce(name_en,'')||'~'||coalesce(description_vi,'')||'~'||coalesce(description_en,''), '#' order by id::text)) from products")'"
  echo "PAGES_BEFORE=$(sqlq $DB "select count(*) from website_pages")"
  echo "USERS_BEFORE=$(sqlq $DB "select count(*) from users")"
  echo "PROFILES_BEFORE=$(sqlq $DB "select count(*) from customer_profiles")"
  echo "SESSIONS_BEFORE=$(sqlq $DB "select count(*) from sessions")"
  echo "ORDERS_BEFORE=$(sqlq $DB "select count(*) from product_orders")"
  echo "INVOICES_BEFORE=$(sqlq $DB "select count(*) from invoices")"
  echo "PAYMENTS_BEFORE=$(sqlq $DB "select count(*) from payments")"
  echo "FUNDS_BEFORE=$(sqlq $DB "select count(*) from fund_entries")"
  echo "ONLINE_BEFORE=$(sqlq $DB "select enabled from online_sales_settings")"
} > /root/backups/v2-state.env
chmod 600 /root/backups/v2-state.env
. /root/backups/v2-state.env
echo "Recorded: users=$USERS_BEFORE profiles=$PROFILES_BEFORE invoices=$INVOICES_BEFORE payments=$PAYMENTS_BEFORE orders=$ORDERS_BEFORE pages=$PAGES_BEFORE online sales on=$ONLINE_BEFORE"
echo "=== BLOCK 1 DONE: no STOP. Next: block 2 ==="
)
```

**Expect:** `OK` lines (running code `facc6b3...`, `139|82`, `0|0`, `0`, `0`, the three processes, free disk, the two backup paths), one `Recorded:` line, `=== BLOCK 1 DONE`. About 1 to 3 minutes. **If different:** any `STOP:` means the server is not in the state this guide was written for: send the screenshot, do nothing else. The backups stay on disk; they are harmless.

## Block 2: fetch the code, install, build (nothing is restarted; the database is not touched)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
dung() { echo; echo "STOP: $1"; echo "Screenshot from the STOP line upwards, send to Claude. Do NOT rerun unless the text below says you may."; exit 1; }
expect() { [ "$2" = "$3" ] || dung "$1: got '$2', expected '$3'"; echo "OK  $1: $2"; }
test -f /root/backups/v2-state.env || dung "block 1 has not been run (no state file)"
. /root/backups/v2-state.env
expect "still running the code block 1 found" "$(git rev-parse HEAD)" "$OLD"
git fetch origin || dung "git fetch failed"
NEW=$(git rev-parse origin/main)
[ "$NEW" != "$OLD" ] || dung "origin/main is still the old commit: the redesign was not pushed"
expect "the new commit follows the running one" "$(git merge-base --is-ancestor "$OLD" "$NEW" && echo yes)" "yes"
grep -q '^NEW=' /root/backups/v2-state.env || echo "NEW=$NEW" >> /root/backups/v2-state.env
. /root/backups/v2-state.env
expect "saved new commit equals origin/main" "$NEW" "$(git rev-parse origin/main)"
expect "exactly the 5 expected new migrations" "$(git diff --name-only --diff-filter=A "$OLD" "$NEW" -- packages/database/prisma/migrations | sed 's#.*/migrations/##; s#/.*##' | sort -u | tr '\n' ' ')" "20261217000000_website_announcements 20261218000000_registration_optional_birthday_address 20261219000000_session_remember 20261220000000_account_perks 20261221000000_cosmetics_faq "
expect "no existing migration edited" "$(git diff --name-only --diff-filter=MDR "$OLD" "$NEW" -- packages/database/prisma/migrations | wc -l | tr -d ' ')" "0"
git checkout "$NEW" || dung "git checkout failed"
expect "new code" "$(git rev-parse HEAD)" "$NEW"
expect "144 migration folders" "$(ls -d packages/database/prisma/migrations/2* | wc -l | tr -d ' ')" "144"
pnpm install --frozen-lockfile || dung "pnpm install failed (the running site was not touched). Run block R1."
pnpm db:generate || dung "db:generate failed. Run block R1."
pnpm build || dung "pnpm build failed. If the error mentions downloading fonts, it is the network: you may rerun THIS block once. Any other error: do not rerun, run block R2 and send the screenshot."
expect "booking page built" "$(test -d apps/web/.next/server/app/\[locale\]/\(site\)/booking && echo yes)" "yes"
echo "NEW COMMIT INSTALLED: $NEW  <<< compare with the commit hash in VS Code"
echo "=== BLOCK 2 DONE: no STOP. Next: block 3 ==="
)
```

**Expect:** `OK` lines (the five migration names on one line, `0`, the new code, `144`), long install and build output, `booking page built: yes`, the `NEW COMMIT INSTALLED` line, `=== BLOCK 2 DONE`. About 10 to 15 minutes. **Check the printed hash against VS Code** before block 3. **If different:** a `STOP:` on the migration lines means the pushed code is not what this guide was written for: nothing was changed, send the screenshot. If the site shows errors after a stopped build, run **block R2**.

## Block 3: rehearsal on a throwaway copy of the real database (touches only a scratch database)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
DB=lucy_spa_dev
SCRATCH=lucy_spa_rehearsal_scratch
dung() { echo; echo "STOP: $1"; echo "Screenshot from the STOP line upwards, send to Claude. Do NOT rerun."; exit 1; }
sqlq() { printf '%s\n' "$2" | docker exec -i lucy-spa-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$1" -At' _ "$1"; }
expect() { [ "$2" = "$3" ] || dung "$1: got '$2', expected '$3'"; echo "OK  $1: $2"; }
test -f /root/backups/v2-state.env || dung "block 1 has not been run"
. /root/backups/v2-state.env
COUNTS="select (select count(*) from _prisma_migrations where finished_at is not null)||'|'||(select count(*) from permissions)"
NEWOBJ="select (select count(*) from information_schema.tables where table_schema='public' and table_name in ('website_announcements','website_announcement_settings'))||'|'||(select count(*) from information_schema.columns where table_schema='public' and ((table_name='sessions' and column_name='remembered') or (table_name='website_shop_info' and column_name in ('account_perks','cosmetics_faq'))))"
docker exec lucy-spa-postgres-1 sh -c "dropdb -U \"\$POSTGRES_USER\" --if-exists $SCRATCH && createdb -U \"\$POSTGRES_USER\" $SCRATCH" || dung "could not create the scratch database"
docker exec -i lucy-spa-postgres-1 sh -c "pg_restore -U \"\$POSTGRES_USER\" -d $SCRATCH --no-owner --exit-on-error" < "$BACKUP" || dung "pg_restore into the scratch database failed"
eval "$(node scripts/scratch-db-env.mjs $SCRATCH)" || dung "the helper refused the scratch database name"
expect "pointing at the scratch database" "${DATABASE_URL##*/}" "$SCRATCH"
expect "copy: restored at 139|82" "$(sqlq $SCRATCH "$COUNTS")" "139|82"
pnpm db:deploy || dung "db:deploy on the scratch copy failed"
expect "REAL database still at 139|82" "$(sqlq $DB "$COUNTS")" "139|82"
SYNC=$(pnpm db:permissions:sync 2>&1); echo "$SYNC" | tail -n 1
echo "$SYNC" | grep -q "0 inserted, 82 already present" || dung "permission catalogue on the copy is not '0 inserted, 82 already present'"
unset DATABASE_URL
expect "no DATABASE_URL left in the environment" "$(env | grep -c '^DATABASE_URL=' || true)" "0"
expect "copy: migrations and permissions" "$(sqlq $SCRATCH "$COUNTS")" "144|82"
expect "copy: new tables and columns (tables | columns)" "$(sqlq $SCRATCH "$NEWOBJ")" "2|3"
expect "copy: announcement bar created OFF" "$(sqlq $SCRATCH "select enabled from website_announcement_settings")" "f"
expect "copy: cosmetics questions OFF" "$(sqlq $SCRATCH "select cosmetics_faq->>'visible' from website_shop_info")" "false"
expect "copy: no session marked remembered" "$(sqlq $SCRATCH "select count(*) from sessions where remembered")" "0"
expect "copy: website pages unchanged" "$(sqlq $SCRATCH "select count(*) from website_pages")" "$PAGES_BEFORE"
expect "copy: service texts unchanged" "$(sqlq $SCRATCH "select md5(string_agg(coalesce(name_vi,'')||'~'||coalesce(name_en,'')||'~'||coalesce(description_vi,''), '#' order by id::text)) from services")" "$SERVICE_TEXTS_BEFORE"
expect "copy: product texts unchanged" "$(sqlq $SCRATCH "select md5(string_agg(coalesce(name_vi,'')||'~'||coalesce(name_en,'')||'~'||coalesce(description_vi,'')||'~'||coalesce(description_en,''), '#' order by id::text)) from products")" "$TEXTS_BEFORE"
expect "copy: users unchanged" "$(sqlq $SCRATCH "select count(*) from users")" "$USERS_BEFORE"
expect "copy: customer profiles unchanged" "$(sqlq $SCRATCH "select count(*) from customer_profiles")" "$PROFILES_BEFORE"
expect "copy: invoices unchanged" "$(sqlq $SCRATCH "select count(*) from invoices")" "$INVOICES_BEFORE"
expect "copy: payments unchanged" "$(sqlq $SCRATCH "select count(*) from payments")" "$PAYMENTS_BEFORE"
echo "Time of each migration on the copy (send to Claude):"
sqlq $SCRATCH "select migration_name||' '||round(extract(epoch from finished_at - started_at)::numeric, 3)||' s' from _prisma_migrations where migration_name >= '20261217' order by migration_name"
expect "REAL database still at 139|82" "$(sqlq $DB "$COUNTS")" "139|82"
docker exec lucy-spa-postgres-1 sh -c "dropdb -U \"\$POSTGRES_USER\" $SCRATCH" || dung "could not drop the scratch database"
expect "scratch database dropped" "$(sqlq $DB "select count(*) from pg_database where datname = '$SCRATCH'")" "0"
echo "=== BLOCK 3 DONE: no STOP. The real database was not touched. Next: block 4 ==="
)
```

**Expect:** `OK` lines (`144|82`, `2|3`, `f`, `false`, `0`, unchanged counts), five migration timing lines, `=== BLOCK 3 DONE`. About 3 to 5 minutes. **If different:** `STOP:` here is the cheapest place to fail: the real database and the running site are untouched. Send the screenshot.

## Block 4: stop API and worker, migrate the real database (139 to 144)

Tell the cashier now: POS pauses until block 5 ends (1 to 2 minutes).

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
DB=lucy_spa_dev
dung() { echo; echo "STOP: $1"; echo "Screenshot from the STOP line upwards, send to Claude. Do NOT rerun."; exit 1; }
sqlq() { printf '%s\n' "$2" | docker exec -i lucy-spa-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$1" -At' _ "$1"; }
expect() { [ "$2" = "$3" ] || dung "$1: got '$2', expected '$3'"; echo "OK  $1: $2"; }
count_online() { pm2 jlist | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const l=JSON.parse(s);console.log(l.filter(p=>p.name===process.argv[1]&&p.pm2_env.status==='online').length)})" "$1"; }
test -f /root/backups/v2-state.env || dung "block 1 has not been run"
. /root/backups/v2-state.env
[ -n "${NEW:-}" ] || dung "block 2 has not been run (no NEW in the state file)"
expect "code on disk is the new commit" "$(git rev-parse HEAD)" "$NEW"
COUNTS="select (select count(*) from _prisma_migrations where finished_at is not null)||'|'||(select count(*) from permissions)"
NEWOBJ="select (select count(*) from information_schema.tables where table_schema='public' and table_name in ('website_announcements','website_announcement_settings'))||'|'||(select count(*) from information_schema.columns where table_schema='public' and ((table_name='sessions' and column_name='remembered') or (table_name='website_shop_info' and column_name in ('account_perks','cosmetics_faq'))))"
expect "real database still at 139|82" "$(sqlq $DB "$COUNTS")" "139|82"
pm2 stop lucyspa-api lucyspa-worker >/dev/null 2>&1
sleep 3
expect "api stopped" "$(count_online lucyspa-api)" "0"
expect "worker stopped" "$(count_online lucyspa-worker)" "0"
expect "no DATABASE_URL in the environment" "$(env | grep -c '^DATABASE_URL=' || true)" "0"
pnpm db:deploy || dung "db:deploy on the real database failed: do NOT rerun; API and worker are stopped; run block R1 or ask Claude"
SYNC=$(pnpm db:permissions:sync 2>&1); echo "$SYNC" | tail -n 1
echo "$SYNC" | grep -q "0 inserted, 82 already present" || dung "permission catalogue is not '0 inserted, 82 already present'"
expect "migrations and permissions after" "$(sqlq $DB "$COUNTS")" "144|82"
expect "new tables and columns (tables | columns)" "$(sqlq $DB "$NEWOBJ")" "2|3"
expect "announcement bar OFF" "$(sqlq $DB "select enabled from website_announcement_settings")" "f"
expect "cosmetics questions OFF" "$(sqlq $DB "select cosmetics_faq->>'visible' from website_shop_info")" "false"
expect "website pages unchanged" "$(sqlq $DB "select count(*) from website_pages")" "$PAGES_BEFORE"
expect "service texts unchanged" "$(sqlq $DB "select md5(string_agg(coalesce(name_vi,'')||'~'||coalesce(name_en,'')||'~'||coalesce(description_vi,''), '#' order by id::text)) from services")" "$SERVICE_TEXTS_BEFORE"
expect "product texts unchanged" "$(sqlq $DB "select md5(string_agg(coalesce(name_vi,'')||'~'||coalesce(name_en,'')||'~'||coalesce(description_vi,'')||'~'||coalesce(description_en,''), '#' order by id::text)) from products")" "$TEXTS_BEFORE"
expect "users unchanged" "$(sqlq $DB "select count(*) from users")" "$USERS_BEFORE"
expect "customer profiles unchanged" "$(sqlq $DB "select count(*) from customer_profiles")" "$PROFILES_BEFORE"
expect "product orders unchanged" "$(sqlq $DB "select count(*) from product_orders")" "$ORDERS_BEFORE"
expect "invoices unchanged" "$(sqlq $DB "select count(*) from invoices")" "$INVOICES_BEFORE"
expect "payments unchanged" "$(sqlq $DB "select count(*) from payments")" "$PAYMENTS_BEFORE"
expect "fund entries unchanged" "$(sqlq $DB "select count(*) from fund_entries")" "$FUNDS_BEFORE"
expect "online sales switch unchanged" "$(sqlq $DB "select enabled from online_sales_settings")" "$ONLINE_BEFORE"
echo "=== BLOCK 4 DONE: database is at 144. API and worker are STOPPED. Run block 5 now ==="
)
```

**Expect:** `db:deploy` output (5 migrations applied), `0 inserted, 82 already present`, `OK` lines (`144|82`, `2|3`, `f`, `false`, unchanged counts), `=== BLOCK 4 DONE`. About 1 to 2 minutes. **If different:** `STOP:` before `db:deploy` means nothing changed but API and worker are stopped: run **block R1** at once. `STOP:` at `db:deploy` itself: do not rerun; send the screenshot (it was rehearsed in block 3). A count that moved after the migration is serious: send the screenshot before block 5.

## Block 5: restart API, worker and web, and check the site (creates or changes no data)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
DB=lucy_spa_dev
dung() { echo; echo "STOP: $1"; echo "Screenshot from the STOP line upwards, send to Claude. Do NOT rerun."; exit 1; }
sqlq() { printf '%s\n' "$2" | docker exec -i lucy-spa-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$1" -At' _ "$1"; }
expect() { [ "$2" = "$3" ] || dung "$1: got '$2', expected '$3'"; echo "OK  $1: $2"; }
at_least() { [ "$2" -ge "$3" ] 2>/dev/null || dung "$1: got '$2', expected $3 or more"; echo "OK  $1: $2 (>= $3)"; }
count_online() { pm2 jlist | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const l=JSON.parse(s);console.log(l.filter(p=>p.name===process.argv[1]&&p.pm2_env.status==='online').length)})" "$1"; }
http() { curl -s -o /dev/null -w '%{http_code}' "$1"; }
. /root/backups/v2-state.env
expect "code on disk is the new commit" "$(git rev-parse HEAD)" "$NEW"
expect "database at 144|82" "$(sqlq $DB "select (select count(*) from _prisma_migrations where finished_at is not null)||'|'||(select count(*) from permissions)")" "144|82"
pm2 restart lucyspa-api lucyspa-worker --update-env >/dev/null 2>&1
sleep 10
pm2 reload lucyspa-web --update-env >/dev/null 2>&1
sleep 20
at_least "web online" "$(count_online lucyspa-web)" 1
expect "api online" "$(count_online lucyspa-api)" "1"
expect "worker online (exactly 1)" "$(count_online lucyspa-worker)" "1"
echo "--- last 15 error lines of API and worker (only lines after the restart time matter) ---"
pm2 logs lucyspa-api --err --lines 15 --nostream 2>&1 | tail -n 15
pm2 logs lucyspa-worker --err --lines 15 --nostream 2>&1 | tail -n 15
echo "=== Checks that create or change no data ==="
expect "health" "$(curl -s http://127.0.0.1:3001/health/ready | grep -c '"status":"ok"')" "1"
expect "page /vi (no trailing slash)" "$(http http://127.0.0.1:3000/vi)" "200"
for PAGE in services products contact account/login account/register account/forgot-password; do
  expect "page /vi/$PAGE" "$(http http://127.0.0.1:3000/vi/$PAGE)" "200"
done
for PAGE in /en /en/services /en/products; do
  expect "page $PAGE" "$(http http://127.0.0.1:3000$PAGE)" "200"
done
R=$(http http://127.0.0.1:3000/vi/booking)
case "$R" in 200|307|308) echo "OK  new booking page /vi/booking: $R";; *) dung "/vi/booking answered $R (expected 200, 307 or 308)";; esac
R=$(http http://127.0.0.1:3000/vi/account/book)
case "$R" in 307|308) echo "OK  old address /vi/account/book redirects: $R";; *) dung "/vi/account/book answered $R (expected 307 or 308)";; esac
expect "staff login" "$(http http://127.0.0.1:3000/vi/workforce/login)" "200"
for PAGE in website products services; do
  R=$(http http://127.0.0.1:3000/vi/workforce/$PAGE)
  case "$R" in 200|307) echo "OK  screen $PAGE: $R";; *) dung "screen $PAGE answered $R (expected 200 or 307)";; esac
done
expect "public announcements: OFF, no message" "$(curl -s 'http://127.0.0.1:3001/api/v1/public/website/announcements?locale=vi' | grep -c '"items":\[\]')" "1"
expect "favicon" "$(http http://127.0.0.1:3000/favicon.ico)" "200"
echo "=== BLOCK 5 DONE: site is up on the new code. Next: block 6 ==="
pm2 status
)
```

**Expect:** `OK` lines for the three processes, health `1`, every page `200`, `/vi/booking` 200 or 307 (a guest is sent to sign in), `/vi/account/book` 307, staff screens 200 or 307, announcements `1`, favicon `200`, `=== BLOCK 5 DONE` and the pm2 table. **If different:** a page not 200 right after the restart can be web warming up: wait 30 seconds and rerun **only this block**. Still wrong, or a process `errored`: send the screenshot; if the site is down, run **block R1**.

## Block 6: final numbers (read-only; send the output to Claude Code)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
DB=lucy_spa_dev
sqlq() { printf '%s\n' "$2" | docker exec -i lucy-spa-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$1" -At' _ "$1"; }
http() { curl -s -o /dev/null -w '%{http_code}' "$1"; }
. /root/backups/v2-state.env
echo "running code:      $(git rev-parse HEAD) (expected $NEW)"
echo "previous code:     $OLD"
echo "migrations|perms:  $(sqlq $DB "select (select count(*) from _prisma_migrations where finished_at is not null)||'|'||(select count(*) from permissions)") (expected 144|82)"
echo "users/invoices/payments now vs before: $(sqlq $DB "select count(*) from users")/$(sqlq $DB "select count(*) from invoices")/$(sqlq $DB "select count(*) from payments") vs $USERS_BEFORE/$INVOICES_BEFORE/$PAYMENTS_BEFORE"
echo "home /vi: $(http http://127.0.0.1:3000/vi)  /vi/services: $(http http://127.0.0.1:3000/vi/services)  /vi/products: $(http http://127.0.0.1:3000/vi/products)  /vi/contact: $(http http://127.0.0.1:3000/vi/contact)"
echo "database backup:   $BACKUP"
echo "web backup:        $WEBBACKUP"
pm2 status
echo "--- last 10 error lines of API, worker, web (only lines after the restart matter) ---"
pm2 logs lucyspa-api --err --lines 10 --nostream 2>&1 | tail -n 10
pm2 logs lucyspa-worker --err --lines 10 --nostream 2>&1 | tail -n 10
pm2 logs lucyspa-web --err --lines 10 --nostream 2>&1 | tail -n 10
echo "=== BLOCK 6 DONE ==="
echo ">>> Now paste this whole output to Claude Code and tell it: record the deployed commit and the migration state in LUCYSPA_HANDOFF.md."
)
```

## After the blocks (you, in a browser)

Use a fresh incognito window (a tab opened before the reload still runs the old page code).

1. Customer pages on phone and desktop: home (pair of cards, contact block, brand strip, account section, banner), Dịch vụ, a service, Mỹ phẩm, a product, cart, Đặt lịch ngay, sign in and registration (one card), account.
2. Admin > Website > Shop info: "Tiện ích tài khoản" shows the four rows; "Câu hỏi thường gặp (trang Mỹ phẩm)" is off and empty; "Dải thông báo" is off.
3. Admin > Dịch vụ > Nhóm dịch vụ > `GOI_DAU` > Tên tiếng Anh: change "Hari wash" to "Hair wash" and save.

## Rollback

The five migrations only **add** (two tables, three columns, a relaxed NOT NULL and a replaced guard function), so **no database rollback is needed**: the previous code `facc6b3` ignores the new tables and columns. One caution: a customer who registers after this deploy may have no birthday or address; the old code's staff screens have never seen such a row. If you roll back after new registrations, tell Claude first. A database restore from the backup is **not** part of these blocks (it would erase everything entered after the backup).

### Block R1: put the previous code back (rebuild, about 10 to 15 minutes)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
OLD=facc6b3a851d11cd70443ccb1d2b2fdcaae7b823
git checkout "$OLD" && pnpm install --frozen-lockfile && pnpm db:generate && pnpm build || { echo "STOP: the rebuild failed; send a screenshot (then block R2 may bring the old build back)"; exit 1; }
[ "$(git rev-parse HEAD)" = "$OLD" ] || { echo "STOP: not on the previous code"; exit 1; }
pm2 restart lucyspa-api lucyspa-worker lucyspa-web --update-env
sleep 20
pm2 status
echo "home: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/vi)  health: $(curl -s http://127.0.0.1:3001/health/ready | grep -c '"status":"ok"')"
)
```

### Block R2: put the previous build back from the backup (no rebuild, about 2 minutes)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
test -f /root/backups/v2-state.env || { echo "STOP: no state file (block 1 never ran)"; exit 1; }
. /root/backups/v2-state.env
[ -s "$WEBBACKUP" ] || { echo "STOP: backup file $WEBBACKUP is missing"; exit 1; }
git checkout facc6b3a851d11cd70443ccb1d2b2fdcaae7b823 || { echo "STOP: git checkout failed"; exit 1; }
tar -xzf "$WEBBACKUP" -C /opt/lucyspa || { echo "STOP: could not unpack the backup"; exit 1; }
pm2 restart lucyspa-api lucyspa-worker lucyspa-web --update-env
sleep 20
pm2 status
echo "home: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/vi)  health: $(curl -s http://127.0.0.1:3001/health/ready | grep -c '"status":"ok"')"
)
```

**Expect (R1 and R2):** the pm2 table all `online`, `home: 200  health: 1`. **If different:** send the screenshot; do not try anything else.
