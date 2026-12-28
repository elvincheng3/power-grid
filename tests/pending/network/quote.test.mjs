import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteConnection } from '../../../dist/engine/network.js';

// Source: Power Grid: Recharged manual, printed pp. 5–6, “Phase 4: Build
// Houses” and “Important rules to follow.” Players use the cheapest route
// from their existing network, may pass through cities without houses, may
// only use the selected playing zone, and pay routes again for each new city.
// The destination's 10/15/20 house charge is deliberately outside this API.

function board(cities, edges) {
  return { cities: cities.map(([id, region]) => ({ id, region })), edges };
}

function assertValidWitness(input, regions, expectedCost, quote) {
  assert.ok(quote && Array.isArray(quote.path));
  assert.equal(quote.cost, expectedCost);
  assert.equal(quote.path.at(-1), input.destination);
  assert.equal(new Set(quote.path).size, quote.path.length, 'path is simple');
  const cityById = new Map(input.map.cities.map(city => [city.id, city]));
  for (const id of quote.path) {
    assert.ok(cityById.has(id), `path city ${id} exists`);
    assert.ok(regions.includes(cityById.get(id).region), `path city ${id} is enabled`);
  }
  if (input.ownedCities.length > 0) {
    assert.ok(input.ownedCities.includes(quote.path[0]), 'path starts in owned network');
  } else {
    assert.deepEqual(quote.path, [input.destination], 'first city has no connection charge');
  }
  let pathCost = 0;
  for (let i = 1; i < quote.path.length; i += 1) {
    const edge = input.map.edges.find(candidate =>
      (candidate.from === quote.path[i - 1] && candidate.to === quote.path[i])
      || (candidate.to === quote.path[i - 1] && candidate.from === quote.path[i]));
    assert.ok(edge, `edge ${quote.path[i - 1]}-${quote.path[i]} exists`);
    pathCost += edge.cost;
  }
  assert.equal(pathCost, expectedCost, 'witness edge sum matches quote');
}

test('manual style graph: cheapest connection can pass through an unowned city', () => {
  const map = board([['A', 'north'], ['B', 'central'], ['C', 'south']], [
    { from: 'A', to: 'B', cost: 4 },
    { from: 'B', to: 'C', cost: 3 },
    { from: 'A', to: 'C', cost: 10 },
  ]);
  const input = { map, selectedRegions: ['north', 'central', 'south'], ownedCities: ['A'], destination: 'C' };
  assertValidWitness(input, input.selectedRegions, 7,
    quoteConnection(map, input.selectedRegions, input.ownedCities, input.destination));
});

test('cheapest origin wins and the same route can be quoted again for another city', () => {
  const map = board([['A', 'north'], ['B', 'central'], ['C', 'south']], [
    { from: 'A', to: 'B', cost: 1 },
    { from: 'B', to: 'C', cost: 2 },
    { from: 'A', to: 'C', cost: 8 },
  ]);
  const selected = ['north', 'central', 'south'];
  const quote = quoteConnection(map, selected, ['A', 'B'], 'C');
  assertValidWitness({ map, selectedRegions: selected, ownedCities: ['A', 'B'], destination: 'C' }, selected, 2, quote);
  assertValidWitness({ map, selectedRegions: selected, ownedCities: ['A'], destination: 'C' }, selected, 3,
    quoteConnection(map, selected, ['A'], 'C'));
});

test('first city has zero connection cost and must be in a selected region', () => {
  const map = board([['A', 'north'], ['B', 'central']], [{ from: 'A', to: 'B', cost: 0 }]);
  assert.deepEqual(quoteConnection(map, ['north'], [], 'A'), { cost: 0, path: ['A'] });
  assert.equal(quoteConnection(map, ['north'], [], 'B'), null);
});

test('occupied or unowned transit city does not block a path', () => {
  // The API has no city occupancy input. B represents an unowned transit city;
  // occupancy by another player does not remove its city or route from the graph.
  const map = board([['A', 'north'], ['B', 'central'], ['C', 'south']], [
    { from: 'A', to: 'B', cost: 0 },
    { from: 'B', to: 'C', cost: 2 },
  ]);
  const quote = quoteConnection(map, ['north', 'central', 'south'], ['A'], 'C');
  assertValidWitness({ map, selectedRegions: ['north', 'central', 'south'], ownedCities: ['A'], destination: 'C' },
    ['north', 'central', 'south'], 2, quote);
});

