import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextChange, type ChangeState } from './use-change-count';

const run = (values: unknown[]): number[] => {
  let state: ChangeState = { value: values[0], count: 0 };
  return values.slice(1).map((value) => (state = nextChange(state, value)).count);
};

test('a value that arrives (null or undefined before) is not a change, and neither is the same value again', () => {
  let state = nextChange({ value: null, count: 0 }, 3);
  assert.deepEqual(state, { value: 3, count: 0 });
  assert.equal(nextChange(state, 3), state, 'the same state object: no update, no render');
  state = nextChange({ value: undefined, count: 0 }, 'x');
  assert.equal(state.count, 0);
});

test('each later change counts once; quick repeated changes are counted, never lost (the cue is replaced, not stacked)', () => {
  assert.deepEqual(run([3, 4, 4, 5, 4, 4, 9]), [1, 1, 2, 3, 3, 4]);
});
