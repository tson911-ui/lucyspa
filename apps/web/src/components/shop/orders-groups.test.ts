import type { OnlineOrderState } from '@lucy-spa/contracts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchesGroup, ORDER_GROUPS } from './orders-screens';

// Step 5 (account PNG 18): the order list's filter chips. Active chip and shown cards must agree; "all" shows every state.
const STATES: OnlineOrderState[] = [
  'AWAITING_PAYMENT',
  'PAID',
  'READY_TO_SHIP',
  'WAITING_GOODS',
  'SHIPPED',
  'DELIVERY_FAILED',
  'COMPLETED',
  'CANCELLED',
];

test('order chips: every state is in exactly one named group, and "all" shows every state', () => {
  assert.deepEqual([...ORDER_GROUPS], ['all', 'awaiting', 'processing', 'done', 'cancelled']);
  for (const state of STATES) {
    assert.equal(matchesGroup(state, 'all'), true);
    const owners = ORDER_GROUPS.filter((group) => group !== 'all' && matchesGroup(state, group));
    assert.equal(owners.length, 1, state + ' belongs to one group, got ' + owners.join(','));
  }
});

test('order chips: the groups hold the states a customer expects', () => {
  assert.equal(matchesGroup('AWAITING_PAYMENT', 'awaiting'), true);
  assert.equal(matchesGroup('SHIPPED', 'processing'), true);
  assert.equal(matchesGroup('DELIVERY_FAILED', 'processing'), true);
  assert.equal(matchesGroup('COMPLETED', 'done'), true);
  assert.equal(matchesGroup('CANCELLED', 'cancelled'), true);
  assert.equal(matchesGroup('COMPLETED', 'cancelled'), false);
});
