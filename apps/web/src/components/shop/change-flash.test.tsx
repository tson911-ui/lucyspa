import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChangeFlash } from './change-flash';
import { ShopSkeleton } from './shop-skeleton';

test('a value that has just loaded does not glow (a first value is not a change)', () => {
  const html = renderToStaticMarkup(<ChangeFlash value="900000">900.000 ₫</ChangeFlash>);
  assert.match(html, /<span class="ls-flash">900\.000 ₫<\/span>/);
  assert.doesNotMatch(html, /data-flash/);
});

test('the loading placeholder is one status line for readers plus flat blocks hidden from them, in the real card grid', () => {
  for (const kind of ['cart', 'checkout', 'order'] as const) {
    const html = renderToStaticMarkup(<ShopSkeleton kind={kind} label="Đang tải…" />);
    assert.match(html, /role="status" aria-busy="true"/);
    assert.match(html, /ls-visually-hidden">Đang tải…</);
    assert.match(html, /class="ls-sh-layout" aria-hidden="true"/);
    assert.equal((html.match(/ls-sh-card/g) ?? []).length, 2);
  }
  assert.equal(
    (
      renderToStaticMarkup(<ShopSkeleton kind="checkout" label="x" />).match(/ls-sh-skel-row/g) ??
      []
    ).length,
    3,
    'the checkout placeholder has one more row (address, payment, policy)',
  );
});
