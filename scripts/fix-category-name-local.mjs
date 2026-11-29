// Corrects the English name of ONE service group in a THROW-AWAY local database: "Hari wash" (a typo in the catalog data of the group GOI_DAU) to "Hair wash".
// It is exactly what Admin > Services > edit the group does (the English name changes, the row version rises by one), run for the scratch copy so the English pages can be reviewed. It changes only a
// row whose English name is exactly the typo, so a second run changes nothing, and it never touches the Vietnamese name, a service or any other group.
//
// The .env DATABASE_URL names the DEVELOPMENT database, so the database name is a required argument that replaces it, and the run is refused unless the name is clearly throw-away
// (lucy_spa_..._scratch|test|review|try|uxaudit|rehearsal...) on a local host. The connection string is never printed.
//
//   node scripts/fix-category-name-local.mjs lucy_spa_uxaudit_20261001 status   (shows the group, writes nothing)
//   node scripts/fix-category-name-local.mjs lucy_spa_uxaudit_20261001 apply    ("Hari wash" to "Hair wash")
//
// The real catalog is NOT touched by this script: the Owner (or the shop) edits the English name of the group in the admin (docs/CATALOG_FIX_HAIR_WASH.md).
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { createDatabaseClient } from '../packages/database/dist/index.js';

const [name, mode = 'status'] = process.argv.slice(2);
if (
  !name ||
  !/^lucy_spa_[a-z0-9_]*(scratch|test|review|try|uxaudit|rehearsal)[a-z0-9_]*$/.test(name)
) {
  console.error(
    'refusing: give the name of a throw-away local database (for example lucy_spa_uxaudit_20261001)',
  );
  process.exit(2);
}
if (!['status', 'apply'].includes(mode)) {
  console.error('mode: status | apply');
  process.exit(2);
}
const root = new URL('../', import.meta.url);
for (const file of ['.env', '.env.auth.local']) {
  const url = new URL(file, root);
  if (existsSync(url)) loadEnvFile(url);
}
const url = new URL(process.env.DATABASE_URL ?? '');
url.pathname = `/${name}`;
if (!['localhost', '127.0.0.1', '::1'].includes(url.hostname)) {
  console.error('refusing: not a local host');
  process.exit(2);
}
console.log('target database:', name, '| mode:', mode);

const TYPO = 'Hari wash';
const FIXED = 'Hair wash';
const database = createDatabaseClient(url.toString());
try {
  const rows = await database.serviceCategory.findMany({
    where: { nameEn: { contains: 'Hari', mode: 'insensitive' } },
    select: { code: true, nameVi: true, nameEn: true, rowVersion: true },
  });
  console.log('groups naming "Hari":', JSON.stringify(rows));
  if (mode === 'apply') {
    const result = await database.serviceCategory.updateMany({
      where: { nameEn: TYPO },
      data: { nameEn: FIXED, rowVersion: { increment: 1 } },
    });
    console.log('updated groups:', result.count);
    const after = await database.serviceCategory.findMany({
      where: { nameEn: { contains: 'wash', mode: 'insensitive' } },
      select: { code: true, nameEn: true, rowVersion: true },
    });
    console.log('groups naming "wash" now:', JSON.stringify(after));
  }
} finally {
  await database.$disconnect?.();
}
