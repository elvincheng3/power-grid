import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteAndBuyResource } from '../../../dist/engine/resource-market.js';

function makeState() {
  return {
    coal: [
      { price: 3, available: 2 },
      { price: 1, available: 2 },
      { price: 2, available: 1 },
    ],
    oil: [{ price: 4, available: 2 }],
    garbage: [{ price: 7, available: 1 }],
    uranium: [{ price: 14, available: 1 }],
    usaCoalReserve: 3,
  };
}

test('RES-MKT-001-C1: buys cheapest available slots first across multiple prices', () => {
  const state = makeState();
  const snapshot = structuredClone(state);
  const result = quoteAndBuyResource(state, {
    resource: 'coal',
    quantity: 4,
    cash: 20,
    usaMap: false,
  });

  assert.equal(result.ok, true);
  // 2 @ 1 + 1 @ 2 + 1 @ 3 = 7
  assert.equal(result.totalCost, 7);
  assert.equal(result.remainingCash, 13);
  assert.deepEqual(result.state.coal, [
    { price: 3, available: 1 },
    { price: 1, available: 0 },
    { price: 2, available: 0 },
  ]);
  assert.equal(result.state.usaCoalReserve, 3);
  assert.deepEqual(state, snapshot);
});

test('RES-MKT-001-C2: USA map falls back to usaCoalReserve at price 8 for coal', () => {
  const state = makeState();
  const snapshot = structuredClone(state);
  const result = quoteAndBuyResource(state, {
    resource: 'coal',
    quantity: 7,
    cash: 30,
    usaMap: true,
  });

  assert.equal(result.ok, true);
  // regular: 2@1 + 1@2 + 2@3 = 10; reserve: 2@8 = 16; total = 26
  assert.equal(result.totalCost, 26);
  assert.equal(result.remainingCash, 4);
  assert.deepEqual(result.state.coal, [
    { price: 3, available: 0 },
    { price: 1, available: 0 },
    { price: 2, available: 0 },
  ]);
  assert.equal(result.state.usaCoalReserve, 1);
  assert.deepEqual(state, snapshot);
});

test('RES-MKT-001-C3: non-USA map ignores usaCoalReserve', () => {
  const state = makeState();
  const snapshot = structuredClone(state);
  const result = quoteAndBuyResource(state, {
    resource: 'coal',
    quantity: 6,
    cash: 100,
    usaMap: false,
  });

  assert.equal(result.ok, false);
  assert.match(result.reason, /stock/i);
  assert.deepEqual(state, snapshot);
});

test('RES-MKT-001-C4: rejects insufficient stock atomically including USA reserve exhaustion', () => {
  const state = makeState();
  const snapshot = structuredClone(state);
  const result = quoteAndBuyResource(state, {
    resource: 'coal',
    quantity: 9,
    cash: 100,
    usaMap: true,
  });

  assert.equal(result.ok, false);
  assert.match(result.reason, /stock/i);
  assert.deepEqual(state, snapshot);
});

test('RES-MKT-001-C5: rejects insufficient cash atomically without mutating state', () => {
  const state = makeState();
  const snapshot = structuredClone(state);
  const result = quoteAndBuyResource(state, {
    resource: 'coal',
    quantity: 4,
    cash: 6,
    usaMap: false,
  });

  assert.equal(result.ok, false);
  assert.match(result.reason, /cash/i);
  assert.deepEqual(state, snapshot);
});

test('RES-MKT-001-C6: rejects invalid quantities (zero, negative, non-integer, unsafe integer)', () => {
  const state = makeState();
  const snapshot = structuredClone(state);
  for (const quantity of [0, -2, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
    const result = quoteAndBuyResource(state, {
      resource: 'oil',
      quantity,
      cash: 100,
      usaMap: false,
    });
    assert.equal(result.ok, false);
    assert.deepEqual(state, snapshot);
  }
});
