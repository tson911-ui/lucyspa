import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BRAND_FIT,
  BRAND_MAX_COPIES,
  BRAND_MIN_RUNNING,
  BRAND_PX_PER_SECOND,
  NO_INK,
  brandRowStill,
  fitLogo,
  isOpaqueFile,
  logoSource,
  loopPlan,
  seamStep,
  measureInk as measure,
  timeToShow,
  whiteSilhouette,
  type InkBox,
} from './brand-marquee-core';

// The measurement of a logo that is known to have a content box.
const measureInk = (data: ArrayLike<number>, width: number, height: number) =>
  measure(data, width, height) as InkBox;

// A synthetic logo bitmap: transparent, with filled rectangles standing for lines of letters (RGBA, as a canvas gives it).
const bitmap = (
  width: number,
  height: number,
  boxes: { x: number; y: number; w: number; h: number }[],
  opaque?: { field: [number, number, number]; ink: [number, number, number] },
): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    if (opaque) data.set([...opaque.field, 255], i * 4);
  }
  for (const box of boxes) {
    for (let y = box.y; y < box.y + box.h; y += 1) {
      for (let x = box.x; x < box.x + box.w; x += 1) {
        data.set(opaque ? [...opaque.ink, 255] : [0, 0, 0, 255], (y * width + x) * 4);
      }
    }
  }
  return data;
};

test('measureInk finds the logo inside its margins, whatever the margins are', () => {
  const tight = measure(bitmap(200, 100, [{ x: 0, y: 0, w: 200, h: 100 }]), 200, 100);
  // Fully drawn = a solid block: nothing to tell.
  assert.equal(tight, null);
  const padded = measureInk(bitmap(200, 100, [{ x: 40, y: 40, w: 120, h: 20 }]), 200, 100)!;
  assert.ok(
    Math.abs(padded.w - 0.62) < 0.02 && Math.abs(padded.h - 0.24) < 0.03,
    JSON.stringify(padded),
  );
  assert.ok(padded.x < 0.2 && padded.x > 0.17 && padded.y < 0.4 && padded.y > 0.36);
  // The same logo with other margins has the same content box size.
  const roomy = measureInk(bitmap(400, 200, [{ x: 100, y: 90, w: 240, h: 40 }]), 400, 200)!;
  assert.ok(Math.abs(roomy.w * 400 - padded.w * 200 * 2) < 6);
  assert.equal(
    measure(new Uint8ClampedArray(200 * 100 * 4), 200, 100),
    'blank',
    'a transparent file that draws nothing is blank (left out like a file that does not load)',
  );
  assert.equal(measure(new Uint8ClampedArray(3), 200, 100), null, 'a short buffer');
});

test('measureInk takes the tallest line as the main word and a tagline as the rest', () => {
  // A word 40 rows tall and, after a blank gap, a tagline 8 rows tall.
  const stacked = measureInk(
    bitmap(300, 120, [
      { x: 20, y: 10, w: 260, h: 40 },
      { x: 60, y: 70, w: 180, h: 8 },
    ]),
    300,
    120,
  )!;
  assert.ok(Math.abs(stacked.h - 70 / 120) < 0.05, 'the box holds both lines');
  assert.ok(Math.abs(stacked.main - 42 / 120) < 0.04, `the main line is the word: ${stacked.main}`);
  // The dot of an i or a descender inside the rows of the letters is part of the same line.
  const dotted = measureInk(
    bitmap(300, 120, [
      { x: 20, y: 30, w: 100, h: 30 },
      { x: 130, y: 20, w: 20, h: 50 },
    ]),
    300,
    120,
  )!;
  assert.ok(Math.abs(dotted.main - 52 / 120) < 0.04);
});

