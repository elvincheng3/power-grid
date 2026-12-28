import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capabilities } from '../../dist/contracts/index.js';
test('no incomplete game configuration is advertised', () => {
  assert.deepEqual(capabilities.playableConfigurations, []);
});
