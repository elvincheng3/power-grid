import { spawnSync } from 'node:child_process';
for (let shard = 0; shard < 4; shard++) {
  const result = spawnSync(process.execPath, ['--test', 'tests/rules/order/order.test.mjs'], { env: {...process.env, ORDER_SHARD: String(shard)}, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('Synthetic comparator domain complete: 4 disjoint shards × 7,776 = 31,104 cases. Not exhaustive legal game states.');
