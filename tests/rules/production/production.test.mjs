import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateProduction } from '../../../dist/engine/production.js';

const zero = () => ({ coal: 0, oil: 0, garbage: 0, uranium: 0 });
const fuel = (values = {}) => ({ ...zero(), ...values });

// Source: Power Grid: Recharged manual, printed p. 6, “Phase 5: Bureaucracy /
// Power Plants.” Operation consumes a complete batch; hybrids may mix coal and
// oil; a player may choose to power fewer cities than their plants can supply.
test('one selected plant consumes the submitted exact batch and caps output at network', () => {
  const plants = [{ id: 'coal-2', resourceTypes: ['coal'], consumption: 2, output: 4,
    stock: fuel({ coal: 3 }) }];
  assert.deepEqual(evaluateProduction(plants, 3, [
    { plantId: 'coal-2', fuel: fuel({ coal: 2 }) },
  ]), { poweredCities: 3, remaining: [{ plantId: 'coal-2', stock: fuel({ coal: 1 }) }] });
});

test('hybrid activation consumes an exact mixed coal and oil batch', () => {
  const plants = [{ id: 'hybrid', resourceTypes: ['coal', 'oil'], consumption: 2, output: 2,
    stock: fuel({ coal: 1, oil: 2 }) }];
  assert.deepEqual(evaluateProduction(plants, 5, [
    { plantId: 'hybrid', fuel: fuel({ coal: 1, oil: 1 }) },
  ]), { poweredCities: 2, remaining: [{ plantId: 'hybrid', stock: fuel({ oil: 1 }) }] });
});

test('eco plant has no batch and can be activated with an empty allocation', () => {
  const plants = [{ id: 'eco', resourceTypes: [], consumption: 0, output: 4, stock: fuel() }];
  assert.deepEqual(evaluateProduction(plants, 2, [
    { plantId: 'eco', fuel: fuel() },
  ]), { poweredCities: 2, remaining: [{ plantId: 'eco', stock: fuel() }] });
});

test('multiple outputs cap at connected cities and unselected stock remains untouched', () => {
  const plants = [
    { id: 'first', resourceTypes: ['coal'], consumption: 1, output: 2, stock: fuel({ coal: 2 }) },
    { id: 'second', resourceTypes: ['oil'], consumption: 1, output: 3, stock: fuel({ oil: 2 }) },
  ];
  assert.deepEqual(evaluateProduction(plants, 4, [
    { plantId: 'first', fuel: fuel({ coal: 1 }) },
  ]), { poweredCities: 2, remaining: [
    { plantId: 'first', stock: fuel({ coal: 1 }) },
    { plantId: 'second', stock: fuel({ oil: 2 }) },
  ] });
});

test('an empty plan is valid and produces zero', () => {
  const plants = [{ id: 'eco', resourceTypes: [], consumption: 0, output: 4, stock: fuel() }];
  assert.deepEqual(evaluateProduction(plants, 4, []), {
    poweredCities: 0, remaining: [{ plantId: 'eco', stock: fuel() }],
  });
});

test('player may intentionally power fewer cities than selected plants could supply', () => {
  const plants = [{ id: 'eco', resourceTypes: [], consumption: 0, output: 4, stock: fuel() }];
  assert.deepEqual(evaluateProduction(plants, 4, [
    { plantId: 'eco', fuel: fuel() },
  ], 1), { poweredCities: 1, remaining: [{ plantId: 'eco', stock: fuel() }] });
});

test('requested city count is bounded by network and activated output', () => {
  const plants = [{ id: 'eco', resourceTypes: [], consumption: 0, output: 2, stock: fuel() }];
  assert.equal(evaluateProduction(plants, 4, [{ plantId: 'eco', fuel: fuel() }], 3), null);
  assert.equal(evaluateProduction(plants, 1, [{ plantId: 'eco', fuel: fuel() }], 2), null);
});

test('activation needs exactly one complete batch; rejection returns null', () => {
  const plants = [{ id: 'coal', resourceTypes: ['coal'], consumption: 2, output: 3,
    stock: fuel({ coal: 4 }) }];
  for (const allocation of [fuel({ coal: 1 }), fuel({ coal: 3 }), fuel({ coal: 2, oil: 1 })]) {
    assert.equal(evaluateProduction(plants, 5, [{ plantId: 'coal', fuel: allocation }]), null);
  }
});

