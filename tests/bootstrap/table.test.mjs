import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('table views explicitly label order modes, markets, discounts, and USA coal reserve', () => {
  const source = readFileSync('src/web/views/table.ts', 'utf8');
  for (const snippet of [
    'Seating Order (clockwise)',
    'Round Order',
    'Reverse Round Order',
    'Step 3 single-row market',
    '[Discounted]',
    'USA Coal Reserve:',
    'ecological',
  ]) {
    assert.ok(source.includes(snippet), `missing expected table label: ${snippet}`);
  }
});
