export interface RoomConfig {
  readonly edition: 'recharged';
  readonly map: 'germany' | 'usa';
  readonly playerCount: 2 | 3 | 4 | 5 | 6;
  readonly startingCityOption: boolean;
  readonly engineVersion: string;
}

export interface SeatSession {
  readonly seatId: string;
  readonly token: string;
  readonly accountId: string;
  readonly ready: boolean;
}

export interface LobbyState {
  readonly roomId: string;
  readonly config: RoomConfig;
  readonly locked: boolean;
  readonly seats: readonly SeatSession[];
}

export type LobbyResult =
  | { readonly ok: true; readonly state: LobbyState }
  | { readonly ok: false; readonly reason: string };
