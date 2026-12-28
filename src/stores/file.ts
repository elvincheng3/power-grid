import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type {
  CommandReceipt,
  CommitResult,
  GameRecord,
  GameStore,
  StoredEvent,
} from '../contracts/store.js';

/**
 * Durable single-file JSON store implementing GameStore<TSnapshot>.
 * Uses write-to-temp + atomic rename so a crash during write cannot
 * corrupt the last committed snapshot. Suitable for local development
 * and persistent-disk single-instance hosts with zero runtime deps.
 */
export class FileGameStore<TSnapshot = unknown> implements GameStore<TSnapshot> {
  private readonly filePath: string;
  private readonly records = new Map<string, GameRecord<TSnapshot>>();

  constructor(filePath: string) {
    if (typeof filePath !== 'string' || filePath.length === 0) {
      throw new RangeError('filePath must be a non-empty string');
    }
    this.filePath = filePath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!existsSync(this.filePath)) {
      return;
    }
    const raw = readFileSync(this.filePath, 'utf8');
    if (raw.trim().length === 0) {
      return;
    }
    const parsed = JSON.parse(raw) as Record<string, GameRecord<TSnapshot>>;
    for (const [gameId, record] of Object.entries(parsed)) {
      this.records.set(gameId, structuredClone(record));
    }
  }

  private persist(): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const data: Record<string, GameRecord<TSnapshot>> = {};
    for (const [gameId, record] of this.records.entries()) {
      data[gameId] = record;
    }
    const tempPath = `${this.filePath}.tmp`;
    writeFileSync(tempPath, JSON.stringify(data), 'utf8');
    renameSync(tempPath, this.filePath);
  }

  create(gameId: string, initialSnapshot: TSnapshot): GameRecord<TSnapshot> {
    if (typeof gameId !== 'string' || gameId.length === 0) {
      throw new RangeError('gameId must be a non-empty string');
    }
    if (this.records.has(gameId)) {
      throw new RangeError(`game already exists: ${gameId}`);
    }
    const record: GameRecord<TSnapshot> = {
      gameId,
      revision: 0,
      snapshot: structuredClone(initialSnapshot),
      events: [],
      receipts: {},
    };
    this.records.set(gameId, record);
    this.persist();
    return structuredClone(record);
  }

  load(gameId: string): GameRecord<TSnapshot> | null {
    const record = this.records.get(gameId);
    return record ? structuredClone(record) : null;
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
      if (existing.actorId === receipt.actorId && existing.payloadHash === receipt.payloadHash) {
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
      events: [...structuredClone(record.events), ...structuredClone(events)],
      receipts: {
        ...structuredClone(record.receipts),
        [receipt.commandId]: storedReceipt,
      },
    };
    this.records.set(gameId, nextRecord);
    this.persist();
    return {
      ok: true,
      revision: nextRevision,
      receipt: structuredClone(storedReceipt),
      replayed: false,
    };
  }
}
