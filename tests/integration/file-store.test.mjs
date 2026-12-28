import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { FileGameStore } from '../../dist/stores/file.js';

function withTempFile(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'pwg-store-'));
  try {
    fn(join(dir, 'games.json'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('FILE-STORE-001: persists created games and committed revisions across restarts', () => {
  withTempFile((filePath) => {
    const store1 = new FileGameStore(filePath);
    assert.equal(store1.load('g1'), null);
    const created = store1.create('g1', { round: 1 });
    assert.equal(created.revision, 0);

    const committed = store1.commit(
      'g1',
      0,
      { round: 2 },
      [{ revision: 1, type: 'advance', payload: { round: 2 } }],
      { commandId: 'c1', actorId: 'p1', payloadHash: 'h1', revision: 0, accepted: true },
    );
    assert.equal(committed.ok, true);
    assert.equal(committed.revision, 1);

    // Reopen fresh instance simulating process restart.
    const store2 = new FileGameStore(filePath);
    const reloaded = store2.load('g1');
    assert.ok(reloaded !== null);
    assert.equal(reloaded.revision, 1);
    assert.deepEqual(reloaded.snapshot, { round: 2 });
    assert.equal(reloaded.events.length, 1);

    // Idempotent retry works after restart.
    const replayed = store2.commit(
      'g1',
      0,
      { round: 99 },
      [],
      { commandId: 'c1', actorId: 'p1', payloadHash: 'h1', revision: 0, accepted: true },
    );
    assert.equal(replayed.ok, true);
    assert.equal(replayed.replayed, true);
    assert.equal(replayed.revision, 1);
  });
});

test('FILE-STORE-001: rejects stale revision, receipt conflict, and duplicate create', () => {
  withTempFile((filePath) => {
    const store = new FileGameStore(filePath);
    store.create('g1', { v: 0 });
    assert.throws(() => store.create('g1', { v: 1 }), RangeError);
    assert.equal(
      store.commit('missing', 0, {}, [], {
        commandId: 'c0',
        actorId: 'p1',
        payloadHash: 'h0',
        revision: 0,
        accepted: true,
      }).reason,
      'not-found',
    );
    const stale = store.commit('g1', 5, { v: 1 }, [], {
      commandId: 'c1',
      actorId: 'p1',
      payloadHash: 'h1',
      revision: 0,
      accepted: true,
    });
    assert.deepEqual(stale, { ok: false, reason: 'stale-revision', currentRevision: 0 });

    store.commit('g1', 0, { v: 1 }, [], {
      commandId: 'c2',
      actorId: 'p1',
      payloadHash: 'h2',
      revision: 0,
      accepted: true,
    });
    const conflict = store.commit('g1', 1, { v: 2 }, [], {
      commandId: 'c2',
      actorId: 'p1',
      payloadHash: 'DIFFERENT',
      revision: 1,
      accepted: true,
    });
    assert.deepEqual(conflict, { ok: false, reason: 'receipt-conflict', currentRevision: 1 });
  });
});
