import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseRichText, WEBSITE_PAGE_LIMITS, type RichBlock } from '@lucy-spa/contracts';
import { parseEnglishPolicyFile, parsePolicyFile, POLICY_PAGES } from './policy-pages.js';

// New (Owner, 2026-10-31, ninth pasted message): a DRAFT English translation of the eight policies is prepared for the Owner to approve (docs/policies.en.md). It is not published and not written anywhere; these checks only
// prove that it is a faithful copy of the Vietnamese file in shape: the same sections, the same lists and tables, every number and every identifying fact (legal name, registration number and date, address, hotline,
// e-mail, decree, third parties) exactly as in the Vietnamese text, so nothing was added, dropped or changed in numbers.
const read = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../../../docs/${name}`, import.meta.url)), 'utf8');
const vi = parsePolicyFile(read('policies.md'));
const en = parseEnglishPolicyFile(read('policies.en.md'));

const blocksOf = (body: string): RichBlock[] => {
  const result = parseRichText(body);
  assert.ok(result.ok, JSON.stringify(result));
  return result.blocks;
};

/** The digits the text holds, thousands separators ignored ("1.000" and "1,000" are one thousand), as a sorted list. */
const numbers = (body: string): string[] =>
  (body.replace(/(?<=\d)[.,](?=\d{3}(?!\d))/g, '').match(/\d+/g) ?? []).sort();

const shape = (body: string) => {
  const blocks = blocksOf(body);
  return {
    paragraphs: blocks.filter((block) => block.type === 'p').length,
    lists: blocks
      .filter((block) => block.type === 'ul' || block.type === 'ol')
      .map((block) =>
        block.type === 'ul' || block.type === 'ol' ? [block.type, block.items.length] : [],
      ),
    tables: blocks.flatMap((block) =>
      block.type === 'table' ? [[block.header.length, block.rows.length]] : [],
    ),
  };
};

test('the English draft has the eight pages in the order of the Vietnamese file, each valid for the page parser and inside the limits', () => {
  assert.deepEqual(
    en.map((page) => page.slug),
    POLICY_PAGES.map((page) => page.slug),
  );
  for (const page of en) {
    assert.ok([...page.title].length <= WEBSITE_PAGE_LIMITS.title, page.slug);
    assert.ok([...page.body].length <= WEBSITE_PAGE_LIMITS.body, page.slug);
    blocksOf(page.body);
    // an English title, not the Vietnamese one
    assert.doesNotMatch(
      page.title,
      /[ạảãàáâấầẩẫậăắằẳẵặẹẻẽèéêếềểễệỉịọỏõòóôốồổỗộơớờởỡợụủũùúưứừửữựỳỵỷỹđ]/i,
      page.slug,
    );
  }
  assert.equal(new Set(en.map((page) => page.title)).size, 8);
});

test('every page keeps the Vietnamese shape: the same paragraphs, lists, items, tables and bold sub-headings, and the same numbers', () => {
  for (const [index, source] of vi.entries()) {
    const target = en[index]!;
    assert.deepEqual(shape(target.body), shape(source.body), source.slug);
    assert.deepEqual(numbers(target.body), numbers(source.body), `${source.slug}: numbers`);
    // the bold sub-headings ("**1. ...**") keep their count and numbering
    const heads = (body: string) =>
      body.split('\n').filter((line) => /^\*\*\d+\. .+\*\*$/.test(line));
    assert.equal(heads(target.body).length, heads(source.body).length, `${source.slug}: sections`);
    assert.deepEqual(
      heads(target.body).map((line) => line.match(/^\*\*(\d+)\./)?.[1]),
      heads(source.body).map((line) => line.match(/^\*\*(\d+)\./)?.[1]),
    );
  }
});

test('names, identifiers and contacts are kept exactly as in the Vietnamese text', () => {
  const keep = [
    'Hộ kinh doanh Trần Hoàng Anh Thư',
    '062194006208',
    '05/02/2026',
    'UBND phường Hòa Cường',
    '04 Nguyễn Quang Bích, Đà Nẵng',
    '0934 936 101',
    'hotro@lucyspa.vn',
    'lucyspa.vn',
    '13/2023/NĐ-CP',
    'PayOS',
    'iNET',
    'LUCY SPA',
    'Lucy Beauty',
    'Silver',
    'Platinum',
    'Diamond',
    'Ruby',
  ];
  for (const [index, source] of vi.entries()) {
    const target = en[index]!;
    for (const fact of keep) {
      if (source.body.includes(fact)) {
        assert.ok(target.body.includes(fact), `${source.slug}: "${fact}" is kept`);
      }
    }
  }
  // the legal name is in the Terms and the Privacy policy, the places the Vietnamese text has it
  assert.ok(en[0]!.body.includes('Hộ kinh doanh Trần Hoàng Anh Thư'));
  assert.ok(en[4]!.body.includes('Hộ kinh doanh Trần Hoàng Anh Thư'));
});

test('the draft is marked pending in the file itself and nothing in it is a link or a script', () => {
  const text = read('policies.en.md');
  assert.match(text, /^PENDING OWNER APPROVAL\./);
  for (const page of en) assert.doesNotMatch(page.body, /<|javascript:|\]\(http:/, page.slug);
});
