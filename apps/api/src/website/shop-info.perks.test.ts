import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  WebsiteAccountPerk,
  WebsiteAccountPerks,
  WebsiteCosmeticsFaq,
} from '@lucy-spa/contracts';
import { AuthError } from '../auth/auth.error.js';
import {
  emptyCosmeticsFaq,
  emptyPerks,
  parseAccountPerks,
  parseCosmeticsFaq,
  PERKS_LIMITS,
  publicAccountPerks,
  publicCosmeticsFaq,
  readAccountPerks,
  readCosmeticsFaq,
} from './shop-info.perks.js';

// New (Owner, 2026-10-31, ninth pasted message): the account section the customer site draws as an accordion is managed in the admin with the shop profile.
const id = (n: number) => `3c0f9c1e-6a47-4d52-9a1b-2f8e7d4c${String(n).padStart(4, '0')}`;
const row = (n: number, patch: Partial<WebsiteAccountPerk> = {}): WebsiteAccountPerk => ({
  id: id(n),
  visible: true,
  titleVi: `Mục ${String(n)}`,
  titleEn: `Row ${String(n)}`,
  bodyVi: `Nội dung ${String(n)}. [Liên hệ](/{locale}/contact)`,
  bodyEn: `Text ${String(n)}. [Contact](/{locale}/contact)`,
  ...patch,
});
const section = (
  items: WebsiteAccountPerk[],
  patch: Partial<WebsiteAccountPerks> = {},
): WebsiteAccountPerks => ({
  visible: true,
  titleVi: 'Tiện ích tài khoản',
  titleEn: 'Account features',
  items,
  ...patch,
});

const refuses = (value: unknown) =>
  assert.throws(
    () => parseAccountPerks(value),
    (error: unknown) =>
      error instanceof AuthError &&
      error.code === 'VALIDATION_FAILED' &&
      error.field === 'accountPerks',
  );

// Migration (Owner, 2026-11-01, second message): the account section is the home page's alone, so it has no place field; the old assertions pinned HOME / COSMETICS / BOTH, an unknown place refused and the place served. The requirement that replaced them: a `placement` key an earlier version stored or a stale form sends is accepted, dropped, never served, and never decides where the section is drawn.
test('a complete section is kept as it is, in the Owner order; an old place key is dropped, whatever it says', () => {
  const input = section([row(2), row(1)]);
  assert.deepEqual(parseAccountPerks(input), input);
  for (const placement of ['HOME', 'COSMETICS', 'BOTH', 'FOOTER', 7, null]) {
    const parsed = parseAccountPerks({ ...input, placement });
    assert.deepEqual(parsed, input);
    assert.equal('placement' in parsed, false);
  }
});

test('a shown row needs both languages; a hidden row may be a draft; the section on needs both titles', () => {
  refuses(section([row(1, { titleEn: '' })]));
  refuses(section([row(1, { bodyEn: '  ' })]));
  refuses(section([row(1, { bodyVi: '' })]));
  assert.equal(
    parseAccountPerks(section([row(1, { visible: false, titleEn: '', bodyEn: '' })])).items.length,
    1,
  );
  refuses(section([row(1)], { titleVi: '' }));
  refuses(section([row(1)], { titleEn: '' }));
  assert.equal(
    parseAccountPerks(section([row(1)], { visible: false, titleVi: '', titleEn: '' })).visible,
    false,
  );
});

