import test from 'node:test';
import assert from 'node:assert/strict';
import { rankFinalists, resolveWinner } from '../../../dist/engine/final.js';

// Source: Power Grid: Recharged manual, printed p. 8, "End of the Game and
// Winning the Game." Rank by most powered cities, then by most remaining cash.
// No third tie-breaker is specified when both values are equal (FINAL-A1).

test('empty input returns an empty array', () => {
  assert.deepEqual(rankFinalists([]), []);
});

test('single player returns a single rank-1 tier', () => {
  assert.deepEqual(
    rankFinalists([{ id: 'alice', poweredCities: 17, cash: 42 }]),
    [{ rank: 1, poweredCities: 17, cash: 42, playerIds: ['alice'] }],
  );
});

test('powered cities rank ahead of cash', () => {
  const input = [
    { id: 'b', poweredCities: 16, cash: 100 },
    { id: 'a', poweredCities: 17, cash: 5 },
  ];
  assert.deepEqual(rankFinalists(input), [
    { rank: 1, poweredCities: 17, cash: 5, playerIds: ['a'] },
    { rank: 2, poweredCities: 16, cash: 100, playerIds: ['b'] },
  ]);
});

test('remaining cash breaks ties on powered cities', () => {
  const input = [
    { id: 'a', poweredCities: 16, cash: 20 },
    { id: 'c', poweredCities: 15, cash: 99 },
    { id: 'b', poweredCities: 16, cash: 50 },
  ];
  assert.deepEqual(rankFinalists(input), [
    { rank: 1, poweredCities: 16, cash: 50, playerIds: ['b'] },
    { rank: 2, poweredCities: 16, cash: 20, playerIds: ['a'] },
    { rank: 3, poweredCities: 15, cash: 99, playerIds: ['c'] },
  ]);
});

test('exact (poweredCities, cash) tie groups into same tier with competition rank (1, 1, 3)', () => {
  const input = [
    { id: 'c', poweredCities: 14, cash: 80 },
    { id: 'b', poweredCities: 17, cash: 30 },
    { id: 'a', poweredCities: 17, cash: 30 },
  ];
  assert.deepEqual(rankFinalists(input), [
    { rank: 1, poweredCities: 17, cash: 30, playerIds: ['a', 'b'] },
    { rank: 3, poweredCities: 14, cash: 80, playerIds: ['c'] },
  ]);
});

test('zero powered cities and zero cash are valid', () => {
  assert.deepEqual(
    rankFinalists([
      { id: 'z0', poweredCities: 0, cash: 0 },
      { id: 'z1', poweredCities: 0, cash: 10 },
    ]),
    [
      { rank: 1, poweredCities: 0, cash: 10, playerIds: ['z1'] },
      { rank: 2, poweredCities: 0, cash: 0, playerIds: ['z0'] },
    ],
  );
});

test('output is invariant to input ordering and does not mutate input', () => {
  const a = { id: 'a', poweredCities: 15, cash: 10 };
  const b = { id: 'b', poweredCities: 15, cash: 10 };
  const c = { id: 'c', poweredCities: 16, cash: 5 };
  const d = { id: 'd', poweredCities: 14, cash: 90 };
  const input1 = [d, b, c, a];
  const input2 = [a, c, d, b];
  const snapshot = [...input1];

  const expected = [
    { rank: 1, poweredCities: 16, cash: 5, playerIds: ['c'] },
    { rank: 2, poweredCities: 15, cash: 10, playerIds: ['a', 'b'] },
    { rank: 4, poweredCities: 14, cash: 90, playerIds: ['d'] },
  ];

  assert.deepEqual(rankFinalists(input1), expected);
  assert.deepEqual(rankFinalists(input2), expected);
  assert.deepEqual(input1, snapshot);
});

test('rejects non-array input with RangeError', () => {
  assert.throws(() => rankFinalists(null), RangeError);
  assert.throws(() => rankFinalists('bad'), RangeError);
});

test('rejects empty, non-string, and duplicate player IDs with RangeError', () => {
  assert.throws(() => rankFinalists([{ id: '', poweredCities: 1, cash: 1 }]), RangeError);
  assert.throws(() => rankFinalists([{ id: 123, poweredCities: 1, cash: 1 }]), RangeError);
  assert.throws(
    () =>
      rankFinalists([
        { id: 'dup', poweredCities: 1, cash: 1 },
        { id: 'dup', poweredCities: 2, cash: 2 },
      ]),
    RangeError,
  );
});

for (const field of ['poweredCities', 'cash']) {
  for (const [label, value] of [
    ['negative', -1],
    ['fractional', 1.5],
    ['unsafe integer', Number.MAX_SAFE_INTEGER + 1],
    ['NaN', Number.NaN],
  ]) {
    test(`rejects ${label} ${field} with RangeError`, () => {
      const finalist = { id: 'p', poweredCities: 1, cash: 1, [field]: value };
      assert.throws(() => rankFinalists([finalist]), RangeError);
    });
  }
}

test('FINAL-002: resolveWinner breaks full tie by finishedOrder (first to finish)', () => {
  assert.equal(resolveWinner([]), null);
  assert.equal(
    resolveWinner([
      { id: 'p1', poweredCities: 17, cash: 20, finishedOrder: 2 },
      { id: 'p2', poweredCities: 17, cash: 20, finishedOrder: 1 },
    ]),
    'p2',
  );
  assert.equal(
    resolveWinner([
      { id: 'first', poweredCities: 15, cash: 10 },
      { id: 'second', poweredCities: 15, cash: 10 },
    ]),
    'first',
  );
});
