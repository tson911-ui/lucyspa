# Deploying the scroll smoothness fix (2026-11-30) to production

For the Owner. Paste each numbered block into the iNET web terminal (logged in to the server) **one at a time**, in order, and wait for the last line before the next. Every block is wrapped in `( ... )`: copy from the `(` on the first line to the `)` on the last line. Every block checks itself and **stops with a `STOP:` line** when anything differs from what is expected. When you see `STOP:`: do **not** rerun, take a screenshot from the `STOP:` line upwards, and send it to Claude. Claude never touches the server; only the Owner runs commands.

**Code to install:** the newest commit on `origin/main`, the scroll smoothness commit (header shrink by transform, reveal hold at opacity 0.002; DESIGN.md 18.5.1 "Scroll smoothness"). Block 2 prints it: **compare it with the hash Claude reported** before block 3. Start only when GitHub Actions is green on that commit.
**Code running now (Owner report of 2026-11-29):** `94e718e87be8103ef4224ed7497e67979a67d48d`, **144 migrations, 82 permissions**. Block 1 stops unless the server is exactly in that state.
**Database:** no migration, nothing written. **Permissions:** unchanged (82). **`.env`:** nothing. **API and worker:** their code does not change (block 2 stops if the commit touches anything but `packages/ui` and documents), so only the web is reloaded; POS is not interrupted.
**Time:** about 15 minutes (the build is the longest). While block 2 builds, the running site keeps serving; a page opened during the build can fail to load a file until block 3 reloads the web (as in earlier deploys).