test('measureInk reads an opaque file (a JPEG on a field) by its corner colour', () => {
  const jpeg = measureInk(
    bitmap(200, 100, [{ x: 30, y: 40, w: 140, h: 20 }], {
      field: [250, 250, 250],
      ink: [20, 20, 20],
    }),
    200,
    100,
  )!;
  assert.ok(Math.abs(jpeg.w - 0.72) < 0.03 && Math.abs(jpeg.h - 0.24) < 0.03, JSON.stringify(jpeg));
  assert.equal(
    measure(bitmap(200, 100, [], { field: [120, 43, 55], ink: [0, 0, 0] }), 200, 100),
    null,
    'an opaque file of one colour is drawn whole',
  );
});

// New (Owner, 2026-10-29, the brand strip): the logos are white on a burgundy band. A file with transparency is made white by the stylesheet and keeps its shape; an opaque file would become a white box, so it is turned
// into its own white silhouette first: the field disappears, the letters stay white with their edges, nothing is drawn where the file only had its field.
test('isOpaqueFile tells a cut-out logo from a picture with a field of its own', () => {
  assert.equal(isOpaqueFile(bitmap(200, 100, [{ x: 30, y: 40, w: 140, h: 20 }]), 200, 100), false);
  assert.equal(
    isOpaqueFile(
      bitmap(200, 100, [{ x: 30, y: 40, w: 140, h: 20 }], {
        field: [250, 250, 250],
        ink: [20, 20, 20],
      }),
      200,
      100,
    ),
    true,
  );
  // A cut-out that fills nearly the whole picture (a badge) is still a cut-out while more than 1 % of the picture is transparent.
  assert.equal(isOpaqueFile(bitmap(100, 100, [{ x: 1, y: 1, w: 98, h: 98 }]), 100, 100), false);
});

test('whiteSilhouette turns a dark logo on a light field into white on transparency, edges kept', () => {
  const width = 40;
  const height = 20;
  const data = bitmap(width, height, [{ x: 10, y: 5, w: 20, h: 10 }], {
    field: [250, 250, 250],
    ink: [20, 20, 20],
  });
  // One anti-aliased pixel half way between the field and the ink.
  data.set([135, 135, 135, 255], (5 * width + 9) * 4);
  whiteSilhouette(data, width, height);
  const px = (x: number, y: number) => [
    ...data.slice((y * width + x) * 4, (y * width + x) * 4 + 4),
  ];
  assert.deepEqual(px(15, 10), [255, 255, 255, 255], 'the letters are white and drawn');
  assert.deepEqual(px(1, 1), [255, 255, 255, 0], 'the field is not drawn: no box around the logo');
  const edge = px(9, 5)[3]!;
  assert.ok(edge > 60 && edge < 250, `the edge keeps its softness (${edge})`);
  for (let i = 0; i < width * height; i += 1)
    assert.equal(data[i * 4], 255, 'every pixel is white');
});

test('whiteSilhouette reads a light logo on a dark field by its distance from the field', () => {
  const width = 30;
  const height = 10;
  const data = bitmap(width, height, [{ x: 5, y: 2, w: 20, h: 6 }], {
    field: [30, 30, 60],
    ink: [240, 240, 240],
  });
  whiteSilhouette(data, width, height);
  assert.equal(data[(4 * width + 10) * 4 + 3], 255);
  assert.equal(data[3], 0);
});

