// Puts the policy texts of the repository into the eight policy pages of a THROW-AWAY local database, so an English (and a Vietnamese) page can be opened in a browser for the Owner's review:
// the Vietnamese text of docs/policies.md into `body_vi` and the English text of docs/policies.en.md into `title_en` / `body_en`, matched by the fixed slug of each policy. It is repeatable (the
// same run twice leaves the same pages; the row version rises only when a page changes), writes nothing else, never creates or publishes a page (the pages must already exist: the importer or the
// admin made them), and it is NOT how a text reaches production: the English file is a draft pending the Owner's approval, and a translation reaches a real page only when the Owner approves it and it is
// pasted into the English fields of the page in the admin.
//
// The .env DATABASE_URL names the DEVELOPMENT database, so the database name is a required argument that replaces it, and the run is refused unless the name is clearly throw-away
// (lucy_spa_..._scratch|test|review|try|uxaudit|rehearsal...) on a local host. The connection string is never printed.
//
//   pnpm --filter @lucy-spa/api build   (the parsers are read from apps/api/dist)
//   node scripts/seed-policy-pages-local.mjs lucy_spa_uxaudit_20261001 status   (what each page holds, writes nothing)
//   node scripts/seed-policy-pages-local.mjs lucy_spa_uxaudit_20261001 load     (Vietnamese + English from the files)
//   node scripts/seed-policy-pages-local.mjs lucy_spa_uxaudit_20261001 clear-en (takes the English off again: the pages then say they are not in English)
import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { createDatabaseClient } from '../packages/database/dist/index.js';
import { parseEnglishPolicyFile, parsePolicyFile } from '../apps/api/dist/website/policy-pages.js';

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
if (!['status', 'load', 'clear-en'].includes(mode)) {
  console.error('mode: status | load | clear-en');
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

const read = (file) => readFileSync(new URL(file, root), 'utf8');
const vietnamese = parsePolicyFile(read('docs/policies.md'));
const english = parseEnglishPolicyFile(read('docs/policies.en.md'));
const database = createDatabaseClient(url.toString());
try {
  for (const page of vietnamese) {
    const row = await database.websitePage.findUnique({
      where: { slug: page.slug },
      select: { bodyVi: true, titleEn: true, bodyEn: true },
    });
    if (!row) {
      console.log(`${page.slug}: no such page in this database (nothing written)`);
      continue;
    }
    const en = english.find((entry) => entry.slug === page.slug);
    const data = {};
    if (mode === 'load') {
      if (row.bodyVi !== page.body) data.bodyVi = page.body;
      if (en && (row.titleEn !== en.title || row.bodyEn !== en.body)) {
        data.titleEn = en.title;
        data.bodyEn = en.body;
      }
    } else if (mode === 'clear-en' && (row.titleEn !== null || row.bodyEn !== null)) {
      data.titleEn = null;
      data.bodyEn = null;
    }
    if (Object.keys(data).length > 0) {
      await database.websitePage.update({
        where: { slug: page.slug },
        data: { ...data, rowVersion: { increment: 1 } },
      });
    }
    const now = await database.websitePage.findUnique({
      where: { slug: page.slug },
      select: { bodyVi: true, titleEn: true, bodyEn: true },
    });
    console.log(
      `${page.slug}: ${Object.keys(data).length > 0 ? `wrote ${Object.keys(data).join(', ')}` : 'unchanged'} | Vietnamese ${now?.bodyVi === page.body ? 'matches the file' : 'differs from the file'} | English ${
        now?.bodyEn === null
          ? 'none'
          : en && now?.bodyEn === en.body
            ? 'matches the file'
            : 'differs from the file'
      }`,
    );
  }
} finally {
  await database.$disconnect();
}
