import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCities } from '../../../dist/engine/construction.js';

const ENTRY_COSTS = [10, 15, 20];

/**
 * Independent Floyd-Warshall shortest-path oracle for test expectations.
 * Does NOT import quoteConnection or any other production helper.
 */
function oracleShortestCost(board, regions, ownedCities, destination) {
  const regionSet = new Set(regions);
  const enabledCities = board.cities.filter((c) => regionSet.has(c.region)).map((c) => c.id);
  const enabledSet = new Set(enabledCities);
  if (!enabledSet.has(destination)) return null;
  if (ownedCities.length === 0) return 0;

  const index = new Map(enabledCities.map((id, i) => [id, i]));
  const n = enabledCities.length;
  const dist = Array.from({ length: n }, () => Array(n).fill(Infinity));
  for (let i = 0; i < n; i += 1) dist[i][i] = 0;

  for (const edge of board.edges) {
    const u = index.get(edge.from);
    const v = index.get(edge.to);
    if (u === undefined || v === undefined) continue;
    if (edge.cost < dist[u][v]) {
      dist[u][v] = edge.cost;
      dist[v][u] = edge.cost;
    }
  }

  for (let k = 0; k < n; k += 1) {
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const through = dist[i][k] + dist[k][j];
        if (through < dist[i][j]) dist[i][j] = through;
      }
    }
  }

  const destIdx = index.get(destination);
  let best = Infinity;
  for (const origin of ownedCities) {
    const origIdx = index.get(origin);
    if (origIdx === undefined) continue;
    if (dist[origIdx][destIdx] < best) best = dist[origIdx][destIdx];
  }
  return Number.isFinite(best) ? best : null;
}

/**
 * Independent sequential batch oracle.
 */
function oracleBuild(board, regions, playerId, state, step, destinations) {
  const owned = [...state.ownedCities];
  const occupancy = {};
  for (const [city, list] of Object.entries(state.occupancy)) {
    occupancy[city] = [...list];
  }
  let cash = state.cash;
  const builds = [];
  const seenDest = new Set();

  for (const city of destinations) {
    if (seenDest.has(city)) return null;
    seenDest.add(city);
    const occ = occupancy[city] ?? [];
    if (occ.includes(playerId)) return null;
    if (occ.length >= step) return null;
    const connectionCost = oracleShortestCost(board, regions, owned, city);
    if (connectionCost === null) return null;
    const entryCost = ENTRY_COSTS[occ.length];
    const total = connectionCost + entryCost;
    if (total > cash) return null;
    cash -= total;
    occ.push(playerId);
    occupancy[city] = occ;
    owned.push(city);
    builds.push({ city, connectionCost, entryCost });
  }

  return { ownedCities: owned, occupancy, cash, builds };
}

function assertValidPath(board, regions, ownedBefore, destination, expectedCost, path) {
  assert.ok(Array.isArray(path) && path.length >= 1, `expected non-empty path for ${destination}`);
  assert.equal(path[path.length - 1], destination, `path must end at ${destination}`);
  const unique = new Set(path);
  assert.equal(unique.size, path.length, `path must be simple: ${JSON.stringify(path)}`);

  const regionSet = new Set(regions);
  const cityRegion = new Map(board.cities.map((c) => [c.id, c.region]));
  for (const id of path) {
    assert.ok(regionSet.has(cityRegion.get(id)), `path city ${id} must be inside selected regions`);
  }

  if (ownedBefore.length === 0) {
    assert.deepEqual(path, [destination]);
    assert.equal(expectedCost, 0);
    return;
  }

  assert.ok(ownedBefore.includes(path[0]), `path must start at an owned city, got ${path[0]}`);
  let sum = 0;
  for (let i = 0; i < path.length - 1; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    let minEdge = Infinity;
    for (const e of board.edges) {
      if ((e.from === a && e.to === b) || (e.from === b && e.to === a)) {
        if (e.cost < minEdge) minEdge = e.cost;
      }
    }
    assert.ok(Number.isFinite(minEdge), `edge ${a}-${b} must exist on board`);
    sum += minEdge;
  }
  assert.equal(sum, expectedCost, `path cost must equal ${expectedCost}`);
}

