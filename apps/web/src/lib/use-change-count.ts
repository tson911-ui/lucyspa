import { useState } from 'react';

export interface ChangeState {
  value: unknown;
  count: number;
}

/**
 * The step of the counter: a first value (null or undefined before) and the same value again are not changes; every other value counts once.
 * Pure, so the rule is tested without a renderer.
 */
export function nextChange(state: ChangeState, value: unknown): ChangeState {
  if (Object.is(state.value, value)) return state;
  const arrived = state.value === null || state.value === undefined;
  return { value, count: arrived ? state.count : state.count + 1 };
}

/**
 * How many times `value` changed since it first had a value: 0 until the first real change. Used with `key` to replay a short CSS cue
 * (a pop, a flash) each time a confirmed value changes, and NEVER on the first load. The count is derived while rendering (no effect, no
 * timer, no stale state), and a cue that is already playing is simply replaced by the next one, so quick repeated changes never stack
 * animations.
 */
export function useChangeCount(value: unknown): number {
  const [state, setState] = useState<ChangeState>({ value, count: 0 });
  const next = nextChange(state, value);
  if (next !== state) setState(next);
  return next.count;
}
