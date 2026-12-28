import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../../dist/server/index.js';
import { FileGameStore } from '../../dist/stores/file.js';

async function startServer(filePath) {
  const store = new FileGameStore(filePath);
  const server = createGameServer(store);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function stopServer(server) {
  await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
}

test('E2E: HTTP server + FileGameStore persists state across restart with idempotent retries', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pwg-e2e-'));
  const filePath = join(dir, 'games.json');
  let srv1;
  let srv2;
  try {
    srv1 = await startServer(filePath);

    // Health
    const health = await fetch(`${srv1.baseUrl}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, engineVersion: '0.0.1' });

    // Create game
    const created = await fetch(`${srv1.baseUrl}/games`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ gameId: 'e2e-1', initialSnapshot: { round: 1, phase: 'order' } }),
    });
    assert.equal(created.status, 201);

    // Unchanged poll -> 204
    const unchanged = await fetch(`${srv1.baseUrl}/games/e2e-1?sinceRevision=0`);
    assert.equal(unchanged.status, 204);

    // Commit command
    const envelope = {
      commandId: 'cmd-1',
      actorId: 'p1',
      payloadHash: 'hash-1',
      expectedRevision: 0,
      newSnapshot: { round: 1, phase: 'auctions' },
      events: [{ revision: 1, type: 'phase-advanced', payload: { phase: 'auctions' } }],
    };
    const commit1 = await fetch(`${srv1.baseUrl}/games/e2e-1/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(envelope),
    });
    assert.equal(commit1.status, 200);
    const body1 = await commit1.json();
    assert.equal(body1.ok, true);
    assert.equal(body1.revision, 1);
    assert.equal(body1.replayed, false);

    // Simulate restart against the same file
    await stopServer(srv1.server);
    srv1 = undefined;
    srv2 = await startServer(filePath);

    // Reloaded view matches committed revision
    const view = await fetch(`${srv2.baseUrl}/games/e2e-1`);
    assert.equal(view.status, 200);
    assert.deepEqual(await view.json(), {
      gameId: 'e2e-1',
      revision: 1,
      snapshot: { round: 1, phase: 'auctions' },
    });

    // Idempotent retry after restart
    const retry = await fetch(`${srv2.baseUrl}/games/e2e-1/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(envelope),
    });
    assert.equal(retry.status, 200);
    const retryBody = await retry.json();
    assert.equal(retryBody.replayed, true);
    assert.equal(retryBody.revision, 1);

    // Stale revision rejected with 409
    const stale = await fetch(`${srv2.baseUrl}/games/e2e-1/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        commandId: 'cmd-2',
        actorId: 'p1',
        payloadHash: 'hash-2',
        expectedRevision: 0,
        newSnapshot: { round: 99, phase: 'bad' },
      }),
    });
    assert.equal(stale.status, 409);

    // Missing game -> 404
    const missing = await fetch(`${srv2.baseUrl}/games/does-not-exist`);
    assert.equal(missing.status, 404);
  } finally {
    if (srv1?.server) await stopServer(srv1.server);
    if (srv2?.server) await stopServer(srv2.server);
    rmSync(dir, { recursive: true, force: true });
  }
});