const TRIANGLE_BOARD = {
  cities: [
    { id: 'A', region: 'north' },
    { id: 'B', region: 'central' },
    { id: 'C', region: 'south' },
  ],
  edges: [
    { from: 'A', to: 'B', cost: 5 },
    { from: 'B', to: 'C', cost: 4 },
    { from: 'A', to: 'C', cost: 20 },
  ],
};

const ALL_REGIONS = ['north', 'central', 'south'];

test('BUILD-001-EMPTY: empty destinations returns unchanged copy of state and builds: []', () => {
  const state = {
    ownedCities: ['A'],
    occupancy: { A: ['p1'], B: ['p2'] },
    cash: 50,
  };
  const result = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, 1, []);
  assert.ok(result !== null, 'expected non-null result');
  assert.deepEqual(result, {
    ownedCities: ['A'],
    occupancy: { A: ['p1'], B: ['p2'] },
    cash: 50,
    builds: [],
  });
  assert.notEqual(result, state);
  assert.notEqual(result.ownedCities, state.ownedCities);
  assert.notEqual(result.occupancy, state.occupancy);
  assert.notEqual(result.occupancy.A, state.occupancy.A);
});

test('BUILD-001-FIRST-CITY: first city ever has connectionCost 0 and pays 10/15/20 per occupancy', () => {
  const state0 = { ownedCities: [], occupancy: {}, cash: 50 };
  const r0 = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state0, 1, ['A']);
  assert.ok(r0 !== null);
  assert.equal(r0.cash, 40);
  assert.deepEqual(r0.ownedCities, ['A']);
  assert.deepEqual(r0.occupancy.A, ['p1']);
  assert.deepEqual(r0.builds, [{ city: 'A', connectionCost: 0, entryCost: 10, path: ['A'] }]);

  const state1 = { ownedCities: [], occupancy: { A: ['p2'] }, cash: 50 };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state1, 1, ['A']), null, 'step 1 rejects second house');
  const r1 = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state1, 2, ['A']);
  assert.ok(r1 !== null);
  assert.equal(r1.cash, 35);
  assert.deepEqual(r1.occupancy.A, ['p2', 'p1']);
  assert.deepEqual(r1.builds, [{ city: 'A', connectionCost: 0, entryCost: 15, path: ['A'] }]);

  const state2 = { ownedCities: [], occupancy: { A: ['p2', 'p3'] }, cash: 50 };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state2, 2, ['A']), null, 'step 2 rejects third house');
  const r2 = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state2, 3, ['A']);
  assert.ok(r2 !== null);
  assert.equal(r2.cash, 30);
  assert.deepEqual(r2.occupancy.A, ['p2', 'p3', 'p1']);
  assert.deepEqual(r2.builds, [{ city: 'A', connectionCost: 0, entryCost: 20, path: ['A'] }]);
});

test('BUILD-001-STEPS-AND-ENTRY: step occupancy limits 1/2/3 and entry costs 10/15/20', () => {
  // Step 1: max 1 house (cost 10)
  const s1Ok = { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 100 };
  const r1 = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', s1Ok, 1, ['B']);
  assert.ok(r1 !== null);
  assert.equal(r1.builds[0].entryCost, 10);
  assert.equal(r1.builds[0].connectionCost, 5);
  assert.equal(r1.cash, 85);

  const s1Full = { ownedCities: ['A'], occupancy: { A: ['p1'], B: ['p2'] }, cash: 100 };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', s1Full, 1, ['B']), null);

  // Step 2: max 2 houses (10 then 15)
  const r2 = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', s1Full, 2, ['B']);
  assert.ok(r2 !== null);
  assert.equal(r2.builds[0].entryCost, 15);
  assert.equal(r2.builds[0].connectionCost, 5);
  assert.equal(r2.cash, 80);

  const s2Full = { ownedCities: ['A'], occupancy: { A: ['p1'], B: ['p2', 'p3'] }, cash: 100 };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', s2Full, 2, ['B']), null);

  // Step 3: max 3 houses (10, 15, then 20)
  const r3 = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', s2Full, 3, ['B']);
  assert.ok(r3 !== null);
  assert.equal(r3.builds[0].entryCost, 20);
  assert.equal(r3.builds[0].connectionCost, 5);
  assert.equal(r3.cash, 75);

  const s3Full = { ownedCities: ['A'], occupancy: { A: ['p1'], B: ['p2', 'p3', 'p4'] }, cash: 100 };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', s3Full, 3, ['B']), null);
});

