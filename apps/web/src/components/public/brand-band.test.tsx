import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PublicProductBrand, PublicProductsResponse } from '@lucy-spa/contracts';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeBrands } from '../../lib/public-site-core';
import { BrandBand } from './brand-band';

const logo = (name: string) => ({
  alt: name,
  width: 400,
  height: 120,
  sources: [
    { url: `/api/v1/public/media/${name}/md`, width: 640 },
    { url: `/api/v1/public/media/${name}/lg`, width: 1280 },
  ],
});

const brand = (
  code: string,
  name: string,
  over: Partial<PublicProductBrand> = {},
): PublicProductBrand => ({
  code,
  name,
  logo: logo(name),
  onHome: true,
  homeSortOrder: 0,
  ...over,
});

const catalog = (brands: PublicProductBrand[]): PublicProductsResponse => ({
  hero: null,
  commitment: null,
  categories: [],
  brands,
  items: [],
  page: 1,
  pageSize: 20,
  total: 0,
});

test('the home brand band lists the switched-on brands that have a logo, in the Owner order and then by name', () => {
  const shown = homeBrands(
    catalog([
      brand('zeta', 'Zeta', { homeSortOrder: 1 }),
      brand('b', 'Bravo', { homeSortOrder: 1 }),
      brand('a', 'Alpha', { homeSortOrder: 0 }),
      brand('off', 'Off', { onHome: false }),
      brand('nologo', 'No logo', { logo: null }),
    ]),
  );
  assert.deepEqual(
    shown.map((entry) => entry.code),
    ['a', 'b', 'zeta'],
  );
  assert.deepEqual(homeBrands(null), []);
  assert.deepEqual(homeBrands(catalog([brand('off', 'Off', { onHome: false })])), []);
});

test('the band is not drawn without a brand', () => {
  assert.equal(renderToStaticMarkup(<BrandBand locale="vi" brands={[]} />), '');
});

// Migration (Owner, 2026-10-26, ninth order, fourth round): the old requirement (DESIGN.md 18.2) was a still, wrapped row: one list, no repeated copy, no track, no animation. The new one is a slow, endless row:
// one track of two equal halves, each half the real list repeated enough to fill the window; the real list is the first and the only one in the reading and tab order, every copy is `aria-hidden` and
// `inert` (no duplicate item for assistive technology), the brand data and links are the same as before and no pause box is drawn on the row (hover, focus and reduced motion pause it).
test('the brand row runs (fourth order): one real list in the reading order, inert copies that only close the loop, the real brands, links and alt texts', () => {
  const brands = homeBrands(
    catalog([brand('a', 'Alpha'), brand('b', 'Bravo'), brand('c', 'Charlie')]),
  );
  const html = renderToStaticMarkup(<BrandBand locale="vi" brands={brands} />);
  // Migration (Owner, 2026-10-29, the brand strip): the band was a titled section ("Thương hiệu mỹ phẩm tại Lucy Spa", its English twin removed from both dictionaries). It is a plain block with no heading
  // and none invented: the lists of links are the content.
  assert.match(html, /^<div class="ls-brand-band"><div class="ls-brand-viewport"/);
  assert.doesNotMatch(html, /<section|<h[1-6]|ls-brand-eyebrow|brand-band-title|aria-labelledby/);
  assert.doesNotMatch(html, /Thương hiệu mỹ phẩm/);
  assert.doesNotMatch(html, /ls-band--|ls-brand-pause|type="checkbox"/);
  assert.match(html, /class="ls-brand-viewport"[^>]*data-measure="pending"[^>]*data-motion="run"/);
  assert.match(html, /class="ls-brand-track"/);
  const sets = html.split('<ul ').slice(1);
  assert.equal(sets.length, 4, 'two halves of two lists until the island has measured the window');
  assert.doesNotMatch(sets[0]!.split('>')[0]!, /aria-hidden|inert/);
  for (const copy of sets.slice(1)) {
    assert.match(copy.split('>')[0]!, /aria-hidden="true"/);
    assert.match(copy.split('>')[0]!, /inert/);
  }
  const real = sets[0]!.split('<li ').slice(1);
  assert.equal(real.length, 3, 'one item per real brand');
  assert.match(real[0]!, /href="\/vi\/products\?brand=a"/);
  assert.match(real[0]!, /aria-label="Xem sản phẩm Alpha"/);
  assert.match(real[0]!, /alt="Alpha"/);
  assert.match(real[1]!, /alt="Bravo"/);
  assert.match(real[2]!, /alt="Charlie"/);
  // The copies carry no alt text and the same links (nothing of them is read or focused).
  assert.equal(sets[1]!.match(/alt=""/g)?.length, 3);
  // The rendition is the smallest one at least 640 px wide, and the real size is given, so nothing shifts.
  assert.match(real[0]!, /src="\/api\/v1\/public\/media\/Alpha\/md"/);
  assert.match(real[0]!, /width="400" height="120"/);
  // The logo is its own content box: the fit is set in custom properties. Its colour (white) is the stylesheet's, not an inline style, and the file itself is untouched on the server.
  assert.match(real[0]!, /class="ls-brand-fit" style="[^"]*--ls-logo-w:[^"]*--ls-logo-fx:/);
  assert.doesNotMatch(html, /filter|brightness/);
  // English: the same row, with the English link name.
  assert.match(
    renderToStaticMarkup(<BrandBand locale="en" brands={brands} />),
    /href="\/en\/products\?brand=a"[^>]*aria-label="See Alpha products"|aria-label="See Alpha products"[^>]*href="\/en\/products\?brand=a"/,
  );
});

test('fewer than three brands are a still, centred row with no copies', () => {
  const two = homeBrands(catalog([brand('a', 'Alpha'), brand('b', 'Bravo')]));
  const html = renderToStaticMarkup(<BrandBand locale="vi" brands={two} />);
  assert.match(html, /data-motion="still"/);
  assert.equal(html.split('<ul ').length - 1, 1, 'one list, nothing repeated to fill a loop');
  assert.doesNotMatch(html, /aria-hidden|inert/);
});
