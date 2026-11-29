// Puts the DRAFT questions of the cosmetics list (docs/cosmetics-faq.draft.json, pending the Owner's approval) into the shop profile of a THROW-AWAY local database, so the cosmetics page can be opened in a browser
// with its "Câu hỏi thường gặp" block; or takes them out again (the block is then off and empty, which is also the state a deploy leaves: the migration writes no question). Repeatable: the same run twice leaves the
// same profile (the row version rises only when the block changes). The rows are checked by the API's own parser before anything is written, and nothing else in the profile is touched.
// It is NOT how content reaches production: the real questions are written by the Owner in Admin > Nội dung website > Thông tin tiệm > "Câu hỏi thường gặp (trang Mỹ phẩm)".
//
// The .env DATABASE_URL names the DEVELOPMENT database, so the database name is a required argument that replaces it, and the run is refused unless the name is clearly throw-away
// (lucy_spa_..._scratch|test|review|try|uxaudit|rehearsal...) on a local host. The connection string is never printed.
//
//   pnpm --filter @lucy-spa/api build   (the parser is read from apps/api/dist)
//   node scripts/seed-cosmetics-faq-local.mjs lucy_spa_uxaudit_20261001 status | load | clear
import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { isDeepStrictEqual } from 'node:util';
import { createDatabaseClient } from '../packages/database/dist/index.js';
import { emptyCosmeticsFaq, parseCosmeticsFaq } from '../apps/api/dist/website/shop-info.perks.js';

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
if (!['status', 'load', 'clear'].includes(mode)) {
  console.error('mode: status | load | clear');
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

const draft = JSON.parse(readFileSync(new URL('docs/cosmetics-faq.draft.json', root), 'utf8'));
const wanted =
  mode === 'load'
    ? parseCosmeticsFaq({
        visible: true,
        titleVi: draft.titleVi,
        titleEn: draft.titleEn,
        items: draft.items.map((item) => ({ ...item, visible: true })),
      })
    : emptyCosmeticsFaq();
const database = createDatabaseClient(url.toString());
try {
  const row = await database.websiteShopInfo.findUnique({
    where: { id: 'shop' },
    select: { cosmeticsFaq: true },
  });
  if (!row) {
    console.error('no shop profile row in this database (nothing written)');
    process.exit(1);
  }
  // (a JSONB column returns its keys in its own order, so the comparison is by value, not by text)
  if (mode !== 'status' && !isDeepStrictEqual(row.cosmeticsFaq, wanted)) {
    await database.websiteShopInfo.update({
      where: { id: 'shop' },
      data: { cosmeticsFaq: wanted, rowVersion: { increment: 1 } },
    });
    console.log(
      'wrote the cosmetics questions:',
      mode === 'load' ? `${String(wanted.items.length)} rows, on` : 'off and empty',
    );
  } else if (mode !== 'status') {
    console.log('unchanged');
  }
  const now = await database.websiteShopInfo.findUnique({
    where: { id: 'shop' },
    select: { cosmeticsFaq: true, rowVersion: true },
  });
  const faq = now?.cosmeticsFaq;
  console.log(
    JSON.stringify({
      visible: faq?.visible,
      titleVi: faq?.titleVi,
      rows: faq?.items?.length,
      rowVersion: now?.rowVersion,
    }),
  );
} finally {
  await database.$disconnect();
}
