import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOYALTY_TIERS_V1 } from '@lucy-spa/contracts';
import { renderToStaticMarkup } from 'react-dom/server';
import { TierChip, TierIcon, tierRank } from './tier-icon';

// New (Owner, 2026-11-01): the member tier table has a small round badge before each tier's name.
// The badge is told by the tier's place in the shared tier table (the source files may not name a colour or a tier in words: a style test forbids it),
// so this test pins the order that the ranks rely on.
test('the ranks are the places of the five tiers in the shared tier table: none, then silver, gold, platinum, diamond, ruby', () => {
  assert.deepEqual(
    LOYALTY_TIERS_V1.map((entry) => entry.tier),
    ['NONE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'RUBY'],
  );
  assert.deepEqual(
    ['NONE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'RUBY', 'OTHER'].map(tierRank),
    [0, 1, 2, 3, 4, 5, -1],
  );
});

// Migration (Owner, 2026-11-02): the 2026-11-01 requirement was five different glyphs on one round badge (a ring, a star, a hexagon, a gem, a drop). The requirement that replaced it: each tier is drawn as its
// MATERIAL: the first three tiers are precious metals (one bar drawing, told apart by tone), the fourth a diamond with facets, the fifth a ruby with facets; no star, no drop, no generic medal.
test('the three metals share one bar drawing, the diamond and the ruby are different faceted stones; the badge is decoration (hidden, no focus) and "no tier" and an unknown tier draw none', () => {
  const drawing = (tier: string) => {
    const html = renderToStaticMarkup(<TierIcon tier={tier} />);
    assert.match(html, /class="ls-mem-tier-icon"/);
    assert.match(html, /aria-hidden="true"/);
    assert.match(html, /focusable="false"/);
    assert.doesNotMatch(html, /<title|aria-label|role=|tabindex|<animate|<filter|gradient|style=/i);
    // the colour comes from the token of the rank, never from the markup
    assert.doesNotMatch(html, /#[0-9a-f]{3,8}\b|rgb\(/i);
    assert.match(html, new RegExp(`data-rank="${String(tierRank(tier))}"`));
    // the badge disc is the same for every tier; what is compared is the drawing on it
    return html.replace(/^.*?<\/circle>/s, '').replace(/data-rank="\d"/, '');
  };
  const [silver, gold, platinum, diamond, ruby] = [
    'SILVER',
    'GOLD',
    'PLATINUM',
    'DIAMOND',
    'RUBY',
  ].map(drawing);
  assert.equal(silver, gold, 'the metals are one bar');
  assert.equal(gold, platinum, 'the metals are one bar');
  assert.notEqual(diamond, silver);
  assert.notEqual(ruby, silver);
  assert.notEqual(diamond, ruby, 'the two stones differ in cut');
  // A bar is three drawn parts (its top, its front and a line of light); a diamond has seven facets and a ruby nine; none is a single outline of a star or a drop.
  const faces = (tier: string) =>
    renderToStaticMarkup(<TierIcon tier={tier} />).match(/class="ls-mem-tier-face"/g)?.length ?? 0;
  assert.deepEqual(['SILVER', 'DIAMOND', 'RUBY'].map(faces), [2, 7, 9]);
  assert.match(renderToStaticMarkup(<TierIcon tier="GOLD" />), /ls-mem-tier-shine/);
  assert.equal(renderToStaticMarkup(<TierIcon tier="NONE" />), '');
  assert.equal(renderToStaticMarkup(<TierIcon tier="OTHER" />), '');
  assert.match(renderToStaticMarkup(<TierIcon tier="RUBY" small />), /data-size="small"/);
});

test('a wallet chip carries the tier\'s own mark and its name; "no tier yet" keeps the plain award mark', () => {
  const ruby = renderToStaticMarkup(<TierChip tier="RUBY">Ruby</TierChip>);
  assert.match(ruby, /ls-mem-tier-icon/);
  assert.match(ruby, /Ruby<\/span>$/);
  assert.doesNotMatch(ruby, /lucide|award/i);
  const none = renderToStaticMarkup(<TierChip tier="NONE">Chưa có hạng</TierChip>);
  assert.doesNotMatch(none, /ls-mem-tier-icon/);
  assert.match(none, /<svg[^>]*aria-hidden="true"/);
  assert.match(none, /Chưa có hạng/);
});
