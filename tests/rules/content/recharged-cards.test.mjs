import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECHARGED_PLANT_CARDS,
  RECHARGED_PAYMENT_TABLE,
  RECHARGED_THRESHOLDS,
  RECHARGED_REPLENISHMENT,
} from '../../../dist/content/recharged-cards.js';

test('RECHARGED_PLANT_CARDS contains all 42 unique sorted cards with valid plug/socket backs', () => {
  assert.equal(RECHARGED_PLANT_CARDS.length, 42);
  const seen = new Set();
  for (let i = 0; i < RECHARGED_PLANT_CARDS.length; i += 1) {
    const card = RECHARGED_PLANT_CARDS[i];
    assert.ok(!seen.has(card.number), `duplicate card ${card.number}`);
    seen.add(card.number);
    if (i > 0) assert.ok(card.number > RECHARGED_PLANT_CARDS[i - 1].number);
    assert.equal(card.back, card.number <= 15 ? 'plug' : 'socket');
    if (card.resourceTypes.length === 0) {
      assert.equal(card.consumption, 0);
    } else {
      assert.ok(card.consumption > 0);
    }
    assert.ok(card.output > 0);
  }
  assert.equal(RECHARGED_PLANT_CARDS[0].number, 3);
  assert.equal(RECHARGED_PLANT_CARDS.at(-1).number, 50);
});

test('RECHARGED_PAYMENT_TABLE matches 0..20 city payouts', () => {
  assert.equal(RECHARGED_PAYMENT_TABLE.length, 21);
  assert.equal(RECHARGED_PAYMENT_TABLE[0], 10);
  assert.equal(RECHARGED_PAYMENT_TABLE[20], 150);
});

test('RECHARGED_THRESHOLDS and RECHARGED_REPLENISHMENT cover both maps and player counts 2..6', () => {
  for (const players of [2, 3, 4, 5, 6]) {
    const t = RECHARGED_THRESHOLDS[players];
    assert.ok(t.step2Cities < t.gameEndCities);
    for (const mapId of ['germany', 'usa']) {
      for (const step of [1, 2, 3]) {
        const row = RECHARGED_REPLENISHMENT[mapId][players][step];
        for (const fuel of ['coal', 'oil', 'garbage', 'uranium']) {
          assert.ok(Number.isSafeInteger(row[fuel]) && row[fuel] > 0);
        }
      }
    }
  }
});
