import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// Owner, 2026-10-24 (third order): no label, badge or caption over any picture of the customer site says "Ảnh minh họa" (or its English twin). This replaces the 2026-10-20/22 rule that labelled
// every AI illustration and the 2026-10-24 first order that dropped the label only on the services list and service pages. The check reads every source file of the web app and the kit, so a label
// that comes back under any page, in either language, fails here; the alt texts, the data files and the documents about the pictures are not touched by it.
const here = new URL('.', import.meta.url);
const webSrc = new URL('../', here).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const uiSrc = new URL('../../../../packages/ui/src/', here).pathname.replace(
  /^\/([A-Za-z]:)/,
  '$1',
);

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    if (name === 'node_modules' || name === '.next') return [];
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(css|tsx?)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

test('no source file draws a label over a picture (the component, its class, its words, in Vietnamese or English)', () => {
  const found: string[] = [];
  for (const file of [...sourceFiles(webSrc), ...sourceFiles(uiSrc)]) {
    const text = readFileSync(file, 'utf8');
    // The words themselves, the component, its class, and the dictionary key that fed it. A comment may say the label is gone; it may not contain the words as a shown string.
    if (/['"`>]Ảnh minh họa['"`<]/.test(text)) found.push(`${file}: the Vietnamese label`);
    if (/['"`>]Illustration['"`<]/.test(text)) found.push(`${file}: the English label`);
    if (/IllustrationTag|illustration-tag|ls-illus-tag/.test(text)) found.push(`${file}: the tag`);
    if (/\billustrationLabel\b|\btext\.illustration\b|\bsite\.illustration\b/.test(text)) {
      found.push(`${file}: the label prop or key`);
    }
  }
  assert.deepEqual(found, []);
});
