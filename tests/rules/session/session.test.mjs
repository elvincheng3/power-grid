import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createLobby,
  joinSeat,
  reclaimSeat,
  setReady,
  startLobby,
} from '../../../dist/engine/session.js';

const baseConfig = {
  edition: 'recharged',
  map: 'germany',
  playerCount: 2,
  startingCityOption: false,
  engineVersion: '0.0.1',
};

test('SESSION-001: createLobby initializes unlocked empty lobby without mutating config', () => {
  const config = { ...baseConfig };
  const lobby = createLobby('room-1', config);
  config.map = 'usa';

  assert.equal(lobby.roomId, 'room-1');
  assert.equal(lobby.locked, false);
  assert.deepEqual(lobby.seats, []);
  assert.equal(lobby.config.map, 'germany');
});

test('SESSION-001: joinSeat adds seats and rejects duplicate, full, and empty IDs/token', () => {
  const lobby = createLobby('room-2', baseConfig);

  const emptySeat = joinSeat(lobby, '', 'acc-1', 'tok-1');
  assert.equal(emptySeat.ok, false);
  const emptyAcc = joinSeat(lobby, 's1', '   ', 'tok-1');
  assert.equal(emptyAcc.ok, false);
  const emptyTok = joinSeat(lobby, 's1', 'acc-1', '');
  assert.equal(emptyTok.ok, false);

  const j1 = joinSeat(lobby, 's1', 'acc-1', 'tok-1');
  assert.equal(j1.ok, true);
  assert.equal(lobby.seats.length, 0);

  const dup = joinSeat(j1.state, 's1', 'acc-2', 'tok-2');
  assert.equal(dup.ok, false);

  const j2 = joinSeat(j1.state, 's2', 'acc-2', 'tok-2');
  assert.equal(j2.ok, true);
  assert.equal(j2.state.seats.length, 2);

  const full = joinSeat(j2.state, 's3', 'acc-3', 'tok-3');
  assert.equal(full.ok, false);
});

test('SESSION-001: setReady toggles readiness by token and rejects unknown token', () => {
  let state = createLobby('room-3', baseConfig);
  const j1 = joinSeat(state, 's1', 'acc-1', 'tok-1');
  assert.equal(j1.ok, true);
  state = j1.state;

  const unknown = setReady(state, 'missing', true);
  assert.equal(unknown.ok, false);

  const r1 = setReady(state, 'tok-1', true);
  assert.equal(r1.ok, true);
  assert.equal(r1.state.seats[0].ready, true);
  assert.equal(state.seats[0].ready, false);

  const r2 = setReady(r1.state, 'tok-1', false);
  assert.equal(r2.ok, true);
  assert.equal(r2.state.seats[0].ready, false);
});

test('SESSION-001: startLobby enforces playerCount and readiness, then locks lobby', () => {
  let state = createLobby('room-4', baseConfig);
  const j1 = joinSeat(state, 's1', 'acc-1', 'tok-1');
  assert.equal(j1.ok, true);
  state = j1.state;

  const underfilled = startLobby(state);
  assert.equal(underfilled.ok, false);

  const j2 = joinSeat(state, 's2', 'acc-2', 'tok-2');
  assert.equal(j2.ok, true);
  state = j2.state;

  const unready = startLobby(state);
  assert.equal(unready.ok, false);

  const r1 = setReady(state, 'tok-1', true);
  assert.equal(r1.ok, true);
  const stillUnready = startLobby(r1.state);
  assert.equal(stillUnready.ok, false);

  const r2 = setReady(r1.state, 'tok-2', true);
  assert.equal(r2.ok, true);

  const started = startLobby(r2.state);
  assert.equal(started.ok, true);
  assert.equal(started.state.locked, true);
  assert.equal(r2.state.locked, false);

  assert.equal(startLobby(started.state).ok, false);
  assert.equal(joinSeat(started.state, 's3', 'acc-3', 'tok-3').ok, false);
  assert.equal(setReady(started.state, 'tok-1', false).ok, false);
});

test('SESSION-001: reclaimSeat returns matching seat session or null', () => {
  let state = createLobby('room-5', baseConfig);
  const j1 = joinSeat(state, 's1', 'acc-1', 'tok-1');
  assert.equal(j1.ok, true);
  state = j1.state;

  const found = reclaimSeat(state, 'tok-1');
  assert.deepEqual(found, {
    seatId: 's1',
    token: 'tok-1',
    accountId: 'acc-1',
    ready: false,
  });
  assert.equal(reclaimSeat(state, 'tok-missing'), null);
});
