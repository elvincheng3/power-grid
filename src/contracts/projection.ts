export interface Viewer {
  readonly role: 'player' | 'spectator';
  readonly playerId?: string;
}

export interface InternalPlayerState {
  readonly id: string;
  readonly cash: number;
  readonly cities: readonly string[];
  readonly plants: readonly number[];
}

export interface InternalGameSnapshot {
  readonly gameId: string;
  readonly revision: number;
  readonly round: number;
  readonly phase: string;
  readonly step: 1 | 2 | 3;
  readonly marketCurrent: readonly number[];
  readonly marketFuture: readonly number[];
  readonly discountPlantNumber: number | null;
  readonly deck: readonly number[];
  readonly hiddenRemoved: readonly number[];
  readonly seed: string;
  readonly players: readonly InternalPlayerState[];
}

export interface ProjectedView {
  readonly gameId: string;
  readonly revision: number;
  readonly round: number;
  readonly phase: string;
  readonly step: 1 | 2 | 3;
  readonly marketCurrent: readonly number[];
  readonly marketFuture: readonly number[];
  readonly discountPlantNumber: number | null;
  readonly deckCount: number;
  readonly players: readonly {
    readonly id: string;
    readonly cash: number;
    readonly cities: readonly string[];
    readonly plants: readonly number[];
  }[];
}