test('shape, limits and text rules: duplicate or bad id, too many rows, long text, HTML, headings, tables, images, a link outside the rule', () => {
  refuses(null);
  refuses([]);
  refuses({ ...section([row(1)]), visible: 'yes' });
  refuses({ ...section([row(1)]), items: 'rows' });
  refuses(section([row(1), row(1)]));
  refuses(section([row(1, { id: 'not-a-uuid' })]));
  refuses(section(Array.from({ length: PERKS_LIMITS.items + 1 }, (_, n) => row(n + 1))));
  assert.equal(
    parseAccountPerks(section(Array.from({ length: PERKS_LIMITS.items }, (_, n) => row(n + 1))))
      .items.length,
    PERKS_LIMITS.items,
  );
  refuses(section([row(1, { titleVi: 'x'.repeat(PERKS_LIMITS.itemTitle + 1) })]));
  refuses(section([row(1, { bodyEn: 'x'.repeat(PERKS_LIMITS.body + 1) })]));
  refuses(section([row(1, { bodyVi: 'Có <b>HTML</b>' })]));
  refuses(section([row(1, { bodyVi: '## Tiêu đề' })]));
  refuses(section([row(1, { bodyVi: '| a | b |\n| --- | --- |\n| 1 | 2 |' })]));
  refuses(section([row(1, { bodyVi: '![ảnh](https://example.com/a.png)' })]));
  refuses(section([row(1, { bodyEn: '[x](javascript:alert(1))' })]));
  refuses(section([row(1, { bodyEn: '[x](http://example.com)' })]));
  // allowed: paragraphs, lists, bold, the website's links
  const ok = row(1, {
    bodyVi:
      '**Lưu ý**\n\n- Một\n- Hai\n\n[Đặt lịch](/{locale}/account/book) hoặc [gọi](tel:+84934936101)',
  });
  assert.equal(parseAccountPerks(section([ok])).items[0]?.bodyVi, ok.bodyVi);
});

test('the text is kept as typed after cleaning: NFC, plain line ends, trimmed lines, no outer blanks', () => {
  const parsed = parseAccountPerks(
    section([
      row(1, { titleVi: '  Một   mục ', bodyVi: '\r\n\r\nDòng một  \r\nDòng hai\r\n\r\n' }),
    ]),
  );
  assert.equal(parsed.items[0]?.titleVi, 'Một mục');
  assert.equal(parsed.items[0]?.bodyVi, 'Dòng một\nDòng hai');
});

test('stored data is read tolerantly: anything that is not a section is the empty, off one; a good one reads back whole', () => {
  assert.deepEqual(readAccountPerks(null), emptyPerks());
  assert.deepEqual(readAccountPerks([]), emptyPerks());
  assert.deepEqual(readAccountPerks({ visible: 'x' }), emptyPerks());
  assert.equal(readAccountPerks(emptyPerks()).visible, false);
  const stored = section([row(1), row(2, { visible: false })]);
  assert.deepEqual(readAccountPerks(JSON.parse(JSON.stringify(stored))), stored);
  // a section stored before 2026-11-01 carries a place (the home page, the cosmetics list or both): it reads back as the same section, without the place, so an old "cosmetics" or "both" can never draw it there
  for (const placement of ['HOME', 'COSMETICS', 'BOTH']) {
    const old = readAccountPerks(JSON.parse(JSON.stringify({ ...stored, placement })));
    assert.deepEqual(old, stored);
    assert.equal('placement' in old, false);
  }
});

test('a visitor gets the section only while it is on, titled and holding a complete row in HIS language; never the other language words', () => {
  const full = section([row(1), row(2, { visible: false }), row(3)]);
  const vi = publicAccountPerks(full, 'vi');
  assert.deepEqual(vi, {
    title: 'Tiện ích tài khoản',
    items: [
      { id: id(1), title: 'Mục 1', body: row(1).bodyVi },
      { id: id(3), title: 'Mục 3', body: row(3).bodyVi },
    ],
  });
  assert.equal(publicAccountPerks(full, 'en')?.title, 'Account features');
  assert.deepEqual(
    publicAccountPerks(full, 'en')?.items.map((item) => item.title),
    ['Row 1', 'Row 3'],
  );
  // off: nothing
  assert.equal(publicAccountPerks({ ...full, visible: false }, 'vi'), null);
  // no title in the visitor's language: no section in that language (the Vietnamese one is not borrowed)
  assert.equal(publicAccountPerks({ ...full, titleEn: '' }, 'en'), null);
  assert.notEqual(publicAccountPerks({ ...full, titleEn: '' }, 'vi'), null);
  // a row without the visitor's language is left out for that language only
  const half = section([
    row(1, { visible: true, titleEn: '', bodyEn: '' }) as WebsiteAccountPerk,
    row(2),
  ]);
  assert.deepEqual(
    publicAccountPerks(half, 'en')?.items.map((item) => item.id),
    [id(2)],
  );
  assert.deepEqual(
    publicAccountPerks(half, 'vi')?.items.map((item) => item.id),
    [id(1), id(2)],
  );
  // no complete row: no section
  assert.equal(publicAccountPerks(section([row(1, { visible: false })]), 'vi'), null);
  assert.equal(publicAccountPerks(section([]), 'vi'), null);
  assert.equal(publicAccountPerks(emptyPerks(), 'vi'), null);
});

