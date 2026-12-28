import assert from 'node:assert/strict';
import test from 'node:test';
import { MemoryGameStore } from '../../dist/stores/memory.js';

test('STORE-001: create and load return records or null when missing', () => {
  const store = new MemoryGameStore();
  assert.equal(store.load('missing'), null);

  const created = store.create('game-1', { step: 1, players: ['p1'] });
  assert.equal(created.gameId, 'game-1');
  assert.equal(created.revision, 0);
  assert.deepEqual(created.snapshot, { step: 1, players: ['p1'] });
  assert.deepEqual(created.events, []);
  assert.deepEqual(created.receipts, {});

  const loaded = store.load('game-1');
  assert.deepEqual(loaded, created);
});

test('STORE-001: duplicate or empty gameId create is rejected with RangeError', () => {
  const store = new MemoryGameStore();
  assert.throws(() => store.create('', { step: 1 }), RangeError);

  store.create('game-1', { step: 1 });
  assert.throws(() => store.create('game-1', { step: 2 }), RangeError);
});

test('STORE-001: atomic commit advances revision and appends events', () => {
  const store = new MemoryGameStore();
  store.create('game-1', { money: 50 });

  const result = store.commit(
    'game-1',
    0,
    { money: 40 },
    [{ revision: 1, type: 'spent', payload: { amount: 10 } }],
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-1', revision: 0, accepted: true },
  );

  assert.equal(result.ok, true);
  assert.equal(result.replayed, false);
  assert.equal(result.revision, 1);
  assert.equal(result.receipt.revision, 1);

  const loaded = store.load('game-1');
  assert.equal(loaded.revision, 1);
  assert.deepEqual(loaded.snapshot, { money: 40 });
  assert.equal(loaded.events.length, 1);
  assert.deepEqual(loaded.events[0], { revision: 1, type: 'spent', payload: { amount: 10 } });
  assert.deepEqual(loaded.receipts['cmd-1'], result.receipt);
});

test('STORE-001: commit on missing game returns not-found', () => {
  const store = new MemoryGameStore();
  const result = store.commit(
    'missing',
    0,
    { money: 40 },
    [],
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-1', revision: 0, accepted: true },
  );
  assert.deepEqual(result, { ok: false, reason: 'not-found' });
});

test('STORE-001: idempotent retry returns replayed receipt without duplicating events', () => {
  const store = new MemoryGameStore();
  store.create('game-1', { money: 50 });

  const first = store.commit(
    'game-1',
    0,
    { money: 40 },
    [{ revision: 1, type: 'spent', payload: { amount: 10 } }],
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-1', revision: 0, accepted: true },
  );
  const retry = store.commit(
    'game-1',
    0,
    { money: 30 },
    [{ revision: 1, type: 'spent', payload: { amount: 10 } }],
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-1', revision: 0, accepted: true },
  );

  assert.equal(retry.ok, true);
  assert.equal(retry.replayed, true);
  assert.equal(retry.revision, first.revision);
  assert.deepEqual(retry.receipt, first.receipt);

  const loaded = store.load('game-1');
  assert.equal(loaded.revision, 1);
  assert.deepEqual(loaded.snapshot, { money: 40 });
  assert.equal(loaded.events.length, 1);
});

test('STORE-001: receipt-conflict on same commandId with different payloadHash or actorId', () => {
  const store = new MemoryGameStore();
  store.create('game-1', { money: 50 });

  store.commit(
    'game-1',
    0,
    { money: 40 },
    [{ revision: 1, type: 'spent', payload: { amount: 10 } }],
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-1', revision: 0, accepted: true },
  );

  const diffHash = store.commit(
    'game-1',
    1,
    { money: 30 },
    [],
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-2', revision: 1, accepted: true },
  );
  assert.deepEqual(diffHash, { ok: false, reason: 'receipt-conflict', currentRevision: 1 });

  const diffActor = store.commit(
    'game-1',
    1,
    { money: 30 },
    [],
    { commandId: 'cmd-1', actorId: 'p2', payloadHash: 'hash-1', revision: 1, accepted: true },
  );
  assert.deepEqual(diffActor, { ok: false, reason: 'receipt-conflict', currentRevision: 1 });
});

test('STORE-001: stale-revision rejection leaves stored state untouched', () => {
  const store = new MemoryGameStore();
  store.create('game-1', { money: 50 });
  store.commit(
    'game-1',
    0,
    { money: 40 },
    [{ revision: 1, type: 'spent', payload: { amount: 10 } }],
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-1', revision: 0, accepted: true },
  );

  const stale = store.commit(
    'game-1',
    0,
    { money: 0 },
    [{ revision: 1, type: 'bad', payload: {} }],
    { commandId: 'cmd-2', actorId: 'p1', payloadHash: 'hash-2', revision: 0, accepted: true },
  );
  assert.deepEqual(stale, { ok: false, reason: 'stale-revision', currentRevision: 1 });

  const loaded = store.load('game-1');
  assert.equal(loaded.revision, 1);
  assert.deepEqual(loaded.snapshot, { money: 40 });
  assert.equal(loaded.events.length, 1);
  assert.equal(loaded.receipts['cmd-2'], undefined);
});

test('STORE-001: snapshots, events, and receipts are isolated via deep cloning', () => {
  const store = new MemoryGameStore();
  const initial = { nested: { count: 1 } };
  const created = store.create('game-1', initial);
  initial.nested.count = 999;
  created.snapshot.nested.count = 888;

  assert.deepEqual(store.load('game-1').snapshot, { nested: { count: 1 } });

  const next = { nested: { count: 2 } };
  const events = [{ revision: 1, type: 'inc', payload: { by: 1 } }];
  const res = store.commit(
    'game-1',
    0,
    next,
    events,
    { commandId: 'cmd-1', actorId: 'p1', payloadHash: 'hash-1', revision: 0, accepted: true },
  );
  next.nested.count = 777;
  events[0].payload.by = 500;
  res.receipt.error = 'mutated';

  const loaded = store.load('game-1');
  assert.deepEqual(loaded.snapshot, { nested: { count: 2 } });
  assert.deepEqual(loaded.events[0].payload, { by: 1 });
  assert.equal(loaded.receipts['cmd-1'].error, undefined);
});
