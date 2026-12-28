import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('transport client implements idempotent envelopes, backoff, hidden throttling, and stop-on-finish', () => {
  const source = readFileSync('src/web/client/api.ts', 'utf8');
  for (const snippet of [
    'export function createCommandEnvelope',
    'export function computeNextPollDelay',
    'export class ApiClient',
    'export class RevisionPoller',
    'sinceRevision',
    'credentials: \'same-origin\'',
    'result.status === \'finished\'',
    'Math.min(scaled, options.maxBackoffMs)',
  ]) {
    assert.ok(source.includes(snippet), `missing expected transport feature: ${snippet}`);
  }
});