test('routes outside selected regions are unavailable even when cheaper', () => {
  const map = board([['A', 'north'], ['X', 'outside'], ['C', 'south']], [
    { from: 'A', to: 'X', cost: 0 },
    { from: 'X', to: 'C', cost: 0 },
  ]);
  assert.equal(quoteConnection(map, ['north', 'south'], ['A'], 'C'), null);
});

test('zero-weight links and equal-cost shortest paths return a valid witness', () => {
  const map = board([['A', 'north'], ['B', 'central'], ['C', 'south']], [
    { from: 'A', to: 'B', cost: 0 },
    { from: 'B', to: 'C', cost: 1 },
    { from: 'A', to: 'C', cost: 1 },
  ]);
  const selected = ['north', 'central', 'south'];
  const quote = quoteConnection(map, selected, ['A'], 'C');
  assertValidWitness({ map, selectedRegions: selected, ownedCities: ['A'], destination: 'C' }, selected, 1, quote);
});

test('parallel edges use the cheapest connection between their cities', () => {
  const map = board([['A', 'north'], ['B', 'central']], [
    { from: 'A', to: 'B', cost: 4 },
    { from: 'B', to: 'A', cost: 2 },
  ]);
  const selected = ['north', 'central'];
  const quote = quoteConnection(map, selected, ['A'], 'B');
  assertValidWitness({ map, selectedRegions: selected, ownedCities: ['A'], destination: 'B' }, selected, 2, quote);
});

test('overflowing detour does not invalidate a safe cheapest route', () => {
  const map = board([['A', 'north'], ['B', 'central'], ['C', 'south']], [
    { from: 'A', to: 'B', cost: Number.MAX_SAFE_INTEGER },
    { from: 'B', to: 'C', cost: 1 },
    { from: 'A', to: 'C', cost: 7 },
  ]);
  const selected = ['north', 'central', 'south'];
  const quote = quoteConnection(map, selected, ['A'], 'C');
  assertValidWitness({ map, selectedRegions: selected, ownedCities: ['A'], destination: 'C' }, selected, 7, quote);
});

test('already-owned destination is rejected', () => {
  const map = board([['A', 'north']], []);
  assert.throws(() => quoteConnection(map, ['north'], ['A'], 'A'), RangeError);
});

test('invalid IDs, duplicate IDs, and invalid edge weights are rejected', () => {
  const valid = board([['A', 'north'], ['B', 'central']], [{ from: 'A', to: 'B', cost: 1 }]);
  const cases = [
    [valid, ['north'], ['missing'], 'B'],
    [valid, ['north'], ['A'], 'missing'],
    [valid, ['unknown'], [], 'A'],
    [valid, ['central'], ['A'], 'B'],
    [valid, ['north', 'north'], [], 'A'],
    [board([['A', 'north'], ['A', 'central']], []), ['north'], [], 'A'],
    [board([['A', 'north'], ['B', 'central']], [{ from: 'A', to: 'missing', cost: 1 }]), ['north'], [], 'A'],
    [board([['A', 'north'], ['B', 'central']], [{ from: 'A', to: 'B', cost: -1 }]), ['north', 'central'], ['A'], 'B'],
    [board([['A', 'north'], ['B', 'central']], [{ from: 'A', to: 'B', cost: 1.5 }]), ['north', 'central'], ['A'], 'B'],
    [board([['A', 'north'], ['B', 'central']], [{ from: 'A', to: 'B', cost: Number.MAX_SAFE_INTEGER + 1 }]), ['north', 'central'], ['A'], 'B'],
    [valid, ['north', 'central'], ['A', 'A'], 'B'],
    [board([['A', 'north'], ['B', 'central'], ['C', 'south']], [
      { from: 'A', to: 'B', cost: Number.MAX_SAFE_INTEGER },
      { from: 'B', to: 'C', cost: Number.MAX_SAFE_INTEGER },
    ]), ['north', 'central', 'south'], ['A'], 'C'],
    [board([['A', 'north'], ['B', 'central']], [
      { from: 'A', to: 'B', cost: Number.MAX_SAFE_INTEGER },
      { from: 'B', to: 'A', cost: 1 },
    ]), ['north', 'central'], ['A'], 'B'],
  ];
  for (const [map, regions, owned, destination] of cases) {
    assert.throws(() => quoteConnection(map, regions, owned, destination), RangeError,
      JSON.stringify({ map, regions, owned, destination }));
  }
});

