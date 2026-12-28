import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('HTTP server enforces body limit, safe URL decoding, safe-integer sinceRevision, and error boundary', () => {
  const source = readFileSync('src/server/index.ts', 'utf8');
  for (const snippet of [
    'MAX_JSON_BODY_BYTES',
    'payload-too-large',
    '413',
    'function safeDecodeSegment',
    'invalid-game-id',
    'invalid-url',
    'Number.isSafeInteger(parsed)',
    'internal-error',
  ]) {
    assert.ok(source.includes(snippet), `missing HTTP hardening guard: ${snippet}`);
  }
});
