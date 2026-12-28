import type {
  LobbyResult,
  LobbyState,
  RoomConfig,
  SeatSession,
} from '../contracts/session.js';

export function createLobby(roomId: string, config: RoomConfig): LobbyState {
  return {
    roomId,
    config: { ...config },
    locked: false,
    seats: [],
  };
}

export function joinSeat(
  state: LobbyState,
  seatId: string,
  accountId: string,
  token: string,
): LobbyResult {
  if (state.locked) {
    return { ok: false, reason: 'lobby is locked' };
  }
  if (!seatId.trim() || !accountId.trim() || !token.trim()) {
    return { ok: false, reason: 'seatId, accountId, and token must be non-empty' };
  }
  if (state.seats.length >= state.config.playerCount) {
    return { ok: false, reason: 'lobby is full' };
  }
  if (state.seats.some((seat) => seat.seatId === seatId)) {
    return { ok: false, reason: `duplicate seatId: ${seatId}` };
  }

  const nextSeat: SeatSession = {
    seatId,
    token,
    accountId,
    ready: false,
  };

  return {
    ok: true,
    state: {
      ...state,
      config: { ...state.config },
      seats: [...state.seats, nextSeat],
    },
  };
}

export function setReady(
  state: LobbyState,
  token: string,
  ready: boolean,
): LobbyResult {
  if (state.locked) {
    return { ok: false, reason: 'lobby is locked' };
  }
  const index = state.seats.findIndex((seat) => seat.token === token);
  if (index === -1) {
    return { ok: false, reason: 'unknown token' };
  }

  const nextSeats = state.seats.map((seat, i) =>
    i === index ? { ...seat, ready } : seat,
  );

  return {
    ok: true,
    state: {
      ...state,
      config: { ...state.config },
      seats: nextSeats,
    },
  };
}

export function startLobby(state: LobbyState): LobbyResult {
  if (state.locked) {
    return { ok: false, reason: 'lobby is already locked' };
  }
  if (state.seats.length < state.config.playerCount) {
    return { ok: false, reason: 'not enough seats filled to start' };
  }
  if (state.seats.some((seat) => !seat.ready)) {
    return { ok: false, reason: 'all seats must be ready to start' };
  }

  return {
    ok: true,
    state: {
      ...state,
      config: { ...state.config },
      locked: true,
      seats: state.seats.map((seat) => ({ ...seat })),
    },
  };
}

export function reclaimSeat(
  state: LobbyState,
  token: string,
): SeatSession | null {
  return state.seats.find((seat) => seat.token === token) ?? null;
}
