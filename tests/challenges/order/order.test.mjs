import test from 'node:test';
import assert from 'node:assert/strict';
import { orderPlayers } from '../../../dist/engine/order.js';

// Independent source-linked challenge: the p. 4 example gives Anna 6 cities,
// Greg and Al 5 each with largest plants 17 and 15, and Natalie 4 cities.
// Preserve the two-key ranking even when input seating order is reversed.
test('manual ordering example is invariant to input seating order', () => {
  const players = [
    { id: 'natalie', cities: 4, highestPlant: 12 },
    { id: 'al', cities: 5, highestPlant: 15 },
    { id: 'greg', cities: 5, highestPlant: 17 },
    { id: 'anna', cities: 6, highestPlant: 10 },
  ];
  assert.deepEqual(orderPlayers(players), ['anna', 'greg', 'al', 'natalie']);
  assert.deepEqual(orderPlayers([...players].reverse()), ['anna', 'greg', 'al', 'natalie']);
});

// The source provides no tie-breaker when both keys are equal. Check the
// equivalence-class boundary without requiring a stable or invented third key.
test('exactly equal ranking keys remain adjacent as one tied class', () => {
  const players = [
    { id: 'lower-cities', cities: 3, highestPlant: 40 },
    { id: 'tie-a', cities: 4, highestPlant: 15 },
    { id: 'tie-b', cities: 4, highestPlant: 15 },
    { id: 'higher-plant', cities: 4, highestPlant: 17 },
  ];
  const result = orderPlayers(players);
  assert.equal(result[0], 'higher-plant');
  assert.deepEqual(new Set(result.slice(1, 3)), new Set(['tie-a', 'tie-b']));
  assert.equal(result[3], 'lower-cities');
});
