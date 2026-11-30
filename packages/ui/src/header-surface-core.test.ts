import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  STUCK_OFF_PX,
  STUCK_ON_PX,
  SURFACE_OFF_PX,
  SURFACE_ON_PX,
  SHRINK_PARTS,
  SURFACE_QUIET_MS,
  pixelFraction,
  shrinkStart,
  surfaceNext,
} from './header-surface-core';

// Owner, 2026-11-30 (scroll smoothness, choice 1): the shrink is one layout plus a transform trip from where each part was drawn.
test('shrinkStart: the inverse of the layout change, so the first frame of the trip is what was drawn before it', () => {
  // 1440 px: the bar 80 to 64 px, LUCY 42 to 38 px, centred in the bar.
  assert.deepEqual(
    shrinkStart(
      'surface',
      { left: 0, top: 0, height: 80, width: 1440 },
      { left: 0, top: 0, height: 64, width: 1440 },
    ),
    { x: 0, y: 0, scale: 1.25 },
  );
  assert.deepEqual(
    shrinkStart(
      'part',
      { left: 0, top: 20, height: 40, width: 40 },
      { left: 0, top: 12, height: 40, width: 40 },
    ),
    { x: 0, y: 8, scale: 1 },
  );
  const word = shrinkStart(
    'word',
    { left: 0, top: 19, height: 42, width: 133 },
    { left: 0, top: 13, height: 38, width: 120.4 },
  );
  assert.ok(word);
  assert.equal(word.y, 8);
  assert.ok(Math.abs(word.scale - 133 / 120.4) < 1e-9);
  // The word rests at a fractional place (653.469 px); a transformed box is drawn at the rounded one, so the trip holds the fraction as x.
  const placed = shrinkStart(
    'word',
    { left: 653.469, top: 19, height: 42, width: 133 },
    { left: 659.797, top: 13, height: 38, width: 120.4 },
  );
  assert.ok(placed);
  assert.ok(Math.abs(placed.x - -0.203) < 1e-9);
  assert.ok(Math.abs(pixelFraction(653.469) - 0.469) < 1e-9);
  assert.ok(Math.abs(pixelFraction(144.688) - -0.312) < 1e-9);
  // Growing back from a shrink in flight: the start is what is drawn at that moment (a surface drawn 70 px tall over a 80 px layout box).
  assert.deepEqual(
    shrinkStart(
      'surface',
      { left: 0, top: 0, height: 70, width: 1440 },
      { left: 0, top: 0, height: 80, width: 1440 },
    ),
    { x: 0, y: 0, scale: 0.875 },
  );
  // Nothing moves (a large text size, where the bar keeps its own height): no trip.
  assert.equal(
    shrinkStart(
      'surface',
      { left: 0, top: 0, height: 96, width: 390 },
      { left: 0, top: 0, height: 96, width: 390 },
    ),
    null,
  );
  assert.equal(
    shrinkStart(
      'word',
      { left: 0, top: 5, height: 30, width: 90 },
      { left: 0, top: 5.1, height: 30, width: 90 },
    ),
    null,
  );
  assert.equal(
    shrinkStart(
      'part',
      { left: 0, top: 0, height: 0, width: 0 },
      { left: 0, top: 0, height: 0, width: 0 },
    ),
    null,
  );
});

test('the travelling parts are leaves: never the bar, the zones or a wrapper that holds a panel', () => {
  for (const wrapper of [
    '.ls-site-header',
    '.ls-site-header-row',
    '.ls-site-start',
    '.ls-site-endzone',
    '.ls-site-tools',
    '.ls-site-account,',
    '.ls-menu,',
    '.ls-site-brand,',
  ]) {
    assert.ok(!`${SHRINK_PARTS},`.includes(`${wrapper.replace(/,$/, '')},`), wrapper);
  }
  assert.match(SHRINK_PARTS, /\.ls-menu > :not\(\.ls-popover\)/);
});

// Owner, 2026-10-29 (DESIGN.md 18.4 "Header surface"): flat at the top, white glass once the page has scrolled under the stuck bar.
test('the glass appears when the page is scrolled and the bar is stuck, and not before', () => {
  assert.equal(surfaceNext(false, 0, 0), false, 'at the top (no announcement bar) the bar is flat');
  assert.equal(
    surfaceNext(false, SURFACE_ON_PX - 1, 0),
    false,
    'a scroll of a few px is still flat',
  );
  assert.equal(surfaceNext(false, SURFACE_ON_PX, 0), true);
  assert.equal(surfaceNext(false, 400, STUCK_ON_PX), true, 'stuck within half a pixel');
  // The announcement bar is still above the header: the bar has not stuck yet, however far the page moved.
  assert.equal(surfaceNext(false, 30, 14), false);
  assert.equal(surfaceNext(false, 30, STUCK_ON_PX + 0.1), false);
});

test('the two thresholds are apart, so a position between them keeps the state (no flicker near the switch)', () => {
  assert.ok(SURFACE_ON_PX > SURFACE_OFF_PX);
  assert.ok(STUCK_OFF_PX > STUCK_ON_PX);
  for (const scrolled of [SURFACE_OFF_PX + 1, SURFACE_ON_PX - 1]) {
    assert.equal(surfaceNext(true, scrolled, 0), true, `shown stays shown at ${scrolled}`);
    assert.equal(surfaceNext(false, scrolled, 0), false, `flat stays flat at ${scrolled}`);
  }
  for (const gap of [STUCK_ON_PX + 0.5, STUCK_OFF_PX - 0.5]) {
    assert.equal(surfaceNext(true, 300, gap), true, `shown stays shown at a gap of ${gap}`);
    assert.equal(surfaceNext(false, 300, gap), false, `flat stays flat at a gap of ${gap}`);
  }
});

test('the glass goes back to flat at the top and when the announcement bar returns', () => {
  assert.equal(surfaceNext(true, 0, 0), false);
  assert.equal(surfaceNext(true, SURFACE_OFF_PX, 0), false);
  assert.equal(surfaceNext(true, 120, STUCK_OFF_PX), false, 'the bar is free again');
  assert.equal(surfaceNext(true, 120, 0), true);
});

test('the quiet window after a route change is a time, not a count of frames', () => {
  assert.ok(SURFACE_QUIET_MS >= 1000 && SURFACE_QUIET_MS <= 3000);
});
