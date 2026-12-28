import test from 'node:test';
import assert from 'node:assert/strict';
import { canStoreFuel } from '../../../dist/engine/inventory.js';

// Independent hand-calculated challenge cases from the Recharged manual,
// printed p. 3: a single-resource plant's capacity is twice consumption and
// it accepts only its fuel type. These checks cover every single-resource
// type, including types absent from the acceptance author's exhaustive pair.
const empty = { coal: 0, oil: 0, garbage: 0, uranium: 0 };

for (const resource of ['coal', 'oil', 'garbage', 'uranium']) {
  test(`${resource} plant accepts exactly two tokens at consumption one`, () => {
    const plant = { resourceTypes: [resource], consumption: 1 };
    assert.equal(canStoreFuel(plant, { ...empty, [resource]: 2 }), true);
    assert.equal(canStoreFuel(plant, { ...empty, [resource]: 3 }), false);
  });

  test(`${resource} plant rejects a different resource at zero own fuel`, () => {
    const other = resource === 'coal' ? 'uranium' : 'coal';
    const plant = { resourceTypes: [resource], consumption: 1 };
    assert.equal(canStoreFuel(plant, { ...empty, [other]: 1 }), false);
  });
}

// Manual example: hybrid 05 consumes 2 total coal/oil and has a shared
// capacity of 4; exactly 2+2 fits, and 3+2 exceeds the shared limit.
test('hybrid boundary uses one combined capacity', () => {
  const plant = { resourceTypes: ['coal', 'oil'], consumption: 2 };
  assert.equal(canStoreFuel(plant, { ...empty, coal: 2, oil: 2 }), true);
  assert.equal(canStoreFuel(plant, { ...empty, coal: 3, oil: 2 }), false);
});

// Manual p. 3 says ecological plants require no resources and cannot store
// any; this checks one token of each supported type against that boundary.
test('ecological plant rejects every resource type', () => {
  const plant = { resourceTypes: [], consumption: 0 };
  for (const resource of ['coal', 'oil', 'garbage', 'uranium']) {
    assert.equal(canStoreFuel(plant, { ...empty, [resource]: 1 }), false);
  }
});
