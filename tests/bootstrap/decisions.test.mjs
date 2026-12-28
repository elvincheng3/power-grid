import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('decision controls unmistakably separate PassBid and OptOutOfAuctions', () => {
  const source = readFileSync('src/web/views/decisions.ts', 'utf8');
  assert.ok(source.includes('Leaves bidding for the current plant only.'));
  assert.ok(source.includes('Opts you out of the entire auction phase for this round.'));
  assert.ok(source.includes('Confirm pass on this auction'));
  assert.ok(source.includes('Confirm opt-out of auctions'));
  assert.ok(source.includes('role\', \'alert\''));
});
