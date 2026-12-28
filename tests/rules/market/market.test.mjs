import test from 'node:test';
import assert from 'node:assert/strict';
import {
  drawAndRefill,
  minimumBid,
  normalizeMarket,
} from '../../../dist/engine/market.js';

// Source: Power Grid: Recharged manual, pp. 3–4, 7–8.
// Market is sorted ascending: 4 current + 4 future in Steps 1–2, single current market in Step 3.

test('normalizeMarket splits 4 current and remaining future in Steps 1 and 2', () => {
  const plants = [10, 4, 8, 3, 9, 5, 7, 6].map((number) => ({ number }));

  const step1 = normalizeMarket(plants, 1);
  assert.deepEqual(step1.current.map((p) => p.number), [3, 4, 5, 6]);
  assert.deepEqual(step1.future.map((p) => p.number), [7, 8, 9, 10]);

  const step2 = normalizeMarket(plants, 2);
  assert.deepEqual(step2.current.map((p) => p.number), [3, 4, 5, 6]);
  assert.deepEqual(step2.future.map((p) => p.number), [7, 8, 9, 10]);
});

test('normalizeMarket collapses all plants into current with empty future in Step 3', () => {
  const plants = [30, 12, 25, 18, 22, 15].map((number) => ({ number }));
  const step3 = normalizeMarket(plants, 3);
  assert.deepEqual(step3.current.map((p) => p.number), [12, 15, 18, 22, 25, 30]);
  assert.deepEqual(step3.future, []);
});

test('minimumBid returns 1 for discounted plant and face value otherwise', () => {
  assert.equal(minimumBid(13, 13), 1);
  assert.equal(minimumBid(13, 10), 13);
  assert.equal(minimumBid(13, null), 13);
});

test('drawAndRefill draws from front of deck and does not mutate inputs', () => {
  const initial = {
    current: [{ number: 3 }, { number: 4 }, { number: 5 }, { number: 6 }],
    future: [{ number: 7 }, { number: 8 }, { number: 9 }],
    deck: [{ number: 12 }, { number: 20 }],
    removed: [],
    discountPlantNumber: null,
    step: 1,
  };
  const snapshot = structuredClone(initial);

  const result = drawAndRefill(initial, 'auction-replacement');
  assert.equal(result.drewStep3Trigger, false);
  assert.deepEqual(result.state.current.map((p) => p.number), [3, 4, 5, 6]);
  assert.deepEqual(result.state.future.map((p) => p.number), [7, 8, 9, 12]);
  assert.deepEqual(result.state.deck.map((p) => p.number), [20]);
  assert.deepEqual(initial, snapshot);
});

test('drawAndRefill discards replacement lower than discounted plant and clears discount', () => {
  const state = {
    current: [{ number: 10 }, { number: 12 }, { number: 15 }, { number: 18 }],
    future: [{ number: 20 }, { number: 22 }, { number: 25 }],
    deck: [{ number: 8 }, { number: 30 }],
    removed: [],
    discountPlantNumber: 10,
    step: 1,
  };

  const result = drawAndRefill(state, 'auction-replacement');
  assert.equal(result.state.discountPlantNumber, null);
  assert.deepEqual(result.state.removed.map((p) => p.number), [8]);
  assert.deepEqual(result.state.deck.map((p) => p.number), [30]);
  assert.deepEqual(result.state.current.map((p) => p.number), [10, 12, 15, 18]);
  assert.deepEqual(result.state.future.map((p) => p.number), [20, 22, 25]);
});

test('drawAndRefill in step2-transition removes lowest plant once before refilling', () => {
  const state = {
    current: [{ number: 5 }, { number: 7 }, { number: 9 }, { number: 11 }],
    future: [{ number: 13 }, { number: 15 }, { number: 17 }, { number: 19 }],
    deck: [{ number: 21 }],
    removed: [],
    discountPlantNumber: null,
    step: 1,
  };

  const result = drawAndRefill(state, 'step2-transition');
  assert.equal(result.state.step, 2);
  assert.deepEqual(result.state.removed.map((p) => p.number), [5]);
  assert.deepEqual(result.state.current.map((p) => p.number), [7, 9, 11, 13]);
  assert.deepEqual(result.state.future.map((p) => p.number), [15, 17, 19, 21]);
  assert.deepEqual(result.state.deck, []);
});

test('drawAndRefill in step3-transition collapses market into current with empty future', () => {
  const state = {
    current: [{ number: 12 }, { number: 15 }, { number: 18 }, { number: 21 }],
    future: [{ number: 24 }, { number: 27 }],
    deck: [{ number: 30 }],
    removed: [],
    discountPlantNumber: null,
    step: 2,
  };

  const result = drawAndRefill(state, 'step3-transition');
  assert.equal(result.state.step, 3);
  assert.deepEqual(result.state.current.map((p) => p.number), [12, 15, 18, 21, 24, 27]);
  assert.deepEqual(result.state.future, []);
  assert.deepEqual(result.state.deck.map((p) => p.number), [30]);
});

test('drawAndRefill handles empty deck gracefully', () => {
  const state = {
    current: [{ number: 10 }, { number: 12 }, { number: 15 }],
    future: [],
    deck: [],
    removed: [],
    discountPlantNumber: null,
    step: 3,
  };

  const result = drawAndRefill(state, 'bureaucracy');
  assert.equal(result.drewStep3Trigger, false);
  assert.deepEqual(result.state.current.map((p) => p.number), [10, 12, 15]);
  assert.deepEqual(result.state.future, []);
  assert.deepEqual(result.state.deck, []);
});
