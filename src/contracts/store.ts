export interface StoredEvent {
  readonly revision: number;
  readonly type: string;
  readonly payload: unknown;
}

export interface CommandReceipt {
  readonly commandId: string;
  readonly actorId: string;
  readonly payloadHash: string;
  readonly revision: number;
  readonly accepted: boolean;
  readonly error?: string;
}

export interface GameRecord<TSnapshot = unknown> {
  readonly gameId: string;
  readonly revision: number;
  readonly snapshot: TSnapshot;
  readonly events: readonly StoredEvent[];
  readonly receipts: Readonly<Record<string, CommandReceipt>>;
}

export type CommitResult =
  | {
      readonly ok: true;
      readonly revision: number;
      readonly receipt: CommandReceipt;
      readonly replayed: boolean;
    }
  | {
      readonly ok: false;
      readonly reason: 'not-found' | 'stale-revision' | 'receipt-conflict';
      readonly currentRevision?: number;
    };

export interface GameStore<TSnapshot = unknown> {
  create(gameId: string, initialSnapshot: TSnapshot): GameRecord<TSnapshot>;
  load(gameId: string): GameRecord<TSnapshot> | null;
  commit(
    gameId: string,
    expectedRevision: number,
    newSnapshot: TSnapshot,
    events: readonly StoredEvent[],
    receipt: CommandReceipt,
  ): CommitResult;
}
