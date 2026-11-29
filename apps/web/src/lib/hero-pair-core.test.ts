import assert from 'node:assert/strict';
import { test } from 'node:test';
import type {
  PublicProductCard,
  PublicProductCategory,
  PublicProductsResponse,
  PublicServiceGroup,
  PublicSlideImage,
} from '@lucy-spa/contracts';
import {
  heroAutoplayRuns,
  heroLayerOf,
  heroProductSlides,
  heroServiceSlides,
  heroViewReducer,
  HERO_AUTOPLAY_MS,
  HERO_FADE_MS,
  HERO_MAX_SLIDES,
  HERO_NO_TRAIL,
  HERO_RETRY_MS,
  HERO_STAGGER_MS,
  HERO_TRAIL_MS,
  plain,
  productTiles,
  resolvePictures,
  serviceTiles,
  shownHeroIndex,
  type HeroView,
  type HeroViewAction,
} from './hero-pair-core';

const photo = (name: string): PublicSlideImage => ({
  alt: `Ảnh ${name}`,
  width: 1200,
  height: 900,
  sources: [
    { url: `/api/v1/public/media/${name}/md`, width: 640 },
    { url: `/api/v1/public/media/${name}/lg`, width: 1280 },
  ],
});

const group = (code: string, name: string, image: PublicSlideImage | null = null) => ({
  description: null,
  group: { code, name, image, services: [] } as PublicServiceGroup,
});

const category = (
  code: string,
  name: string,
  image: PublicSlideImage | null = null,
  parentCode: string | null = null,
): PublicProductCategory => ({ code, name, image, parentCode }) as PublicProductCategory;

const card = (code: string, name: string, over: Partial<PublicProductCard> = {}) =>
  ({
    code,
    name,
    image: null,
    featured: false,
    brand: null,
    category: null,
    ...over,
  }) as PublicProductCard;

const catalog = (
  categories: PublicProductCategory[],
  items: PublicProductCard[] = [],
): PublicProductsResponse =>
  ({
    hero: null,
    commitment: null,
    categories,
    brands: [],
    items,
    page: 1,
    pageSize: 20,
    total: items.length,
  }) as PublicProductsResponse;

const REAL_GROUPS = [
  group('GOI_DAU', 'Gội đầu'),
  group('CHAM_SOC_DA_MAT', 'Chăm sóc da mặt'),
  group('NAIL', 'Nail'),
  group('MASSAGE', 'Massage'),
];

test('plain: no accents, đ as d, separators as spaces', () => {
  assert.equal(plain('Chăm sóc da mặt'), 'cham soc da mat');
  assert.equal(plain('GOI_DAU'), 'goi dau');
  assert.equal(plain('Đặt'), 'dat');
});

test('services with no Owner photo fall back to the matching illustration, each once, in the Owner order', () => {
  const tiles = serviceTiles(REAL_GROUPS, 'vi');
  assert.deepEqual(
    tiles.map((tile) => tile.image?.sources[0]?.url),
    [
      '/boutique/hairwash-720.webp',
      '/boutique/facial-720.webp',
      '/boutique/nails-720.webp',
      '/boutique/massage-720.webp',
    ],
  );
  assert.deepEqual(
    tiles.map((tile) => tile.href),
    [
      '/vi/services?group=GOI_DAU',
      '/vi/services?group=CHAM_SOC_DA_MAT',
      '/vi/services?group=NAIL',
      '/vi/services?group=MASSAGE',
    ],
  );
  assert.deepEqual(
    tiles.map((tile) => tile.name),
    ['Gội đầu', 'Chăm sóc da mặt', 'Nail', 'Massage'],
    'the real group names, never an illustration caption',
  );
});

test('a group with no photo and no matching illustration has no picture (the flat placeholder), and is not in the carousel', () => {
  const groups = [group('GOI_DAU', 'Gội đầu'), group('COMBO', 'Trọn gói')];
  const tiles = serviceTiles(groups, 'vi');
  assert.equal(tiles[1]?.image, null);
  assert.deepEqual(
    heroServiceSlides(groups, 'vi').map((slide) => slide.id),
    ['GOI_DAU'],
  );
});

test('the Owner photos win, and photos and illustrations never mix in one set', () => {
  const groups = [group('GOI_DAU', 'Gội đầu', photo('goi')), group('NAIL', 'Nail')];
  const tiles = serviceTiles(groups, 'vi');
  assert.equal(tiles[0]?.image?.sources[0]?.url, '/api/v1/public/media/goi/md');
  assert.equal(tiles[1]?.image, null, 'no illustration next to a real photo');
  const slides = heroServiceSlides(groups, 'vi');
  assert.deepEqual(
    slides.map((slide) => slide.id),
    ['GOI_DAU'],
  );
  assert.equal(slides[0]?.label, 'Gội đầu');
  assert.equal(slides[0]?.image.alt, 'Ảnh goi');
});