// New (Owner, 2026-11-01): the cosmetics list's own questions are the same kind of section without a place, with their own field name in an error.
const faq = (
  items: WebsiteAccountPerk[],
  patch: Partial<WebsiteCosmeticsFaq> = {},
): WebsiteCosmeticsFaq => ({
  visible: true,
  titleVi: 'Câu hỏi thường gặp',
  titleEn: 'Frequently asked questions',
  items,
  ...patch,
});
const refusesFaq = (value: unknown) =>
  assert.throws(
    () => parseCosmeticsFaq(value),
    (error: unknown) =>
      error instanceof AuthError &&
      error.code === 'VALIDATION_FAILED' &&
      error.field === 'cosmeticsFaq',
  );

test('cosmetics questions: kept as written, no place, the field of an error is cosmeticsFaq', () => {
  const input = faq([row(2), row(1)]);
  assert.deepEqual(parseCosmeticsFaq(input), input);
  assert.equal('placement' in parseCosmeticsFaq(input), false);
  // a placement sent anyway is not kept (the section is always the cosmetics list's)
  assert.equal('placement' in parseCosmeticsFaq({ ...input, placement: 'HOME' }), false);
  refusesFaq(faq([row(1, { titleEn: '' })]));
  refusesFaq(faq([row(1, { bodyVi: '' })]));
  refusesFaq(faq([row(1)], { titleVi: '' }));
  refusesFaq(faq([row(1), row(1)]));
  refusesFaq(faq(Array.from({ length: PERKS_LIMITS.items + 1 }, (_, n) => row(n + 1))));
  refusesFaq(null);
  refusesFaq([]);
  // the account section keeps its own field name (Migration, Owner, 2026-11-01, second message: the two sections are the same shape now, so the old assertion that the account parser refused the questions' shape no longer holds; a bad row names the account field)
  assert.throws(
    () => parseAccountPerks(faq([row(1, { titleEn: '' })])),
    (error: unknown) => error instanceof AuthError && error.field === 'accountPerks',
  );
  // a hidden section may be an unfinished draft
  assert.equal(
    parseCosmeticsFaq(
      faq([row(1, { visible: false, bodyEn: '' })], { visible: false, titleEn: '' }),
    ).items.length,
    1,
  );
});

test('cosmetics questions: stored data reads tolerantly; a visitor gets only his language, nothing borrowed', () => {
  assert.deepEqual(readCosmeticsFaq('x'), emptyCosmeticsFaq());
  assert.deepEqual(readCosmeticsFaq({ visible: 'yes' }), emptyCosmeticsFaq());
  assert.deepEqual(readCosmeticsFaq(undefined), emptyCosmeticsFaq());
  const full = faq([row(1), row(2, { visible: false }), row(3, { titleEn: '', bodyEn: '' })]);
  assert.deepEqual(
    publicCosmeticsFaq(full, 'vi')?.items.map((item) => item.id),
    [id(1), id(3)],
  );
  assert.deepEqual(
    publicCosmeticsFaq(full, 'en')?.items.map((item) => item.id),
    [id(1)],
  );
  assert.equal(publicCosmeticsFaq(full, 'en')?.title, 'Frequently asked questions');
  assert.equal('placement' in (publicCosmeticsFaq(full, 'en') ?? {}), false);
  assert.equal(publicCosmeticsFaq({ ...full, visible: false }, 'vi'), null);
  assert.equal(publicCosmeticsFaq({ ...full, titleEn: '' }, 'en'), null);
  assert.equal(publicCosmeticsFaq(faq([]), 'vi'), null);
  assert.equal(publicCosmeticsFaq(emptyCosmeticsFaq(), 'vi'), null);
});
