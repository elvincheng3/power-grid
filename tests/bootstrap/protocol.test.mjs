import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ALLOWED_KEYS = new Set([
  'room',
  'viewerSeatId',
  'revision',
  'interactionId',
  'round',
  'phase',
  'step',
  'orderDisplayMode',
  'activeActorSeatId',
  'players',
  'board',
  'plantMarket',
  'resourceMarket',
  'usaCoalReservePrice',
  'auction',
  'pendingTransitions',
  'legalActions',
  'history',
  'result',
]);

const FORBIDDEN_KEYS = new Set([
  'deckSeed',
  'drawOrder',
  'hiddenRemovedCards',
  'removedPlantIds',
  'internalEventLog',
  'rngState',
]);

function assertNoForbiddenKeys(value, path = '$') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoForbiddenKeys(item, `${path}[${index}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      assert.ok(!FORBIDDEN_KEYS.has(key), `forbidden hidden key leaked at ${path}.${key}`);
      assertNoForbiddenKeys(nested, `${path}.${key}`);
    }
  }
}

test('protocol fixtures obey allowlist and never leak hidden server fields', () => {
  const raw = JSON.parse(readFileSync('tests/fixtures/protocol/views.json', 'utf8'));
  assert.ok(raw.syntheticBoard?.isSynthetic, 'fixture board must be marked synthetic');
  for (const [name, state] of Object.entries(raw.states)) {
    const view = { ...state, board: raw.syntheticBoard };
    for (const key of Object.keys(view)) {
      assert.ok(ALLOWED_KEYS.has(key), `unexpected key "${key}" in fixture state "${name}"`);
    }
    assertNoForbiddenKeys(view, name);
  }
});

test('synthetic SVG map includes accessible title/desc and city nodes', () => {
  const svg = readFileSync('src/web/assets/synthetic-map.svg', 'utf8');
  assert.match(svg, /<title[^>]*>.*Synthetic Demo Power Grid Map.*<\/title>/);
  assert.match(svg, /<desc[^>]*>.*Not verified Power Grid: Recharged.*<\/desc>/);
  for (const id of ['city-n1', 'city-n2', 'city-n3', 'city-s1', 'city-s2', 'city-s3']) {
    assert.ok(svg.includes(`id="${id}"`), `missing city node ${id}`);
  }
});