test('fitLogo draws the main line one unit tall, ratio kept, inside the limits', () => {
  const file = { width: 400, height: 120 };
  // A one-line wordmark whose letters are 40 % of the file's height.
  const word = fitLogo({ x: 0.1, y: 0.3, w: 0.8, h: 0.4, main: 0.4 }, file);
  assert.equal(word.h, 1, 'the box is the content: its height is the letters');
  assert.equal(word.w, 6.667);
  assert.equal(word.fx, 0.1);
  // Two logos with different margins end with the same main-line height: the box over the main line is the same.
  const loose = fitLogo({ x: 0.2, y: 0.4, w: 0.6, h: 0.2, main: 0.2 }, { width: 800, height: 240 });
  assert.equal(loose.h, 1);
  // A logo with a tagline: the whole logo is limited in height, its ratio is kept.
  const tagged = fitLogo({ x: 0, y: 0, w: 0.9, h: 1, main: 0.4 }, { width: 240, height: 200 });
  assert.equal(tagged.h, BRAND_FIT.maxHeight);
  assert.ok(Math.abs(tagged.w / tagged.h - (0.9 * 240) / 200) < 0.01, 'the ratio is kept');
  // A very long wordmark is limited in width.
  const long = fitLogo({ x: 0, y: 0, w: 1, h: 0.1, main: 0.1 }, { width: 2000, height: 100 });
  assert.equal(long.w, BRAND_FIT.maxWidth);
  assert.ok(Math.abs(long.w / long.h - (1 * 2000) / (0.1 * 100)) < 0.5, 'the ratio is kept');
  // Unmeasured: the whole file, letters taken as 40 % of its height.
  const whole = fitLogo(NO_INK, { width: 240, height: 96 });
  assert.equal(whole.fw, 1);
  assert.ok(whole.h <= BRAND_FIT.maxHeight && whole.w <= BRAND_FIT.maxWidth);
});

test('loopPlan: copies to fill the window and a duration from the distance, at a constant speed', () => {
  assert.deepEqual(loopPlan(600, 1200, 40), { copies: 2, seconds: 30 });
  assert.deepEqual(loopPlan(1500, 1200, 40), { copies: 1, seconds: 37.5 });
  // Twice the logos, twice the time: the speed in px per second is the same.
  const few = loopPlan(500, 1000)!;
  const many = loopPlan(1000, 1000)!;
  assert.equal((few.copies * 500) / few.seconds, (many.copies * 1000) / many.seconds);
  assert.equal((many.copies * 1000) / many.seconds, BRAND_PX_PER_SECOND);
  // A runaway window or a list measured at almost nothing never asks for thousands of copies.
  assert.equal(loopPlan(0.5, 1200)!.copies, BRAND_MAX_COPIES);
  assert.equal(loopPlan(40, 100000)!.copies, BRAND_MAX_COPIES);
  assert.equal(loopPlan(0, 1200), null);
  assert.equal(loopPlan(600, 0), null);
});

test('brandRowStill, logoSource, timeToShow', () => {
  assert.equal(brandRowStill(BRAND_MIN_RUNNING - 1), true);
  assert.equal(brandRowStill(BRAND_MIN_RUNNING), false);
  const sources = [
    { url: 'lg', width: 1280 },
    { url: 'sm', width: 320 },
    { url: 'md', width: 640 },
  ];
  assert.equal(logoSource(sources), 'md');
  assert.equal(logoSource([{ url: 'sm', width: 320 }]), 'sm');
  assert.equal(logoSource([]), '');
  // A link 300 px along a half that is 1000 px wide and loops in 25 s stands 16 px inside the window at (300 - 16) / 1000 of the loop.
  assert.ok(Math.abs(timeToShow(300, 16, 1000, 25) - 7.1) < 1e-9);
  // The track only moves left: a link nearer the start than the padding stands at the loop's start, at its own offset; one past the end stays inside the loop.
  assert.equal(timeToShow(0, 16, 1000, 25), 0);
  assert.equal(timeToShow(5, 16, 1000, 25), 0);
  assert.equal(timeToShow(2000, 16, 1000, 25), 25);
  assert.equal(timeToShow(10, 0, 0, 25), 0);
});

test('seamStep: a whole number of device pixels that the layout unit (1/64 px) stores exactly', () => {
  assert.equal(seamStep(1), 1);
  assert.equal(seamStep(2), 0.5);
  assert.equal(seamStep(3), 1);
  assert.equal(seamStep(1.25), 4);
  assert.equal(seamStep(0), 1);
  for (const ratio of [1, 1.25, 1.5, 2, 2.5, 3, 4]) {
    const step = seamStep(ratio);
    assert.ok(
      Math.abs(step * ratio - Math.round(step * ratio)) < 1e-6,
      `device pixels at ${ratio}`,
    );
    assert.ok(Math.abs(step * 64 - Math.round(step * 64)) < 1e-6, `layout units at ${ratio}`);
  }
});
