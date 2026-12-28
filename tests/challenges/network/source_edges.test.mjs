import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteConnection } from '../../../dist/engine/network.js';

const city = (id, region = 'play') => ({ id, region });
const edge = (from, to, cost) => ({ from, to, cost });

test('NET reviewer challenge: selected-zone shortest route includes transit and is requoted for each destination', () => {
  // Recharged manual p. 6 example: a build from the network through a bypassed
  // city is priced again when the bypassed city itself is later added.
  const board = {
    cities: [city('A'), city('B'), city('C'), city('outside', 'off-map')],
    edges: [edge('A', 'B', 2), edge('B', 'C', 4), edge('A', 'C', 10), edge('A', 'outside', 0), edge('outside', 'C', 0)],
  };
  const quoteC = quoteConnection(board, ['play'], ['A'], 'C');
  assert.equal(quoteC?.cost, 6);
  assert.deepEqual(quoteC?.path, ['A', 'B', 'C']);
  const quoteB = quoteConnection(board, ['play'], ['A'], 'B');
  assert.equal(quoteB?.cost, 2);
  assert.deepEqual(quoteB?.path, ['A', 'B']);
});

test('NET reviewer challenge: a newly added origin can lower the next ordered build quote', () => {
  const board = {
    cities: ['A', 'B', 'C', 'D'].map((id) => city(id)),
    edges: [edge('A', 'B', 10), edge('A', 'C', 20), edge('C', 'D', 20), edge('B', 'D', 1)],
  };
  const first = quoteConnection(board, ['play'], ['A'], 'B');
  assert.equal(first?.cost, 10);
  // Transit through B costs 10 + 1 = 11, beating A-C-D (40).
  assert.equal(quoteConnection(board, ['play'], ['A'], 'D')?.cost, 11);
  const second = quoteConnection(board, ['play'], ['A', 'B'], 'D');
  assert.equal(second?.cost, 1);
  assert.deepEqual(second?.path, ['B', 'D']);
});

test('NET reviewer challenge: parallel links use their cheapest edge', () => {
  const board = {
    cities: [city('A'), city('B')],
    edges: [edge('A', 'B', 9), edge('B', 'A', 2)],
  };
  assert.deepEqual(quoteConnection(board, ['play'], ['A'], 'B'), { cost: 2, path: ['A', 'B'] });
});

test('NET reviewer challenge: an overflowing detour does not invalidate a safe shortest quote', () => {
  const board = {
    cities: [city('A'), city('B'), city('C'), city('D')],
    edges: [
      edge('A', 'D', 7),
      edge('A', 'B', Number.MAX_SAFE_INTEGER),
      edge('B', 'C', 1),
      edge('C', 'D', 1),
    ],
  };
  assert.deepEqual(quoteConnection(board, ['play'], ['A'], 'D'), { cost: 7, path: ['A', 'D'] });
});