test('BUILD-001-FULL-AND-DUPLICATE-OWNER: rejects full city or city already containing playerId', () => {
  const stateOwn = {
    ownedCities: ['A'],
    occupancy: { A: ['p1'], B: ['p2'] },
    cash: 100,
  };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', stateOwn, 3, ['A']), null);

  // Even if occupancy lists playerId without ownedCities mismatch, still reject duplicate house
  const stateMismatch = {
    ownedCities: [],
    occupancy: { B: ['p1'] },
    cash: 100,
  };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', stateMismatch, 3, ['B']), null);
});

test('BUILD-001-ORDERED-BATCH: earlier built destination lowers connection cost for later destination', () => {
  const state = {
    ownedCities: ['A'],
    occupancy: { A: ['p1'] },
    cash: 100,
  };
  // Order [B, C]: B costs conn 5 (A->B) + entry 10 = 15; C then connects from B at conn 4 (B->C) + entry 10 = 14. Total = 29.
  const rBC = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, 1, ['B', 'C']);
  assert.ok(rBC !== null);
  assert.equal(rBC.cash, 71);
  assert.deepEqual(rBC.ownedCities, ['A', 'B', 'C']);
  assert.deepEqual(rBC.builds, [
    { city: 'B', connectionCost: 5, entryCost: 10, path: ['A', 'B'] },
    { city: 'C', connectionCost: 4, entryCost: 10, path: ['B', 'C'] },
  ]);

  // Order [C, B]: C costs conn 9 (A->B->C) + entry 10 = 19; B then connects from A or C at conn 4 (C->B) + entry 10 = 14. Total = 33.
  const rCB = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, 1, ['C', 'B']);
  assert.ok(rCB !== null);
  assert.equal(rCB.cash, 67);
  assert.deepEqual(rCB.ownedCities, ['A', 'C', 'B']);
  assert.equal(rCB.builds[0].city, 'C');
  assert.equal(rCB.builds[0].connectionCost, 9);
  assert.equal(rCB.builds[0].entryCost, 10);
  assertValidPath(TRIANGLE_BOARD, ALL_REGIONS, ['A'], 'C', 9, rCB.builds[0].path);
  assert.equal(rCB.builds[1].city, 'B');
  assert.equal(rCB.builds[1].connectionCost, 4);
  assert.equal(rCB.builds[1].entryCost, 10);
  assertValidPath(TRIANGLE_BOARD, ALL_REGIONS, ['A', 'C'], 'B', 4, rCB.builds[1].path);
});

test('BUILD-001-REUSED-ROUTE: previously paid route is paid again for a second city', () => {
  const starBoard = {
    cities: [
      { id: 'H', region: 'north' },
      { id: 'T', region: 'north' },
      { id: 'X', region: 'north' },
      { id: 'Y', region: 'north' },
    ],
    edges: [
      { from: 'H', to: 'T', cost: 7 },
      { from: 'T', to: 'X', cost: 2 },
      { from: 'T', to: 'Y', cost: 3 },
    ],
  };
  const state = {
    ownedCities: ['H'],
    occupancy: { H: ['p1'], T: ['p2'] },
    cash: 100,
  };
  // Separate quotes from H both pay H->T (7) again.
  const onlyX = buildCities(starBoard, ['north'], 'p1', state, 1, ['X']);
  assert.ok(onlyX !== null);
  assert.equal(onlyX.builds[0].connectionCost, 9); // H->T(7) + T->X(2)
  const onlyY = buildCities(starBoard, ['north'], 'p1', state, 1, ['Y']);
  assert.ok(onlyY !== null);
  assert.equal(onlyY.builds[0].connectionCost, 10); // H->T(7) + T->Y(3)

  // In an ordered batch ['X', 'Y'], X joins p1's network first, so Y connects from X via T,
  // paying the T<->X segment (2) again: X->T(2) + T->Y(3) = 5 (< H->T->Y = 10).
  const result = buildCities(starBoard, ['north'], 'p1', state, 1, ['X', 'Y']);
  assert.ok(result !== null);
  assert.equal(result.builds[0].connectionCost, 9); // H->T(7) + T->X(2)
  assert.equal(result.builds[0].entryCost, 10);
  assert.equal(result.builds[1].connectionCost, 5); // X->T(2) + T->Y(3)
  assert.equal(result.builds[1].entryCost, 10);
  assert.deepEqual(result.builds[1].path, ['X', 'T', 'Y']);
  assert.equal(result.cash, 66); // 100 - 19 - 15
});

