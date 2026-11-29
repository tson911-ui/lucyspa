import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  STUCK_OFF_PX,
  STUCK_ON_PX,
  SURFACE_OFF_PX,
  SURFACE_ON_PX,
  SURFACE_QUIET_MS,
  surfaceNext,
} from './header-surface-core';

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
