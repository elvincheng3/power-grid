import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateProduction } from '../../../dist/engine/production.js';

const stock = (coal = 0, oil = 0, garbage = 0, uranium = 0) => ({ coal, oil, garbage, uranium });

test('PROD reviewer challenge: explicit zero output with an empty plan consumes no plant fuel', () => {
  const plants = [{ id: 'coal-2', resourceTypes: ['coal'], consumption: 2, output: 3, stock: stock(4) }];
  const result = evaluateProduction(plants, 3, [], 0);
  assert.deepEqual(result, { poweredCities: 0, remaining: [{ plantId: 'coal-2', stock: stock(4) }] });
});

test('PROD reviewer challenge: a selected plant burns its complete batch when requested output is lower', () => {
  const plants = [{ id: 'coal-2', resourceTypes: ['coal'], consumption: 2, output: 3, stock: stock(4) }];
  const result = evaluateProduction(plants, 3, [{ plantId: 'coal-2', fuel: stock(2) }], 1);
  assert.deepEqual(result, { poweredCities: 1, remaining: [{ plantId: 'coal-2', stock: stock(2) }] });
});

test('PROD reviewer challenge: requested output cannot exceed selected generation or network size', () => {
  const plants = [{ id: 'eco', resourceTypes: [], consumption: 0, output: 2, stock: stock() }];
  assert.equal(evaluateProduction(plants, 3, [{ plantId: 'eco', fuel: stock() }], 3), null);
  assert.equal(evaluateProduction(plants, 1, [{ plantId: 'eco', fuel: stock() }], 2), null);
});

test('PROD reviewer challenge: a hybrid consumes one exact mixed batch and leaves other stock intact', () => {
  const plants = [
    { id: 'hybrid', resourceTypes: ['coal', 'oil'], consumption: 3, output: 2, stock: stock(3, 3) },
    { id: 'unused', resourceTypes: ['garbage'], consumption: 1, output: 1, stock: stock(0, 0, 1) },
  ];
  const result = evaluateProduction(plants, 4, [{ plantId: 'hybrid', fuel: stock(1, 2) }]);
  assert.deepEqual(result, {
    poweredCities: 2,
    remaining: [
      { plantId: 'hybrid', stock: stock(2, 1) },
      { plantId: 'unused', stock: stock(0, 0, 1) },
    ],
  });
});