test('quote calculation does not mutate board or arguments', () => {
  const map = board([['A', 'north'], ['B', 'central']], [{ from: 'A', to: 'B', cost: 2 }]);
  const regions = ['north', 'central'];
  const owned = ['A'];
  const before = structuredClone({ map, regions, owned });
  quoteConnection(map, regions, owned, 'B');
  assert.deepEqual({ map, regions, owned }, before);
});

const cityIds = ['A', 'B', 'C'];
const regionsByCity = ['north', 'central', 'south'];
const pairs = [[0, 1], [0, 2], [1, 2]];

function decodeGraph(graphIndex) {
  let value = graphIndex;
  const edges = [];
  for (const [left, right] of pairs) {
    const edgeState = value % 4;
    value = Math.floor(value / 4);
    if (edgeState !== 0) edges.push({ from: cityIds[left], to: cityIds[right], cost: edgeState - 1 });
  }
  return board(cityIds.map((id, index) => [id, regionsByCity[index]]), edges);
}

function independentDistances(map, enabledIds) {
  const infinity = Number.POSITIVE_INFINITY;
  const distance = new Map(enabledIds.map(from => [from,
    new Map(enabledIds.map(to => [to, from === to ? 0 : infinity]))]));
  for (const edge of map.edges) {
    if (enabledIds.includes(edge.from) && enabledIds.includes(edge.to)) {
      distance.get(edge.from).set(edge.to, edge.cost);
      distance.get(edge.to).set(edge.from, edge.cost);
    }
  }
  for (const via of enabledIds) {
    for (const from of enabledIds) {
      for (const to of enabledIds) {
        distance.get(from).set(to, Math.min(distance.get(from).get(to),
          distance.get(from).get(via) + distance.get(via).get(to)));
      }
    }
  }
  return distance;
}

for (const [shardName, firstGraph, lastGraph] of [
  ['NET-QUOTE-3NODE-00-1F', 0, 31],
  ['NET-QUOTE-3NODE-20-3F', 32, 63],
]) {
  test(`exhaustive ${shardName} independent all-pairs oracle (864 cases)`, () => {
    let checked = 0;
    for (let graphIndex = firstGraph; graphIndex <= lastGraph; graphIndex += 1) {
      const map = decodeGraph(graphIndex);
      for (let regionMask = 1; regionMask < 8; regionMask += 1) {
        const selected = regionsByCity.filter((_, index) => regionMask & (1 << index));
        const enabledIds = cityIds.filter((_, index) => regionMask & (1 << index));
        const distances = independentDistances(map, enabledIds);
        for (const destination of enabledIds) {
          const candidates = enabledIds.filter(id => id !== destination);
          for (let ownedMask = 0; ownedMask < (1 << candidates.length); ownedMask += 1) {
            const owned = candidates.filter((_, index) => ownedMask & (1 << index));
            const finite = owned.map(origin => distances.get(origin).get(destination))
              .filter(Number.isFinite);
            const expected = owned.length === 0 ? 0 : (finite.length ? Math.min(...finite) : null);
            const quote = quoteConnection(map, selected, owned, destination);
            if (expected === null) {
              assert.equal(quote, null, `graph=${graphIndex}, regions=${regionMask}, owned=${ownedMask}, dest=${destination}`);
            } else {
              assertValidWitness({ map, selectedRegions: selected, ownedCities: owned, destination }, selected, expected, quote);
            }
            checked += 1;
          }
        }
      }
    }
    assert.equal(checked, 864);
  });
}
