import test from 'node:test';
import assert from 'node:assert/strict';
import {
  orderWithTrust,
  hasTrustTriggeredEnd,
  isTrustEligibleToWin,
} from '../../../dist/engine/trust.js';

test('TRUST-001-C1: Trust is always fixed in second position', () => {
  assert.deepEqual(orderWithTrust('human'), ['human', 'trust']);
  assert.deepEqual(orderWithTrust('p1'), ['p1', 'trust']);
});

test('TRUST-001-C2: 17 connected cities does not trigger game end', () => {
  const state = { connectedCities: 17, plants: [3, 6], cash: 50 };
  assert.equal(hasTrustTriggeredEnd(state), false);
});

test('TRUST-001-C3: 18 connected cities triggers game end', () => {
  const state = { connectedCities: 18, plants: [3, 6], cash: 50 };
  assert.equal(hasTrustTriggeredEnd(state), true);
});

test('TRUST-001-C4: 19 connected cities triggers game end', () => {
  const state = { connectedCities: 19, plants: [3, 6], cash: 50 };
  assert.equal(hasTrustTriggeredEnd(state), true);
});

test('TRUST-001-C5: Trust is never eligible to win', () => {
  assert.equal(isTrustEligibleToWin(), false);
});