test('BUILD-001-REGION-BOUNDARY: cannot build in or transit through unselected regions', () => {
  const state = { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 100 };
  // Excluding central removes transit through B, forcing A->C direct edge (cost 20) instead of A->B->C (9).
  const rDirect = buildCities(TRIANGLE_BOARD, ['north', 'south'], 'p1', state, 1, ['C']);
  assert.ok(rDirect !== null);
  assert.equal(rDirect.builds[0].connectionCost, 20);
  assert.deepEqual(rDirect.builds[0].path, ['A', 'C']);
  assert.equal(rDirect.cash, 70);

  // Building directly in excluded region 'central' (B) returns null.
  assert.equal(buildCities(TRIANGLE_BOARD, ['north', 'south'], 'p1', state, 1, ['B']), null);

  // Empty network attempting to build in excluded region returns null.
  const emptyState = { ownedCities: [], occupancy: {}, cash: 100 };
  assert.equal(buildCities(TRIANGLE_BOARD, ['north'], 'p1', emptyState, 1, ['C']), null);
});

test('BUILD-001-UNREACHABLE: unreachable destination returns null with no partial mutation', () => {
  const splitBoard = {
    cities: [
      { id: 'A', region: 'north' },
      { id: 'B', region: 'north' },
      { id: 'Z', region: 'north' },
    ],
    edges: [{ from: 'A', to: 'B', cost: 3 }],
  };
  const state = { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 100 };
  const snapshot = structuredClone(state);
  assert.equal(buildCities(splitBoard, ['north'], 'p1', state, 1, ['B', 'Z']), null);
  assert.deepEqual(state, snapshot);
});

test('BUILD-001-ATOMIC-CASH: sufficient for first city but not second/third returns null untouched', () => {
  const state = { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 28 };
  const snapshot = structuredClone(state);
  // [B, C] requires (5+10) + (4+10) = 29; cash 28 covers B (15) but not C (14).
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, 1, ['B', 'C']), null);
  assert.deepEqual(state, snapshot);

  // Exact cash 29 succeeds.
  const exactState = { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 29 };
  const ok = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', exactState, 1, ['B', 'C']);
  assert.ok(ok !== null);
  assert.equal(ok.cash, 0);
});

test('BUILD-001-DUPLICATE-DEST: duplicate destination in batch returns null', () => {
  const state = { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 100 };
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, 3, ['B', 'B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, 3, ['B', 'C', 'B']), null);
});

test('BUILD-001-MALFORMED: invalid step, cash, IDs, or occupancy return null', () => {
  const validState = { ownedCities: ['A'], occupancy: { A: ['p1'] }, cash: 100 };

  // Invalid step
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', validState, 0, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', validState, 4, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', validState, 1.5, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', validState, Number.NaN, ['B']), null);

  // Negative or non-safe cash
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', { ...validState, cash: -1 }, 1, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', { ...validState, cash: 1.5 }, 1, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', { ...validState, cash: Number.MAX_SAFE_INTEGER + 1 }, 1, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', { ...validState, cash: Infinity }, 1, ['B']), null);

  // Empty or unknown IDs
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, '', validState, 1, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', validState, 1, ['UNKNOWN']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', validState, 1, ['']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ['nonexistent'], 'p1', validState, 1, ['B']), null);
  assert.equal(buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', { ...validState, ownedCities: ['NOPE'] }, 1, ['B']), null);

  // Occupancy length > 3 or duplicate player IDs
  assert.equal(
    buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', { ownedCities: [], occupancy: { B: ['a', 'b', 'c', 'd'] }, cash: 100 }, 3, ['B']),
    null,
  );
  assert.equal(
    buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', { ownedCities: [], occupancy: { B: ['a', 'a'] }, cash: 100 }, 3, ['B']),
    null,
  );
});

