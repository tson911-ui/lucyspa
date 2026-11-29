import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PublicService, PublicServiceGroup } from '@lucy-spa/contracts';
import { frameImage } from './public-image';
import { groupPicture, servicePicture } from './service-pictures';
import { CARD_SIZES, FIRST_ROW, HERO_SIZES, preloadPlan, TILE_SIZES } from './services-preload';

const service = (code: string): PublicService => ({
  code,
  name: code,
  description: null,
  priceMinVnd: '100000',
  priceMaxVnd: '100000',
  pricingUnit: 'PER_SERVICE',
  estimatedMinMinutes: 30,
  estimatedMaxMinutes: 30,
  seoDescription: null,
  englishApproved: false,
  image: null,
});
const group = (code: string, services: string[]): PublicServiceGroup => ({
  code,
  name: code,
  image: null,
  services: services.map(service),
});

// New (Owner, 2026-10-24, third order): a group change must not show pictures arriving after the swap. The plan names what each view shows first so the client can warm it.
test('preload plan: "Tất cả" is the four tiles; a group is its hero and the first row of cards; every entry asks with the hints the visible picture uses', () => {
  const groups = [
    group('GOI_DAU', ['GOI_THUONG', 'GOI_CAO_CAP', 'GOI_DUONG_SINH', 'GOI_DUONG_SINH_PLUS', 'X5']),
    group('CHAM_SOC_DA_MAT', ['PHA_GEL']),
    group('NAIL', []),
    group('MASSAGE', ['MASSAGE_CHAN_30']),
  ];
  const plan = preloadPlan(groups);
  assert.deepEqual(Object.keys(plan), ['', 'GOI_DAU', 'CHAM_SOC_DA_MAT', 'NAIL', 'MASSAGE']);
  assert.equal(plan['']?.length, 4, 'the four tiles');
  const head = groups[0] as PublicServiceGroup;
  const first = plan['GOI_DAU'] ?? [];
  assert.equal(first.length, 1 + FIRST_ROW, 'hero + first row of cards');
  const hero = frameImage(groupPicture(head), HERO_SIZES);
  assert.ok(hero.src !== null);
  assert.deepEqual(first[0], { src: hero.src, srcSet: hero.srcSet, sizes: HERO_SIZES });
  const card = frameImage(servicePicture(head.services[0] as PublicService, head), CARD_SIZES);
  assert.ok(card.src !== null);
  assert.deepEqual(first[1], { src: card.src, srcSet: card.srcSet, sizes: CARD_SIZES });
  const tile = frameImage(groupPicture(head), TILE_SIZES);
  assert.ok(tile.src !== null);
  assert.deepEqual(plan['']?.[0], { src: tile.src, srcSet: tile.srcSet, sizes: TILE_SIZES });
  assert.equal(
    (plan['NAIL'] ?? []).length,
    1,
    'a group with no service still has its hero, and nothing else',
  );
});
