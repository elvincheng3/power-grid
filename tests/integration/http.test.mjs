import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createGameServer } from '../../dist/server/index.js';
import { MemoryGameStore } from '../../dist/stores/memory.js';

let server;
let baseUrl;

before(async () => {
  server = createGameServer(new MemoryGameStore());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});

test('HTTP-001: GET /health returns ok and engineVersion', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, { ok: true, engineVersion: '0.0.1' });
});

test('HTTP-001: POST /games, GET /games/:id, sinceRevision=0 -> 204, and duplicate gameId -> 400', async () => {
  const createRes = await fetch(`${baseUrl}/games`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ gameId: 'g-1', initialSnapshot: { phase: 'setup' } }),
  });
  assert.equal(createRes.status, 201);
  assert.deepEqual(await createRes.json(), {
    gameId: 'g-1',
    revision: 0,
    snapshot: { phase: 'setup' },
  });

  const dupRes = await fetch(`${baseUrl}/games`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ gameId: 'g-1', initialSnapshot: { phase: 'setup' } }),
  });
  assert.equal(dupRes.status, 400);

  const getRes = await fetch(`${baseUrl}/games/g-1`);
  assert.equal(getRes.status, 200);
  assert.deepEqual(await getRes.json(), {
    gameId: 'g-1',
    revision: 0,
    snapshot: { phase: 'setup' },
  });

  const notModifiedRes = await fetch(`${baseUrl}/games/g-1?sinceRevision=0`);
  assert.equal(notModifiedRes.status, 204);
});

test('HTTP-001: POST /games/:id/commands handles commit, idempotent replay, stale revision, and missing game', async () => {
  const cmdBody = {
    commandId: 'cmd-1',
    actorId: 'player-1',
    payloadHash: 'hash-1',
    expectedRevision: 0,
    newSnapshot: { phase: 'auction' },
    events: [{ revision: 1, type: 'PHASE_CHANGED', payload: { phase: 'auction' } }],
  };

  const commitRes = await fetch(`${baseUrl}/games/g-1/commands`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(cmdBody),
  });
  assert.equal(commitRes.status, 200);
  const committed = await commitRes.json();
  assert.equal(committed.ok, true);
  assert.equal(committed.revision, 1);
  assert.equal(committed.replayed, false);
  assert.equal(committed.receipt.commandId, 'cmd-1');

  const replayRes = await fetch(`${baseUrl}/games/g-1/commands`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(cmdBody),
  });
  assert.equal(replayRes.status, 200);
  const replayed = await replayRes.json();
  assert.equal(replayed.ok, true);
  assert.equal(replayed.revision, 1);
  assert.equal(replayed.replayed, true);

  const staleRes = await fetch(`${baseUrl}/games/g-1/commands`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...cmdBody, commandId: 'cmd-2', expectedRevision: 0 }),
  });
  assert.equal(staleRes.status, 409);

  const missingCmdRes = await fetch(`${baseUrl}/games/missing/commands`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(cmdBody),
  });
  assert.equal(missingCmdRes.status, 404);

  const missingGetRes = await fetch(`${baseUrl}/games/missing`);
  assert.equal(missingGetRes.status, 404);
});
