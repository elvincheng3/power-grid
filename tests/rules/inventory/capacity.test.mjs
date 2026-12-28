import test from 'node:test';
import assert from 'node:assert/strict';
import { canStoreFuel } from '../../../dist/engine/inventory.js';

// Source: Power Grid: Recharged manual, printed p. 3, “The Power Plants,”
// item 3 and its examples. A plant stores only resource types it can use and
// stores at most twice its symbol/consumption count. Hybrid coal/oil types
// share one total capacity; ecological plants store nothing.
const zeroFuel = { coal: 0, oil: 0, garbage: 0, uranium: 0 };

test('single-resource plant accepts up to twice its consumption', () => {
  const plant = { resourceTypes: ['coal'], consumption: 2 };
  assert.equal(canStoreFuel(plant, { ...zeroFuel, coal: 4 }), true);
  assert.equal(canStoreFuel(plant, { ...zeroFuel, coal: 5 }), false);
});

test('single-resource plant rejects resources it cannot burn', () => {
  const plant = { resourceTypes: ['coal'], consumption: 2 };
  assert.equal(canStoreFuel(plant, { ...zeroFuel, oil: 1 }), false);
  assert.equal(canStoreFuel(plant, { ...zeroFuel, coal: 3, garbage: 1 }), false);
});

test('hybrid coal and oil share twice-consumption capacity', () => {
  const plant = { resourceTypes: ['coal', 'oil'], consumption: 2 };
  assert.equal(canStoreFuel(plant, { ...zeroFuel, coal: 2, oil: 2 }), true);
  assert.equal(canStoreFuel(plant, { ...zeroFuel, coal: 3, oil: 2 }), false);
  assert.equal(canStoreFuel(plant, { ...zeroFuel, coal: 0, oil: 4 }), true);
});

test('hybrid plant rejects non-hybrid resource types', () => {
  const plant = { resourceTypes: ['coal', 'oil'], consumption: 2 };
  assert.equal(canStoreFuel(plant, { ...zeroFuel, coal: 1, garbage: 1 }), false);
  assert.equal(canStoreFuel(plant, { ...zeroFuel, uranium: 1 }), false);
});

test('ecological plant with no resource types cannot store fuel', () => {
  const plant = { resourceTypes: [], consumption: 0 };
  assert.equal(canStoreFuel(plant, zeroFuel), true);
  for (const resource of ['coal', 'oil', 'garbage', 'uranium']) {
    assert.equal(canStoreFuel(plant, { ...zeroFuel, [resource]: 1 }), false,
      `eco plant rejects ${resource}`);
  }
});

for (const resource of ['coal', 'oil', 'garbage', 'uranium']) {
  test(`negative ${resource} amount is rejected`, () => {
    assert.equal(canStoreFuel(
      { resourceTypes: [resource], consumption: 2 },
      { ...zeroFuel, [resource]: -1 },
    ), false);
  });
  test(`fractional ${resource} amount is rejected`, () => {
    assert.equal(canStoreFuel(
      { resourceTypes: [resource], consumption: 2 },
      { ...zeroFuel, [resource]: 0.5 },
    ), false);
  });
}

test('negative or fractional consumption is rejected', () => {
  assert.equal(canStoreFuel({ resourceTypes: ['coal'], consumption: -1 }, zeroFuel), false);
  assert.equal(canStoreFuel({ resourceTypes: ['coal'], consumption: 1.5 }, zeroFuel), false);
});

// Synthetic local domain, not full-game enumeration: for each of one coal
// plant and one coal/oil hybrid, enumerate all 6^4 assignments where each
// fuel quantity is 0..5. The manual's capacity arithmetic is the oracle.
for (const plant of [
  { resourceTypes: ['coal'], consumption: 2 },
  { resourceTypes: ['coal', 'oil'], consumption: 2 },
]) {
  const label = plant.resourceTypes.length === 1 ? 'coal' : 'coal-oil hybrid';
  test(`exhaustive synthetic ${label} capacity domain (1,296 cases)`, () => {
    let checked = 0;
    for (let coal = 0; coal <= 5; coal += 1) {
      for (let oil = 0; oil <= 5; oil += 1) {
        for (let garbage = 0; garbage <= 5; garbage += 1) {
          for (let uranium = 0; uranium <= 5; uranium += 1) {
            const fuel = { coal, oil, garbage, uranium };
            const types = new Set(plant.resourceTypes);
            const allowedTotal = (types.has('coal') ? coal : 0)
              + (types.has('oil') ? oil : 0)
              + (types.has('garbage') ? garbage : 0)
              + (types.has('uranium') ? uranium : 0);
            const hasUnsupportedType = (coal > 0 && !types.has('coal'))
              || (oil > 0 && !types.has('oil'))
              || (garbage > 0 && !types.has('garbage'))
              || (uranium > 0 && !types.has('uranium'));
            const expected = !hasUnsupportedType && allowedTotal <= 2 * plant.consumption;
            assert.equal(canStoreFuel(plant, fuel), expected,
              `${label} with fuel ${JSON.stringify(fuel)}`);
            checked += 1;
          }
        }
      }
    }
    assert.equal(checked, 1_296);
  });
}