test('the services carousel is capped and uses the groups it is given in order', () => {
  const many = Array.from({ length: 9 }, (_, n) => group(`G${n}`, `Nhóm ${n}`, photo(`p${n}`)));
  const slides = heroServiceSlides(many, 'en');
  assert.equal(slides.length, HERO_MAX_SLIDES);
  assert.equal(slides[0]?.href, '/en/services?group=G0');
  assert.deepEqual(heroServiceSlides([], 'vi'), []);
});

test('cosmetics: top-level categories only, filtered links, illustrations matched by name; a sub-category is never a tile', () => {
  const products = catalog([
    category('serum', 'Serum'),
    category('skin-care', 'Chăm sóc da'),
    category('toner', 'Toner', null, 'skin-care'),
    category('khac', 'Khác'),
  ]);
  const tiles = productTiles(products, 'vi');
  assert.deepEqual(
    tiles.map((tile) => tile.key),
    ['serum', 'skin-care', 'khac'],
  );
  assert.equal(tiles[0]?.image?.sources[0]?.url, '/boutique/serum-720.webp');
  assert.equal(tiles[1]?.image?.sources[0]?.url, '/boutique/skincare-720.webp');
  // No illustration fits "Khác": the tile takes the spare unbranded one (no image icon, Owner 2026-10-20) ...
  assert.equal(tiles[2]?.image?.sources[0]?.url, '/boutique/cream-720.webp');
  assert.equal(tiles[0]?.href, '/vi/products?category=serum');
  // ... but the carousel never captions a picture that only fills space.
  assert.deepEqual(
    heroProductSlides(products, 'vi').map((slide) => slide.id),
    ['serum', 'skin-care'],
  );
  assert.equal(productTiles(products, 'vi', false)[2]?.image, null);
});

test('cosmetics carousel: with no category photo the featured products that have a photo come before any illustration, each linking to itself', () => {
  const products = catalog(
    [category('skin-care', 'Chăm sóc da')],
    [
      card('kem-a', 'Kem A', { featured: true, image: photo('a') }),
      card('kem-b', 'Kem B', { featured: false, image: photo('b') }),
      card('kem-c', 'Kem C', { featured: true, image: null }),
    ],
  );
  const slides = heroProductSlides(products, 'vi');
  assert.deepEqual(
    slides.map((slide) => [slide.id, slide.href]),
    [['product-kem-a', '/vi/products/kem-a']],
  );
});

test('cosmetics carousel: a real category photo beats the featured products and the illustrations', () => {
  const products = catalog(
    [category('skin-care', 'Chăm sóc da', photo('cat')), category('serum', 'Serum')],
    [card('kem-a', 'Kem A', { featured: true, image: photo('a') })],
  );
  assert.deepEqual(
    heroProductSlides(products, 'vi').map((slide) => slide.id),
    ['skin-care'],
  );
});

test('no catalog, no category, no slide: nothing is invented', () => {
  assert.deepEqual(heroProductSlides(null, 'vi'), []);
  assert.deepEqual(heroProductSlides(catalog([]), 'vi'), []);
  assert.deepEqual(productTiles(undefined, 'vi'), []);
  assert.deepEqual(resolvePictures([], []), []);
});

// New (Owner, 2026-10-26): the two cards' pictures run by themselves, about 5 s each, replacing "the hero cards do not move by themselves" of 2026-10-22 for these two carousels only.
test('heroAutoplayRuns: more than one picture, and nothing holding it: not paused, no pointer on it, no keyboard focus in it, on the screen, tab shown', () => {
  const free = {
    count: 4,
    paused: false,
    pointerIn: false,
    focusIn: false,
    onScreen: true,
    tabShown: true,
  };
  assert.equal(heroAutoplayRuns(free), true);
  assert.equal(heroAutoplayRuns({ ...free, count: 1 }), false, 'one picture never runs');
  assert.equal(heroAutoplayRuns({ ...free, count: 0 }), false);
  assert.equal(
    heroAutoplayRuns({ ...free, paused: true }),
    false,
    'the visitor paused it (or reduced motion did)',
  );
  assert.equal(
    heroAutoplayRuns({ ...free, pointerIn: true }),
    false,
    'a pointer rests on the carousel',
  );
  assert.equal(heroAutoplayRuns({ ...free, focusIn: true }), false, 'keyboard focus is inside it');
  assert.equal(heroAutoplayRuns({ ...free, onScreen: false }), false, 'off the screen');
  assert.equal(heroAutoplayRuns({ ...free, tabShown: false }), false, 'the tab is hidden');
  assert.equal(HERO_AUTOPLAY_MS, 5000);
  assert.ok(
    HERO_STAGGER_MS > 0 && HERO_STAGGER_MS < HERO_AUTOPLAY_MS,
    'the cosmetics card starts later, never on the same tick',
  );
  // Migration (Owner, 2026-10-26, fourth round): old requirement, the trail is at least the 320 ms of the slow token. New: the fade is the 800 ms hero token and the trail is longer than it.
  assert.equal(HERO_FADE_MS, 800);
  assert.ok(
    HERO_TRAIL_MS > HERO_FADE_MS && HERO_TRAIL_MS < HERO_AUTOPLAY_MS,
    'the replaced picture stays drawn longer than the whole fade, and well inside the wait',
  );
  assert.equal(HERO_AUTOPLAY_MS, 5000, 'the still time is not lengthened: the cycle stays 5 s');
  assert.ok(HERO_RETRY_MS > 0 && HERO_RETRY_MS < HERO_AUTOPLAY_MS);
});

