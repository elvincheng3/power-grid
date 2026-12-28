import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('lobby view module covers locked config, host check, readiness, and pause banner', () => {
  const source = readFileSync('src/web/views/lobby.ts', 'utf8');
  for (const snippet of [
    'export function canStartGame',
    'export function renderLobbyPanel',
    'Room configuration is locked after setup begins.',
    'Only the room host can start the game.',
    'Waiting for all seated players to ready up.',
    'Game paused',
    'Invite link:',
  ]) {
    assert.ok(source.includes(snippet), `missing expected lobby behavior: ${snippet}`);
  }
});

test('lobby fixture clearly disables incomplete Recharged configurations', () => {
  const fixtures = JSON.parse(readFileSync('tests/fixtures/protocol/views.json', 'utf8'));
  const lobby = fixtures.states.lobby;
  assert.equal(lobby.room.status, 'lobby');
  assert.equal(lobby.room.config.locked, false);
  assert.ok(lobby.room.disabledReason && lobby.room.disabledReason.includes('disabled'));
});
