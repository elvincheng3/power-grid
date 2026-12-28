import test from 'node:test';
import assert from 'node:assert/strict';
import { RECHARGED_DRAFT_CONTENT, lookupPayment } from '../../../dist/content/recharged-draft.js';

test('draft content pack is explicitly marked unverified', () => {
  assert.equal(RECHARGED_DRAFT_CONTENT.verificationStatus, 'draft-web-search-unverified');
});

test('payment table starts at 10 for 0 cities and is strictly increasing up to 20', () => {
  assert.equal(lookupPayment(0), 10);
  assert.equal(lookupPayment(20), 150);
  assert.equal(lookupPayment(25), 150);
  for (let i = 1; i < RECHARGED_DRAFT_CONTENT.paymentTable.length; i += 1) {
    assert.ok(RECHARGED_DRAFT_CONTENT.paymentTable[i] > RECHARGED_DRAFT_CONTENT.paymentTable[i - 1]);
  }
  assert.throws(() => lookupPayment(-1), RangeError);
  assert.throws(() => lookupPayment(1.5), RangeError);
});

test('replenishment table covers player counts 2..6 and steps 1..3 with nonnegative integers', () => {
  for (const players of [2, 3, 4, 5, 6]) {
    for (const step of [1, 2, 3]) {
      const row = RECHARGED_DRAFT_CONTENT.replenishment[players][step];
      for (const fuel of ['coal', 'oil', 'garbage', 'uranium']) {
        assert.ok(Number.isSafeInteger(row[fuel]) && row[fuel] >= 0);
      }
    }
  }
});
