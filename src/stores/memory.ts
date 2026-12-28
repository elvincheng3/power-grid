import type {
  CommandReceipt,
  CommitResult,
  GameRecord,
  GameStore,
  StoredEvent,
} from '../contracts/store.js';

export class MemoryGameStore<TSnapshot = unknown> implements GameStore<TSnapshot> {
  private readonly records = new Map<string, GameRecord<TSnapshot>>();

  create(gameId: string, initialSnapshot: TSnapshot): GameRecord<TSnapshot> {
    if (!gameId) {
      throw new RangeError('gameId must be a non-empty string');
    }
    if (this.records.has(gameId)) {
      throw new RangeError(`Game already exists: ${gameId}`);
    }

    const record: GameRecord<TSnapshot> = {
      gameId,
      revision: 0,
      snapshot: structuredClone(initialSnapshot),
      events: [],
      receipts: {},
    };
    this.records.set(gameId, record);
    return structuredClone(record);
  }

  load(gameId: string): GameRecord<TSnapshot> | null {
    const record = this.records.get(gameId);
    if (!record) {
      return null;
    }
    return structuredClone(record);
  }

  commit(
    gameId: string,
    expectedRevision: number,
    newSnapshot: TSnapshot,
    events: readonly StoredEvent[],
    receipt: CommandReceipt,
  ): CommitResult {
    const record = this.records.get(gameId);
    if (!record) {
      return { ok: false, reason: 'not-found' };
    }

    const existing = record.receipts[receipt.commandId];
    if (existing !== undefined) {
      if (
        existing.actorId === receipt.actorId &&
        existing.payloadHash === receipt.payloadHash
      ) {
        return {
          ok: true,
          revision: existing.revision,
          receipt: structuredClone(existing),
          replayed: true,
        };
      }
      return {
        ok: false,
        reason: 'receipt-conflict',
        currentRevision: record.revision,
      };
    }

    if (expectedRevision !== record.revision) {
      return {
        ok: false,
        reason: 'stale-revision',
        currentRevision: record.revision,
      };
    }

    const nextRevision = expectedRevision + 1;
    const storedReceipt: CommandReceipt = {
      ...structuredClone(receipt),
      revision: nextRevision,
    };
    const nextRecord: GameRecord<TSnapshot> = {
      gameId: record.gameId,
      revision: nextRevision,
      snapshot: structuredClone(newSnapshot),
      events: [...record.events, ...structuredClone(events)],
      receipts: {
        ...record.receipts,
        [storedReceipt.commandId]: storedReceipt,
      },
    };
    this.records.set(gameId, nextRecord);

    return {
      ok: true,
      revision: nextRevision,
      receipt: structuredClone(storedReceipt),
      replayed: false,
    };
  }
}
