import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
function files(directory) {
  return readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
    const path = `${directory}/${entry.name}`;
    return entry.isDirectory() ? files(path) : path.endsWith('.test.mjs') ? [path] : [];
  });
}
// Pending packets are explicitly excluded while every game configuration is disabled.
// Ordering's four disjoint shards are run separately with their own exact counts.
const tests = ['tests/bootstrap', 'tests/rules', 'tests/challenges', 'tests/integration'].flatMap(files)
  .filter(path => path !== 'tests/rules/order/order.test.mjs').sort();
for (const args of [['--test', ...tests], ['scripts/test_order.mjs']]) {
  const result = spawnSync(process.execPath, args, {stdio: 'inherit'});
  if (result.status !== 0) process.exit(result.status ?? 1);
}
