import test from 'node:test';
import assert from 'node:assert/strict';
import { GERMANY_BOARD } from '../../../dist/content/maps/germany.js';

test('GERMANY_BOARD has 42 unique cities (6 regions × 7 cities)', () => {
  assert.equal(GERMANY_BOARD.cities.length, 42);
  const byRegion = new Map();
  const ids = new Set();
  for (const city of GERMANY_BOARD.cities) {
    assert.ok(!ids.has(city.id), `duplicate city ${city.id}`);
    ids.add(city.id);
    byRegion.set(city.region, (byRegion.get(city.region) ?? 0) + 1);
  }
  assert.equal(byRegion.size, 6);
  for (const [region, count] of byRegion.entries()) {
    assert.equal(count, 7, `region ${region} expected 7 cities, got ${count}`);
  }
});

test('GERMANY_BOARD edges reference known cities, have nonnegative costs, and connect all cities', () => {
  const ids = new Set(GERMANY_BOARD.cities.map((c) => c.id));
  const adj = new Map([...ids].map((id) => [id, []]));
  for (const edge of GERMANY_BOARD.edges) {
    assert.ok(ids.has(edge.from), `unknown from: ${edge.from}`);
    assert.ok(ids.has(edge.to), `unknown to: ${edge.to}`);
    assert.ok(Number.isSafeInteger(edge.cost) && edge.cost >= 0, `bad cost on ${edge.from}-${edge.to}`);
    adj.get(edge.from).push(edge.to);
    adj.get(edge.to).push(edge.from);
  }
  const visited = new Set(['flensburg']);
  const queue = ['flensburg'];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const next of adj.get(cur)) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  assert.equal(visited.size, 42);
});
