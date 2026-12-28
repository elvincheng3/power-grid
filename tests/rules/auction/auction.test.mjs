import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuctionState, applyAuctionCommand } from '../../../dist/engine/auction.js';

test('AUCTION-001-C1: nomination respects minimumBid with and without discount', () => {
  const s0 = createAuctionState(['p1', 'p2'], 5);
  const reject = applyAuctionCommand(s0, { type: 'nominate', actorId: 'p1', plantNumber: 6, bid: 5 });
  assert.equal(reject.ok, false);

  const okDiscount = applyAuctionCommand(s0, { type: 'nominate', actorId: 'p1', plantNumber: 5, bid: 1 });
  assert.equal(okDiscount.ok, true);
  assert.equal(okDiscount.state.phase, 'await-bid');
  assert.equal(okDiscount.state.highestBid, 1);
  assert.equal(okDiscount.state.highestBidder, 'p1');
  assert.equal(okDiscount.state.nextActor, 'p2');
});

test('AUCTION-001-C2: wrong actor is rejected', () => {
  const s0 = createAuctionState(['p1', 'p2'], null);
  const res = applyAuctionCommand(s0, { type: 'nominate', actorId: 'p2', plantNumber: 4, bid: 4 });
  assert.equal(res.ok, false);
});

test('AUCTION-001-C3: multi-player bidding and passBid settlement', () => {
  let res = applyAuctionCommand(createAuctionState(['p1', 'p2', 'p3'], null), {
    type: 'nominate', actorId: 'p1', plantNumber: 4, bid: 4,
  });
  assert.equal(res.ok, true);
  assert.equal(res.state.nextActor, 'p2');

  res = applyAuctionCommand(res.state, { type: 'bid', actorId: 'p2', amount: 5 });
  assert.equal(res.ok, true);
  assert.equal(res.state.nextActor, 'p3');

  res = applyAuctionCommand(res.state, { type: 'passBid', actorId: 'p3' });
  assert.equal(res.ok, true);
  assert.equal(res.state.nextActor, 'p1');
  assert.deepEqual(res.state.optedOut, []);

  res = applyAuctionCommand(res.state, { type: 'passBid', actorId: 'p1' });
  assert.equal(res.ok, true);
  assert.deepEqual(res.settled, { winnerId: 'p2', plantNumber: 4, price: 5 });
  assert.equal(res.state.phase, 'await-nomination');
  assert.deepEqual(res.state.boughtThisRound, ['p2']);
  assert.deepEqual(res.state.optedOut, []);
});

test('AUCTION-001-C4: solo bidder settles immediately and completes when last eligible', () => {
  const s0 = createAuctionState(['p1'], null);
  const res = applyAuctionCommand(s0, { type: 'nominate', actorId: 'p1', plantNumber: 3, bid: 3 });
  assert.equal(res.ok, true);
  assert.deepEqual(res.settled, { winnerId: 'p1', plantNumber: 3, price: 3 });
  assert.equal(res.state.phase, 'complete');
  assert.equal(res.state.nextActor, null);
});

test('AUCTION-001-C5: optOutOfAuctions removes from round and completes when all opt out', () => {
  const s0 = createAuctionState(['p1', 'p2'], null);
  const r1 = applyAuctionCommand(s0, { type: 'optOutOfAuctions', actorId: 'p1' });
  assert.equal(r1.ok, true);
  assert.deepEqual(r1.state.optedOut, ['p1']);
  assert.equal(r1.state.nextActor, 'p2');

  const r2 = applyAuctionCommand(r1.state, { type: 'optOutOfAuctions', actorId: 'p2' });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.phase, 'complete');
  assert.equal(r2.state.nextActor, null);
});