test('BUILD-001-IMMUTABILITY: inputs are never mutated', () => {
  const board = structuredClone(TRIANGLE_BOARD);
  const regions = [...ALL_REGIONS];
  const state = { ownedCities: ['A'], occupancy: { A: ['p1'], B: ['p2'] }, cash: 100 };
  const destinations = ['B', 'C'];

  const boardSnap = structuredClone(board);
  const regionsSnap = structuredClone(regions);
  const stateSnap = structuredClone(state);
  const destSnap = structuredClone(destinations);

  const result = buildCities(board, regions, 'p1', state, 2, destinations);
  assert.ok(result !== null);

  assert.deepEqual(board, boardSnap);
  assert.deepEqual(regions, regionsSnap);
  assert.deepEqual(state, stateSnap);
  assert.deepEqual(destinations, destSnap);

  // Mutating returned result does not affect input state
  result.ownedCities.push('X');
  result.occupancy.A.push('z');
  assert.deepEqual(state, stateSnap);
});

test('BUILD-001-FINITE-ORACLE-3NODE: exhaustive 576-case ordered 2-destination oracle', () => {
  const cities = ['A', 'B', 'C'];
  const fillers = ['o1', 'o2', 'o3'];
  let cases = 0;

  for (let i = 0; i < cities.length; i += 1) {
    for (let j = 0; j < cities.length; j += 1) {
      if (i === j) continue;
      const d1 = cities[i];
      const d2 = cities[j];
      const third = cities.find((_, idx) => idx !== i && idx !== j);

      for (const ownsThird of [false, true]) {
        const ownedCities = ownsThird ? [third] : [];
        for (const step of [1, 2, 3]) {
          for (let occ1 = 0; occ1 <= 3; occ1 += 1) {
            for (let occ2 = 0; occ2 <= 3; occ2 += 1) {
              const occupancy = {};
              if (ownsThird) occupancy[third] = ['p1'];
              if (occ1 > 0) occupancy[d1] = fillers.slice(0, occ1);
              if (occ2 > 0) occupancy[d2] = fillers.slice(0, occ2);
              const state = { ownedCities, occupancy, cash: 100 };

              const expected = oracleBuild(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, step, [d1, d2]);
              const actual = buildCities(TRIANGLE_BOARD, ALL_REGIONS, 'p1', state, step, [d1, d2]);
              const label = `d=[${d1},${d2}] third=${ownsThird} step=${step} occ=[${occ1},${occ2}]`;

              if (expected === null) {
                assert.equal(actual, null, `expected null for ${label}`);
              } else {
                assert.ok(actual !== null, `expected result for ${label}`);
                assert.equal(actual.cash, expected.cash, `cash mismatch for ${label}`);
                assert.deepEqual(actual.ownedCities, expected.ownedCities, `ownedCities mismatch for ${label}`);
                assert.deepEqual(actual.occupancy, expected.occupancy, `occupancy mismatch for ${label}`);
                assert.equal(actual.builds.length, expected.builds.length, `builds length mismatch for ${label}`);

                let runningOwned = [...ownedCities];
                for (let b = 0; b < expected.builds.length; b += 1) {
                  assert.equal(actual.builds[b].city, expected.builds[b].city, `city mismatch for ${label}`);
                  assert.equal(actual.builds[b].connectionCost, expected.builds[b].connectionCost, `connCost mismatch for ${label}`);
                  assert.equal(actual.builds[b].entryCost, expected.builds[b].entryCost, `entryCost mismatch for ${label}`);
                  assertValidPath(
                    TRIANGLE_BOARD,
                    ALL_REGIONS,
                    runningOwned,
                    expected.builds[b].city,
                    expected.builds[b].connectionCost,
                    actual.builds[b].path,
                  );
                  runningOwned = [...runningOwned, expected.builds[b].city];
                }
              }
              cases += 1;
            }
          }
        }
      }
    }
  }

  assert.equal(cases, 576, 'expected exact 576 finite-oracle cases');
});