// New (Owner, 2026-10-26, third round): which pictures a card draws while one fades in. Only the replaced one stays opaque beneath it (never another picture of the card), and a quick sequence of
// changes (next, next; next, back) keeps a picture under every fading one, so no frame shows the grey behind the pictures.
const reduce = (steps: HeroViewAction[], start: HeroView = { chosen: 0, trail: HERO_NO_TRAIL }) =>
  steps.reduce(heroViewReducer, start);
const layers = (view: HeroView, count: number) =>
  Array.from({ length: count }, (_, index) => heroLayerOf(view, view.chosen, index).layer);

test('heroViewReducer: the replaced picture stays drawn under the new one until the stack settles; nothing else is drawn', () => {
  const next = reduce([{ kind: 'show', to: 1 }]);
  assert.equal(next.chosen, 1);
  assert.deepEqual(layers(next, 4), ['under', 'on', null, null], 'only the old and the new one');
  const settled = reduce([{ kind: 'settle' }], next);
  assert.deepEqual(layers(settled, 4), [null, 'on', null, null]);
  assert.equal(
    heroViewReducer(settled, { kind: 'settle' }),
    settled,
    'settling twice changes nothing',
  );
  assert.equal(
    heroViewReducer(next, { kind: 'show', to: 1 }),
    next,
    'the shown picture again changes nothing',
  );
});

test('heroViewReducer: the last picture to the first, and quick changes keep every fading picture over another', () => {
  const wrap = reduce([{ kind: 'show', to: 0 }], { chosen: 3, trail: HERO_NO_TRAIL });
  assert.deepEqual(
    layers(wrap, 4),
    ['on', null, null, 'under'],
    '3 to 0: 3 stays under 0 while it fades in',
  );
  // 0 -> 1 -> 2 inside one fade: 1 is still fading in, so it and 0 both stay drawn, the most recent on top
  const quick = reduce([
    { kind: 'show', to: 1 },
    { kind: 'show', to: 2 },
  ]);
  assert.deepEqual(layers(quick, 4), ['under', 'under', 'on', null]);
  const z = (index: number) => heroLayerOf(quick, quick.chosen, index).z;
  assert.ok(
    z(2) > z(1) && z(1) > z(0) && z(0) > 0,
    'shown over the last replaced over the one before',
  );
  assert.equal(reduce([{ kind: 'settle' }], quick).trail, HERO_NO_TRAIL);
});

test('heroViewReducer: going back to the picture under the fading one makes the fading one leave; going on to a leaving one brings it back', () => {
  const back = reduce([
    { kind: 'show', to: 1 },
    { kind: 'show', to: 0 },
  ]);
  assert.equal(back.chosen, 0);
  assert.deepEqual(
    layers(back, 3),
    ['on', 'leaving', null],
    '1 was fading in: it fades out over 0, which is drawn',
  );
  assert.ok(heroLayerOf(back, 0, 1).z > heroLayerOf(back, 0, 0).z, 'the leaving one is above');
  const again = heroViewReducer(back, { kind: 'show', to: 1 });
  assert.deepEqual(
    layers(again, 3),
    ['under', 'on', null],
    'back to the leaving one: it fades in again',
  );
});

// Old (Owner, 2026-10-22, DESIGN.md 18.0.4, D2): the hero cards do not move by themselves; the picture is the preview a mouse rests on, else the chosen chip's, else the first. The index rule stays.
test('shownHeroIndex: a preview wins, then the chosen chip, then the first picture; indexes are clamped', () => {
  assert.equal(shownHeroIndex(4, null, null), 0, 'nothing chosen: the first picture');
  assert.equal(shownHeroIndex(4, 2, null), 2, 'the chosen chip');
  assert.equal(shownHeroIndex(4, 2, 3), 3, 'a mouse preview shows over the chosen chip');
  assert.equal(shownHeroIndex(4, 2, null), 2, 'leaving the chip gives the chosen picture back');
  assert.equal(shownHeroIndex(2, 5, null), 1, 'a list that shrank never points past its end');
  assert.equal(shownHeroIndex(0, 3, 2), 0, 'no picture: zero, never negative');
});
