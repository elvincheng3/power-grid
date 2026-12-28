import test from 'node:test';
import assert from 'node:assert/strict';
import { orderPlayers } from '../../../dist/engine/order.js';

// Source: Power Grid: Recharged manual, printed p. 4, “Phase 1: Determine
// Player Order.” Rank by most connected cities, then by biggest power plant.
// The manual does not specify a third key when both values are equal.
test('cities rank before plant size; plant size breaks a city tie', () => {
  const players = [
    { id: 'plant-tie-winner', cities: 4, highestPlant: 21 },
    { id: 'city-winner', cities: 5, highestPlant: 13 },
    { id: 'plant-tie-loser', cities: 4, highestPlant: 18 },
    { id: 'city-loser', cities: 3, highestPlant: 40 },
  ];

  assert.deepEqual(orderPlayers(players), [
    'city-winner', 'plant-tie-winner', 'plant-tie-loser', 'city-loser',
  ]);
});

test('zero cities and zero plant sentinel are accepted API lower bounds', () => {
  assert.deepEqual(orderPlayers([
    { id: 'zero', cities: 0, highestPlant: 0 },
    { id: 'one', cities: 1, highestPlant: 0 },
  ]), ['one', 'zero']);
});

test('a larger plant does not outrank a player with more cities', () => {
  assert.deepEqual(orderPlayers([
    { id: 'many-cities', cities: 2, highestPlant: 3 },
    { id: 'large-plant', cities: 1, highestPlant: 50 },
  ]), ['many-cities', 'large-plant']);
});

test('duplicate player IDs are rejected', () => {
  assert.throws(() => orderPlayers([
    { id: 'same', cities: 1, highestPlant: 3 },
    { id: 'same', cities: 2, highestPlant: 4 },
  ]), RangeError);
});

for (const field of ['cities', 'highestPlant']) {
  test(`negative ${field} is rejected`, () => {
    const player = { id: 'p', cities: 1, highestPlant: 1, [field]: -1 };
    assert.throws(() => orderPlayers([player]), RangeError);
  });

  test(`noninteger ${field} is rejected`, () => {
    const player = { id: 'p', cities: 1, highestPlant: 1, [field]: 1.5 };
    assert.throws(() => orderPlayers([player]), RangeError);
  });
}

// Exhaustive finite local domain: four named players, each assigned one of
// six legal (cities, highestPlant) pairs from {0,1,2} x {1,2}. Input order
// permutations are all checked for each assignment. Exact-key ties are only
// checked as equivalent ranks; their relative order is deliberately not fixed.
// 6^4 key assignments * 4! input permutations = 31,104 cases, split by
// assignment index modulo four into four disjoint, equal shards (7,776 each).
const keys = [];
for (let cities = 0; cities <= 2; cities += 1) {
  for (let highestPlant = 1; highestPlant <= 2; highestPlant += 1) {
    keys.push({ cities, highestPlant });
  }
}
const ids = ['a', 'b', 'c', 'd'];
const permutations = (items) => items.length === 0
  ? [[]]
  : items.flatMap((item, index) => permutations([
      ...items.slice(0, index), ...items.slice(index + 1),
    ]).map((tail) => [item, ...tail]));
const inputOrders = permutations(ids);
const shardIndex = Number(process.env.ORDER_SHARD ?? 0);
const shardCount = 4;
assert.ok(Number.isInteger(shardIndex) && shardIndex >= 0 && shardIndex < shardCount,
  'ORDER_SHARD must be an integer from 0 through 3');

test(`exhaustive shard ${shardIndex}/${shardCount}: rank keys independently`, () => {
  let assignmentIndex = 0;
  let checked = 0;
  for (const a of keys) for (const b of keys) for (const c of keys) for (const d of keys) {
    const assigned = [a, b, c, d];
    if (assignmentIndex % shardCount === shardIndex) {
      const byId = Object.fromEntries(ids.map((id, i) => [id, assigned[i]]));
      for (const inputIds of inputOrders) {
        const result = orderPlayers(inputIds.map((id) => ({ id, ...byId[id] })));
        assert.equal(result.length, ids.length, 'every participant occurs in output');
        assert.deepEqual([...result].sort(), [...ids].sort(), 'output is a permutation');
        for (let i = 1; i < result.length; i += 1) {
          const previous = byId[result[i - 1]];
          const current = byId[result[i]];
          assert.ok(previous.cities > current.cities
            || (previous.cities === current.cities
              && previous.highestPlant >= current.highestPlant),
          `adjacent output keys are descending: ${result[i - 1]} before ${result[i]}`);
        }
        checked += 1;
      }
    }
    assignmentIndex += 1;
  }
  assert.equal(assignmentIndex, 6 ** 4);
  assert.equal(checked, 7_776);
});
