import assert from 'node:assert/strict';
import test from 'node:test';
import {
  orderPlayers,
  canStoreFuel,
  quoteConnection,
  buildCities,
  evaluateProduction,
  normalizeMarket,
  minimumBid,
  drawAndRefill,
  createAuctionState,
  applyAuctionCommand,
  createRoundState,
  scheduleStepTransition,
  markGameEndTriggered,
  advancePhase,
  rankFinalists,
} from '../../dist/engine/dispatch.js';

test('dispatch smoke flow: order -> market -> auction -> construction -> production -> round -> final', () => {
  // 1. Order ranking
  const order = orderPlayers([
    { id: 'p2', cities: 1, highestPlant: 4 },
    { id: 'p1', cities: 2, highestPlant: 3 },
  ]);
  assert.deepEqual(order, ['p1', 'p2']);

  // 2. Market normalization & minimum bid
  const normalized = normalizeMarket(
    [{ number: 7 }, { number: 3 }, { number: 5 }, { number: 4 }, { number: 8 }],
    1,
  );
  assert.deepEqual(normalized.current.map((p) => p.number), [3, 4, 5, 7]);
  assert.deepEqual(normalized.future.map((p) => p.number), [8]);
  assert.equal(minimumBid(3, 3), 1);
  assert.equal(minimumBid(4, 3), 4);
  const refilled = drawAndRefill(
    {
      current: normalized.current,
      future: normalized.future,
      deck: [{ number: 9 }],
      removed: [],
      discountPlantNumber: null,
      step: 1,
    },
    'end-of-auctions',
  );
  assert.equal(refilled.drewStep3Trigger, false);

  // 3. Auction nomination & settlement
  let auction = createAuctionState(order, 3);
  const nominated = applyAuctionCommand(auction, {
    type: 'nominate',
    actorId: 'p1',
    plantNumber: 3,
    bid: 1,
  });
  assert.equal(nominated.ok, true);
  assert.equal(nominated.state.phase, 'await-bid');
  const passed = applyAuctionCommand(nominated.state, {
    type: 'passBid',
    actorId: 'p2',
  });
  assert.equal(passed.ok, true);
  assert.deepEqual(passed.settled, { winnerId: 'p1', plantNumber: 3, price: 1 });

  // 4. Construction
  const board = {
    cities: [
      { id: 'A', region: 'west' },
      { id: 'B', region: 'west' },
    ],
    edges: [{ from: 'A', to: 'B', cost: 5 }],
  };
  const quote = quoteConnection(board, ['west'], ['A'], 'B');
  assert.ok(quote !== null);
  assert.equal(quote.cost, 5);
  const built = buildCities(
    board,
    ['west'],
    'p1',
    { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 50 },
    1,
    ['B'],
  );
  assert.ok(built !== null);
  assert.deepEqual(built.ownedCities, ['A', 'B']);
  assert.equal(built.cash, 35);

  // 5. Inventory & production
  const coalPlant = {
    id: 'plant-3',
    resourceTypes: ['coal'],
    consumption: 1,
    output: 2,
    stock: { coal: 2, oil: 0, garbage: 0, uranium: 0 },
  };
  assert.equal(canStoreFuel(coalPlant, coalPlant.stock), true);
  const produced = evaluateProduction(
    [coalPlant],
    2,
    [{ plantId: 'plant-3', fuel: { coal: 1, oil: 0, garbage: 0, uranium: 0 } }],
  );
  assert.ok(produced !== null);
  assert.equal(produced.poweredCities, 2);

  // 6. Round advancement
  let round = createRoundState();
  round = scheduleStepTransition(round, { targetStep: 2, effectiveBoundary: 'bureaucracy' });
  round = advancePhase(round); // auctions
  round = advancePhase(round); // resources
  round = advancePhase(round); // construction
  round = advancePhase(round); // bureaucracy (step 2 activates)
  assert.equal(round.phase, 'bureaucracy');
  assert.equal(round.activeStep, 2);
  round = markGameEndTriggered(round);
  round = advancePhase(round); // round 2 order
  assert.equal(round.round, 2);
  assert.equal(round.phase, 'order');

  // 7. Final ranking
  const ranking = rankFinalists([
    { id: 'p2', poweredCities: 1, cash: 50 },
    { id: 'p1', poweredCities: 2, cash: 35 },
  ]);
  assert.deepEqual(ranking, [
    { rank: 1, poweredCities: 2, cash: 35, playerIds: ['p1'] },
    { rank: 2, poweredCities: 1, cash: 50, playerIds: ['p2'] },
  ]);
});
