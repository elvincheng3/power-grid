import assert from 'node:assert/strict';
import test from 'node:test';
import { projectSnapshot } from '../../../dist/engine/projection.js';

function createSampleSnapshot() {
  return {
    gameId: 'game-001',
    revision: 7,
    round: 3,
    phase: 'auction',
    step: 1,
    marketCurrent: [3, 4, 5, 6],
    marketFuture: [7, 8, 9, 10],
    discountPlantNumber: 3,
    deck: [11, 12, 13, 14, 15],
    hiddenRemoved: [16, 17, 18],
    seed: 'secret-seed-xyz',
    players: [
      {
        id: 'p1',
        cash: 50,
        cities: ['berlin', 'hamburg'],
        plants: [3],
      },
      {
        id: 'p2',
        cash: 42,
        cities: ['munich'],
        plants: [4, 5],
      },
    ],
  };
}

test('PROJECTION-001: omits deck, hiddenRemoved, and seed for player viewer', () => {
  const snapshot = createSampleSnapshot();
  const view = projectSnapshot(snapshot, { role: 'player', playerId: 'p1' });

  assert.equal('deck' in view, false);
  assert.equal('hiddenRemoved' in view, false);
  assert.equal('seed' in view, false);
  assert.equal(view.deckCount, snapshot.deck.length);

  assert.equal(view.gameId, snapshot.gameId);
  assert.equal(view.revision, snapshot.revision);
  assert.equal(view.round, snapshot.round);
  assert.equal(view.phase, snapshot.phase);
  assert.equal(view.step, snapshot.step);
  assert.deepEqual(view.marketCurrent, snapshot.marketCurrent);
  assert.deepEqual(view.marketFuture, snapshot.marketFuture);
  assert.equal(view.discountPlantNumber, snapshot.discountPlantNumber);
  assert.deepEqual(view.players, snapshot.players);
});

test('PROJECTION-001: omits deck, hiddenRemoved, and seed for spectator viewer', () => {
  const snapshot = createSampleSnapshot();
  const view = projectSnapshot(snapshot, { role: 'spectator' });

  assert.equal('deck' in view, false);
  assert.equal('hiddenRemoved' in view, false);
  assert.equal('seed' in view, false);
  assert.equal(view.deckCount, snapshot.deck.length);

  assert.deepEqual(view.marketCurrent, snapshot.marketCurrent);
  assert.deepEqual(view.marketFuture, snapshot.marketFuture);
  assert.deepEqual(view.players, snapshot.players);
});

test('PROJECTION-001: deep-copies arrays so mutating view does not mutate snapshot', () => {
  const snapshot = createSampleSnapshot();
  const view = projectSnapshot(snapshot, { role: 'player', playerId: 'p1' });

  view.marketCurrent.push(99);
  view.marketFuture.push(100);
  view.players[0].cities.push('frankfurt');
  view.players[0].plants.push(99);

  assert.deepEqual(snapshot.marketCurrent, [3, 4, 5, 6]);
  assert.deepEqual(snapshot.marketFuture, [7, 8, 9, 10]);
  assert.deepEqual(snapshot.players[0].cities, ['berlin', 'hamburg']);
  assert.deepEqual(snapshot.players[0].plants, [3]);
});
