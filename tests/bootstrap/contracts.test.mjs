import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capabilities } from '../../dist/contracts/index.js';
test('only complete verified game configurations are advertised', () => {
  assert.deepEqual(capabilities.playableConfigurations, ['recharged-germany']);
});
