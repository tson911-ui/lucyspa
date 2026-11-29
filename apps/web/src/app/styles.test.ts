import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// Step 2 acceptance (docs/UXUI_REDESIGN_DESIGN.md section 8): no gold anywhere, and app styles use
// tokens instead of color literals so both themes work.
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

test('the layout self-hosts a display font with the Vietnamese subset in normal and italic', () => {
  const layout = readFileSync(new URL('[locale]/layout.tsx', here), 'utf8');
  const block = /Playfair_Display\(\{([^}]*)\}\)/.exec(layout)?.[1] ?? '';
  assert.match(block, /subsets:\s*\['latin',\s*'vietnamese'\]/);
  assert.match(block, /style:\s*\['normal',\s*'italic'\]/);
  assert.match(block, /variable:\s*'--font-playfair-display'/);
  assert.match(layout, /playfairDisplay\.variable/);
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.3): the old assertions pinned two self-hosted faces, Newsreader (titles) and Noto Serif (text, upright and italic), each with its own variable. The
// requirement that replaced them: Inter is the ONLY face of the customer interface, self-hosted as one variable file (upright and italic) with the latin, latin-ext and Vietnamese subsets, preloaded for
// the home h1, exposed as `--font-inter`; the serif faces are gone from the layout (Playfair stays for the season greetings, Be Vietnam Pro for the counter and the admin).
test('the layout self-hosts Inter alone for the customer interface (Owner, 2026-10-22): one variable file, upright and italic, Vietnamese subset', () => {
  const layout = readFileSync(new URL('[locale]/layout.tsx', here), 'utf8');
  const inter = /Inter\(\{([^}]*)\}\)/.exec(layout)?.[1] ?? '';
  assert.match(inter, /subsets:\s*\['latin',\s*'latin-ext',\s*'vietnamese'\]/);
  assert.match(inter, /style:\s*\['normal',\s*'italic'\]/);
  assert.match(inter, /variable:\s*'--font-inter'/);
  assert.match(inter, /preload:\s*true/);
  assert.doesNotMatch(
    inter,
    /weight:/,
    'the variable file: 400, 500 and 600 are real masters, never a synthetic bold',
  );
  assert.match(layout, /\$\{inter\.variable\}/);
  assert.doesNotMatch(layout, /Newsreader|Noto_Serif|marketingSerif|notoSerif/);
});

test('each area loads only its own session 10 sheets, from its area layout (Step 7)', () => {
  const read = (path: string) => readFileSync(new URL(path, here), 'utf8');
  const customer = ['s10-public', 's10-member', 's10-account'];
  const staff = ['s10-pos', 's10-admin-a', 's10-admin-b', 's10-admin-c'];
  const imports = (source: string) =>
    [...source.matchAll(/^import '@lucy-spa\/ui\/(s10-[\w-]+)\.css';$/gm)].map((match) => match[1]);
  assert.deepEqual(imports(read('[locale]/layout.tsx')), []);
  assert.deepEqual(imports(read('[locale]/(site)/layout.tsx')), customer);
  assert.deepEqual(imports(read('[locale]/season-preview/page.tsx')), customer);
  assert.deepEqual(imports(read('[locale]/workforce/layout.tsx')), staff);
});

test('no gold or ivory token or value remains in apps/web/src or packages/ui/src', () => {
  const pattern = /gold|ivory|#b69456|#e9d6aa|#faf7f1/i;
  for (const file of [
    ...sourceFiles(decodeURIComponent(webSrc)),
    ...sourceFiles(decodeURIComponent(uiSrc)),
  ]) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), pattern, file);
  }
});

test('application stylesheets contain no hex color literals', () => {
  for (const name of ['globals.css']) {
    const css = readFileSync(new URL(name, here), 'utf8');
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i, name);
  }
});

test('legacy lucy color aliases are no longer used by application stylesheets', () => {
  for (const name of ['globals.css']) {
    const css = readFileSync(new URL(name, here), 'utf8');
    assert.doesNotMatch(css, /var\(--lucy-(red|ink|muted|border)\)/, name);
  }
});
