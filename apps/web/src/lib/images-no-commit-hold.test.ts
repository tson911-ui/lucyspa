import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';

// Owner, 2026-10-28: tapping the bottom bar flashed the page. One cause (measured, SKILL_COVERAGE.md "Tab bar flash"): React 19 holds a route change's commit until every new `<img>`
// with a `src`, no `onLoad` and no `loading="lazy"` is decoded, and the route's `loading.tsx` boundary, new on each route change, then draws its skeleton while the pictures arrive.
// The customer site's content pictures are drawn by `PageImg` (an `onLoad`), so the page commits at once. Two pins keep that true.
const here = new URL('.', import.meta.url);
const components = new URL('../components/', here).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [path] : [];
  });
}

test('the React build in use still holds a commit for exactly the pictures PageImg opts out (maySuspendCommit: an img with a src, no onLoad, not lazy); if this fails, re-measure the tab bar before changing anything', () => {
  const require = createRequire(import.meta.url);
  const dir = join(require.resolve('react-dom/package.json'), '..');
  const source = readFileSync(join(dir, 'cjs', 'react-dom-client.development.js'), 'utf8').replace(
    /\s+/g,
    ' ',
  );
  assert.match(
    source,
    /function maySuspendCommit\(type, props\) \{ return \( "img" === type && null != props\.src && "" !== props\.src && null == props\.onLoad && "lazy" !== props\.loading \); \}/,
  );
});

// A customer file that draws a picture uses PageImg. These files draw a bare <img> on purpose.
const BARE_IMG_ALLOWED: Record<string, string> = {
  'public/page-img.tsx': 'the component itself',
  'public/footer-blocks.tsx': 'loading="lazy": React does not hold a commit for it',
  'shop/orders-screens.tsx':
    'the payment QR, a data URL drawn in the browser after the page is there (not a route change)',
};

test('a customer component draws a content picture through PageImg, not a bare <img> that is neither lazy nor allowed here', () => {
  const found: string[] = [];
  for (const area of ['public', 'customer', 'shop', 'season']) {
    for (const file of sourceFiles(join(components, area))) {
      const relative = file.slice(components.length).replace(/\\/g, '/');
      if (!/<img\b/.test(readFileSync(file, 'utf8'))) continue;
      if (!(relative in BARE_IMG_ALLOWED)) found.push(relative);
    }
  }
  assert.deepEqual(found, []);
  // The kit's ImageFrame (a FallbackImage inside) is a bare <img> too: every use on the customer site passes holdCommit={false}.
  const frames: string[] = [];
  for (const area of ['public', 'customer', 'shop', 'season']) {
    for (const file of sourceFiles(join(components, area))) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/<ImageFrame\b[\s\S]*?\/>/g)) {
        if (!match[0].includes('holdCommit={false}')) {
          frames.push(`${file.slice(components.length)}: ${match[0].slice(0, 60)}`);
        }
      }
    }
  }
  assert.deepEqual(frames, []);
  // The allowed footer pictures really are lazy, and the component really carries the opt-out.
  assert.match(
    readFileSync(join(components, 'public/footer-blocks.tsx'), 'utf8'),
    /loading="lazy"/,
  );
  assert.match(readFileSync(join(components, 'public/page-img.tsx'), 'utf8'), /onLoad=\{/);
});
