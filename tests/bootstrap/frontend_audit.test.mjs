import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FORBIDDEN = [
  'deckSeed',
  'drawOrder',
  'hiddenRemovedCards',
  'removedPlantIds',
  'internalEventLog',
  'rngState',
];

const WEB_FILES = [
  'src/web/index.html',
  'src/web/styles.css',
  'src/web/main.ts',
  'src/web/views/lobby.ts',
  'src/web/views/table.ts',
  'src/web/views/decisions.ts',
  'src/web/client/api.ts',
  'src/web/assets/synthetic-map.svg',
];

test('no browser file references forbidden server-only state keys', () => {
  for (const file of WEB_FILES) {
    const content = readFileSync(file, 'utf8');
    for (const key of FORBIDDEN) {
      assert.ok(!content.includes(key), `${file} must not reference hidden key "${key}"`);
    }
  }
});

test('frontend shell meets baseline accessibility and responsive hooks', () => {
  const html = readFileSync('src/web/index.html', 'utf8');
  assert.ok(html.includes('aria-live="polite"'), 'header status should announce updates');
  assert.ok(html.includes('role="status"'), 'notice banners should expose status role');
  assert.ok(html.includes('aria-label="Select protocol fixture"'), 'fixture selector needs accessible label');

  const css = readFileSync('src/web/styles.css', 'utf8');
  assert.ok(css.includes('@media (max-width: 900px)'), 'responsive narrow-viewport breakpoint required');

  const svg = readFileSync('src/web/assets/synthetic-map.svg', 'utf8');
  assert.ok(svg.includes('role="img"'), 'SVG map must expose img role');
  assert.ok(svg.includes('<title'), 'SVG map must include title');
  assert.ok(svg.includes('<desc'), 'SVG map must include description');
});

test('stale-state error fixture models revision mismatch cleanly', () => {
  const fixtures = JSON.parse(readFileSync('tests/fixtures/protocol/views.json', 'utf8'));
  const err = fixtures.errors.staleState;
  assert.equal(err.code, 'STALE_STATE');
  assert.ok(err.currentRevision > err.expectedRevision);
  assert.ok(err.message.includes(String(err.currentRevision)));
});
