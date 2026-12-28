export interface LobbyViewInput {
  readonly room: {
    readonly roomId: string;
    readonly status: string;
    readonly config: {
      readonly edition: string;
      readonly mapId: string;
      readonly playerCount: number;
      readonly options: {
        readonly startingCityOption: boolean;
        readonly trustVariant: boolean;
      };
      readonly engineVersion: string;
      readonly contentVersion: string;
      readonly locked: boolean;
    };
    readonly connectedSeats: readonly string[];
    readonly readySeats: readonly string[];
    readonly hostSeatId: string;
    readonly disabledReason: string | null;
  };
  readonly viewerSeatId: string | null;
  readonly players: readonly {
    readonly seatId: string;
    readonly displayName: string;
    readonly role: string;
    readonly connected: boolean;
  }[];
}

export function canStartGame(input: LobbyViewInput): { allowed: boolean; reason: string | null } {
  if (input.room.config.locked || input.room.status !== 'lobby') {
    return { allowed: false, reason: 'Room configuration is locked after setup begins.' };
  }
  if (input.viewerSeatId !== input.room.hostSeatId) {
    return { allowed: false, reason: 'Only the room host can start the game.' };
  }
  if (input.room.disabledReason) {
    return { allowed: false, reason: input.room.disabledReason };
  }
  const allReady = input.players.every(p => input.room.readySeats.includes(p.seatId));
  if (!allReady) {
    return { allowed: false, reason: 'Waiting for all seated players to ready up.' };
  }
  return { allowed: true, reason: null };
}

export function renderLobbyPanel(container: HTMLElement, input: LobbyViewInput): void {
  const { room, players, viewerSeatId } = input;
  const startState = canStartGame(input);

  container.innerHTML = '';

  const card = document.createElement('div');
  card.className = 'stack';
  card.setAttribute('data-panel', 'lobby');

  const configList = document.createElement('div');
  configList.className = 'item-box';
  configList.innerHTML = [
    `<strong>${room.config.edition}</strong> (${room.config.locked ? 'Locked' : 'Editable'})`,
    `Map: <code>${room.config.mapId}</code> • Players: ${room.config.playerCount}`,
    `Engine: <code>${room.config.engineVersion}</code> • Content: <code>${room.config.contentVersion}</code>`,
    `Options: starting-city=${room.config.options.startingCityOption ? 'on' : 'off'}, trust=${room.config.options.trustVariant ? 'on' : 'off'}`,
  ].join('<br />');
  card.appendChild(configList);

  if (room.status === 'paused') {
    const pauseBanner = document.createElement('div');
    pauseBanner.className = 'item-box';
    pauseBanner.setAttribute('role', 'status');
    pauseBanner.textContent = 'Game paused — waiting for disconnected seat(s) to reclaim.';
    card.appendChild(pauseBanner);
  }

  const seatsBox = document.createElement('div');
  seatsBox.className = 'stack';
  for (const player of players) {
    const isConnected = room.connectedSeats.includes(player.seatId);
    const isReady = room.readySeats.includes(player.seatId);
    const isHost = player.seatId === room.hostSeatId;
    const row = document.createElement('div');
    row.className = 'item-box';
    row.textContent = `${player.displayName}${isHost ? ' (Host)' : ''} — ${isConnected ? 'Connected' : 'Disconnected'} • ${isReady ? 'Ready' : 'Not ready'}`;
    seatsBox.appendChild(row);
  }
  card.appendChild(seatsBox);

  const invite = document.createElement('div');
  invite.className = 'item-box';
  invite.textContent = `Invite link: ?room=${room.roomId}`;
  card.appendChild(invite);

  const readyBtn = document.createElement('button');
  readyBtn.type = 'button';
  readyBtn.className = 'action-button';
  const viewerReady = viewerSeatId ? room.readySeats.includes(viewerSeatId) : false;
  readyBtn.textContent = viewerReady ? 'Cancel readiness' : 'Ready up';
  readyBtn.disabled = !viewerSeatId || room.config.locked;
  card.appendChild(readyBtn);

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'action-button';
  startBtn.textContent = 'Start game';
  startBtn.disabled = !startState.allowed;
  if (startState.reason) {
    startBtn.title = startState.reason;
  }
  card.appendChild(startBtn);

  if (startState.reason) {
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = startState.reason;
    card.appendChild(note);
  }

  container.appendChild(card);
}