## Block 1: checks and web backup (read-only except the backup file)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
OLD=94e718e87be8103ef4224ed7497e67979a67d48d
DB=lucy_spa_dev
dung() { echo; echo "STOP: $1"; echo "Screenshot from the STOP line upwards, send to Claude. Do NOT rerun."; exit 1; }
sqlq() { printf '%s\n' "$2" | docker exec -i lucy-spa-postgres-1 sh -c 'psql -U "$POSTGRES_USER" -d "$1" -At' _ "$1"; }
expect() { [ "$2" = "$3" ] || dung "$1: got '$2', expected '$3'"; echo "OK  $1: $2"; }
at_least() { [ "$2" -ge "$3" ] 2>/dev/null || dung "$1: got '$2', expected $3 or more"; echo "OK  $1: $2 (>= $3)"; }
count_online() { pm2 jlist | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const l=JSON.parse(s);console.log(l.filter(p=>p.name===process.argv[1]&&p.pm2_env.status==='online').length)})" "$1"; }
echo "=== 1a. Preconditions ==="
expect "running code (exactly the 2026-11-29 commit)" "$(git rev-parse HEAD)" "$OLD"
expect "migrations and permissions" "$(sqlq $DB "select (select count(*) from _prisma_migrations where finished_at is not null)||'|'||(select count(*) from permissions)")" "144|82"
expect "server working tree clean" "$(git status --short | wc -l | tr -d ' ')" "0"
at_least "web online" "$(count_online lucyspa-web)" 1
expect "api online" "$(count_online lucyspa-api)" "1"
expect "worker online" "$(count_online lucyspa-worker)" "1"
FREE=$(df -BG / | awk 'NR==2{gsub("G","",$4);print $4}')
[ "$FREE" -ge 3 ] || dung "disk has $FREE GB free, need at least 3 GB"
echo "OK  free disk: $FREE GB"
echo "=== 1b. Web build backup ==="
mkdir -p /root/backups
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
WEBBACKUP=/root/backups/lucyspa-web-pre-scroll-$STAMP.tar.gz
tar -czf "$WEBBACKUP" apps/web/.next apps/api/dist apps/worker/dist $(ls -d packages/*/dist) || dung "could not pack the web backup"
chmod 600 "$WEBBACKUP"
[ "$(stat -c %s "$WEBBACKUP")" -gt 10485760 ] || dung "the web backup is too small"
[ "$(tar -tzf "$WEBBACKUP" | wc -l)" -gt 500 ] || dung "the web backup has unusually few files"
echo "OK  web backup: $WEBBACKUP"
{
  echo "STAMP=$STAMP"
  echo "OLD=$OLD"
  echo "WEBBACKUP=$WEBBACKUP"
  echo "OLD_BUILD_ID=$(cat apps/web/.next/BUILD_ID)"
} > /root/backups/scroll-state.env
chmod 600 /root/backups/scroll-state.env
echo "=== BLOCK 1 DONE: no STOP. Next: block 2 ==="
)
```

**Expect:** `OK` lines (running code `94e718e...`, `144|82`, `0`, the three processes, free disk, the backup path), `=== BLOCK 1 DONE`. About 1 to 2 minutes. **If different:** any `STOP:` means the server is not in the state this guide was written for: send the screenshot, do nothing else.

## Block 2: fetch, check out the commit, install, build (nothing is restarted; the database is not touched)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
dung() { echo; echo "STOP: $1"; echo "Screenshot from the STOP line upwards, send to Claude. Do NOT rerun unless the text below says you may."; exit 1; }
expect() { [ "$2" = "$3" ] || dung "$1: got '$2', expected '$3'"; echo "OK  $1: $2"; }
test -f /root/backups/scroll-state.env || dung "block 1 has not been run (no state file)"
. /root/backups/scroll-state.env
expect "still running the code block 1 found" "$(git rev-parse HEAD)" "$OLD"
git fetch origin || dung "git fetch failed"
NEW=$(git rev-parse origin/main)
[ "$NEW" != "$OLD" ] || dung "origin/main is still the old commit: the fix was not pushed"
expect "the new commit follows the running one" "$(git merge-base --is-ancestor "$OLD" "$NEW" && echo yes)" "yes"
expect "no migration added or changed" "$(git diff --name-only "$OLD" "$NEW" -- packages/database | wc -l | tr -d ' ')" "0"
OTHER=$(git diff --name-only "$OLD" "$NEW" | grep -Ev '^(packages/ui/|docs/|DESIGN\.md$|CLAUDE\.md$|LUCYSPA_HANDOFF\.md$)' | tr '\n' ' ')
expect "only the web's kit and documents change (files outside them)" "$OTHER" ""
grep -q '^NEW=' /root/backups/scroll-state.env || echo "NEW=$NEW" >> /root/backups/scroll-state.env
. /root/backups/scroll-state.env
expect "saved new commit equals origin/main" "$NEW" "$(git rev-parse origin/main)"
git checkout "$NEW" || dung "git checkout failed"
expect "new code" "$(git rev-parse HEAD)" "$NEW"
pnpm install --frozen-lockfile || dung "pnpm install failed (the running site was not touched). Run block R1."
pnpm build || dung "pnpm build failed. If the error mentions downloading fonts, it is the network: you may rerun THIS block once. Any other error: do not rerun, run block R1 and send the screenshot."
NEW_BUILD_ID=$(cat apps/web/.next/BUILD_ID)
[ -n "$NEW_BUILD_ID" ] && [ "$NEW_BUILD_ID" != "$OLD_BUILD_ID" ] || dung "the web build id did not change"
echo "NEW_BUILD_ID=$NEW_BUILD_ID" >> /root/backups/scroll-state.env
echo "NEW COMMIT INSTALLED: $NEW  <<< compare with the hash Claude reported"
echo "=== BLOCK 2 DONE: no STOP. Next: block 3 ==="
)
```

**Expect:** `OK` lines (`0`, an empty list after "files outside them", the new code), long install and build output, the `NEW COMMIT INSTALLED` line, `=== BLOCK 2 DONE`. About 10 minutes. **Check the printed hash** before block 3. **If different:** a `STOP:` on "files outside them" or "migration" means the pushed code is not what this guide was written for: nothing was changed, send the screenshot. If the site shows errors after a stopped build, run **block R1**.

## Block 3: reload the web and check the site (creates or changes no data)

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
. /root/backups/scroll-state.env
expect "code on disk is the new commit" "$(git rev-parse HEAD)" "$NEW"
pm2 reload lucyspa-web --update-env >/dev/null 2>&1
sleep 20
at_least "web online" "$(count_online lucyspa-web)" 1
expect "api online (not restarted)" "$(count_online lucyspa-api)" "1"
expect "worker online (not restarted)" "$(count_online lucyspa-worker)" "1"
expect "the site serves the new build" "$(curl -s http://127.0.0.1:3000/vi | grep -c "$NEW_BUILD_ID" | awk '{print ($1>0)?"yes":"no"}')" "yes"
expect "health" "$(curl -s http://127.0.0.1:3001/health/ready | grep -c '"status":"ok"')" "1"
for PAGE in /vi /vi/services /vi/products /vi/contact /vi/account/login /vi/account/register /en /en/services /en/products; do
  expect "page $PAGE" "$(http http://127.0.0.1:3000$PAGE)" "200"
done
R=$(http http://127.0.0.1:3000/vi/booking)
case "$R" in 200|307|308) echo "OK  booking page /vi/booking: $R";; *) dung "/vi/booking answered $R (expected 200, 307 or 308)";; esac
expect "staff login" "$(http http://127.0.0.1:3000/vi/workforce/login)" "200"
expect "favicon" "$(http http://127.0.0.1:3000/favicon.ico)" "200"
expect "migrations and permissions unchanged" "$(sqlq $DB "select (select count(*) from _prisma_migrations where finished_at is not null)||'|'||(select count(*) from permissions)")" "144|82"
echo "DEPLOYED: $NEW (web build $NEW_BUILD_ID), 144 migrations, 82 permissions"
echo "=== BLOCK 3 DONE: send this output to Claude ==="
pm2 status
)
```

**Expect:** `OK` lines for the three processes, `the site serves the new build: yes`, health `1`, every page `200`, `/vi/booking` 200 or 307 (a guest is sent to sign in), staff login `200`, favicon `200`, `144|82`, the `DEPLOYED:` line and the pm2 table. **If different:** a page not 200 right after the reload can be the web warming up: wait 30 seconds and rerun **only this block**. Still wrong, or the web `errored`: send the screenshot; if the site is down, run **block R1**.

**Then, in a fresh incognito window** (a tab opened before the reload still runs the old code): open the home and Dịch vụ on a phone and a desktop, scroll down and up slowly and quickly; the header shrinks and grows with the page, LUCY stays centred, nothing under it jumps; open the account menu at the top and scroll: it stays flush under the bar.

## Rollback

Nothing in the database changed, so **no database step**: putting the previous build back is enough.

### Block R1: put the previous build back from the backup (no rebuild, about 2 minutes)

```bash
(
set -u
cd /opt/lucyspa || { echo "STOP: no /opt/lucyspa"; exit 1; }
test -f /root/backups/scroll-state.env || { echo "STOP: no state file (block 1 never ran)"; exit 1; }
. /root/backups/scroll-state.env
[ -s "$WEBBACKUP" ] || { echo "STOP: backup file $WEBBACKUP is missing"; exit 1; }
git checkout "$OLD" || { echo "STOP: git checkout failed"; exit 1; }
[ "$(git rev-parse HEAD)" = "$OLD" ] || { echo "STOP: not on the previous code"; exit 1; }
tar -xzf "$WEBBACKUP" -C /opt/lucyspa || { echo "STOP: could not unpack the backup"; exit 1; }
[ "$(cat apps/web/.next/BUILD_ID)" = "$OLD_BUILD_ID" ] || { echo "STOP: the restored build id is not the previous one"; exit 1; }
pm2 reload lucyspa-web --update-env
sleep 20
pm2 status
echo "home: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/vi)  health: $(curl -s http://127.0.0.1:3001/health/ready | grep -c '"status":"ok"')  build: $(cat apps/web/.next/BUILD_ID)"
)
```

**Expect:** the pm2 table all `online`, `home: 200  health: 1` and the previous build id. **If different:** send the screenshot; do not try anything else. (The API and the worker keep running throughout: their code is the same in both commits.)