test('selected activation cannot spend fuel absent from stock', () => {
  const plants = [{ id: 'coal', resourceTypes: ['coal'], consumption: 2, output: 3,
    stock: fuel({ coal: 1 }) }];
  assert.equal(evaluateProduction(plants, 5, [
    { plantId: 'coal', fuel: fuel({ coal: 2 }) },
  ]), null);
});

test('duplicate and unknown plant IDs reject the whole plan', () => {
  const plants = [{ id: 'eco', resourceTypes: [], consumption: 0, output: 1, stock: fuel() }];
  const activation = { plantId: 'eco', fuel: fuel() };
  assert.equal(evaluateProduction(plants, 1, [activation, activation]), null);
  assert.equal(evaluateProduction(plants, 1, [{ plantId: 'missing', fuel: fuel() }]), null);
  assert.equal(evaluateProduction([
    ...plants, { ...plants[0], id: 'eco' },
  ], 1, []), null);
});

test('invalid stored capacity and numeric inputs reject the whole call', () => {
  const valid = { id: 'coal', resourceTypes: ['coal'], consumption: 1, output: 1,
    stock: fuel({ coal: 2 }) };
  assert.equal(evaluateProduction([{ ...valid, stock: fuel({ coal: 3 }) }], 1, []), null);
  assert.equal(evaluateProduction([{ ...valid, consumption: -1 }], 1, []), null);
  assert.equal(evaluateProduction([{ ...valid, output: 1.5 }], 1, []), null);
  assert.equal(evaluateProduction([valid], -1, []), null);
  assert.equal(evaluateProduction([valid], 1, [], 1.1), null);
  assert.equal(evaluateProduction([{ ...valid, stock: fuel({ coal: Number.MAX_SAFE_INTEGER + 1 }) }], 1, []), null);
  assert.equal(evaluateProduction([{ ...valid, stock: fuel({ coal: 3 }) }], 1, []), null,
    'invalid stock rejects even when the plant is unselected');
});

test('input plants, stocks, and plan are not mutated', () => {
  const plant = { id: 'coal', resourceTypes: ['coal'], consumption: 1, output: 2,
    stock: fuel({ coal: 2 }) };
  const allocation = fuel({ coal: 1 });
  const plants = [plant];
  const plan = [{ plantId: 'coal', fuel: allocation }];
  const before = structuredClone({ plants, plan });
  evaluateProduction(plants, 2, plan);
  assert.deepEqual({ plants, plan }, before);
});

// Exhaustive bounded local domain: two synthetic coal plants, each either
// unselected or selected with a requested coal batch 0..3, and each stock
// quantity 0..3. The independent oracle below applies only the manual's exact
// batch and output-cap rules. It is a bounded local domain, not a complete
// plant catalogue or full-game enumeration.
test('exhaustive bounded synthetic two-plant stock and plan domain', () => {
  let checked = 0;
  for (let stockA = 0; stockA <= 3; stockA += 1) {
    for (let stockB = 0; stockB <= 3; stockB += 1) {
      for (let batchA = -1; batchA <= 3; batchA += 1) {
        for (let batchB = -1; batchB <= 3; batchB += 1) {
          for (let network = 0; network <= 5; network += 1) {
            const plants = [
              { id: 'a', resourceTypes: ['coal'], consumption: 2, output: 3,
                stock: fuel({ coal: stockA }) },
              { id: 'b', resourceTypes: ['coal'], consumption: 1, output: 2,
                stock: fuel({ coal: stockB }) },
            ];
            const plan = [];
            if (batchA >= 0) plan.push({ plantId: 'a', fuel: fuel({ coal: batchA }) });
            if (batchB >= 0) plan.push({ plantId: 'b', fuel: fuel({ coal: batchB }) });
            const validA = stockA <= 4 && (batchA < 0 || (batchA === 2 && batchA <= stockA));
            const validB = stockB <= 2 && (batchB < 0 || (batchB === 1 && batchB <= stockB));
            const expected = validA && validB
              ? {
                  poweredCities: Math.min(network,
                    (batchA < 0 ? 0 : 3) + (batchB < 0 ? 0 : 2)),
                  remaining: [
                    { plantId: 'a', stock: fuel({ coal: stockA - (batchA < 0 ? 0 : 2) }) },
                    { plantId: 'b', stock: fuel({ coal: stockB - (batchB < 0 ? 0 : 1) }) },
                  ],
                }
              : null;
            assert.deepEqual(evaluateProduction(plants, network, plan), expected,
              `stocks ${stockA},${stockB}; batches ${batchA},${batchB}; network ${network}`);
            checked += 1;
          }
        }
      }
    }
  }
  assert.equal(checked, 16 * 25 * 6);
});
