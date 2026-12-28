interface FixturePayload {
  readonly room: {
    readonly roomId: string;
    readonly status: string;
    readonly disabledReason: string | null;
  };
  readonly revision: number;
  readonly round: number;
  readonly phase: string;
  readonly step: number;
  readonly orderDisplayMode: string;
  readonly activeActorSeatId: string | null;
  readonly players: readonly {
    readonly seatId: string;
    readonly displayName: string;
    readonly cash: number;
    readonly connectedCities: number;
    readonly roundOrderRank: number;
    readonly plants: readonly { readonly id: number }[];
  }[];
  readonly plantMarket: {
    readonly current: readonly {
      readonly id: number;
      readonly output: number;
      readonly consumption: number;
      readonly discounted?: boolean;
    }[];
  };
  readonly resourceMarket: readonly {
    readonly resource: string;
    readonly price: number;
    readonly occupied: number;
    readonly capacity: number;
  }[];
  readonly pendingTransitions: readonly { readonly label: string }[];
  readonly legalActions: readonly {
    readonly type: string;
    readonly label: string;
    readonly description: string;
  }[];
  readonly history: readonly { readonly summary: string }[];
  readonly result:
    | readonly {
        readonly rank: number;
        readonly seatIds: readonly string[];
        readonly poweredCities: number;
        readonly remainingCash: number;
      }[]
    | null;
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

function render(view: FixturePayload): void {
  el('room-badge').textContent = `Room: ${view.room.roomId} (${view.room.status})`;
  el('phase-badge').textContent = `Phase: ${view.phase}`;
  el('step-badge').textContent = `Step: ${view.step}`;
  el('revision-badge').textContent = `Rev: ${view.revision}`;
  el('order-mode-badge').textContent = `Order: ${view.orderDisplayMode}`;

  const disabledBanner = el('disabled-banner');
  if (view.room.disabledReason) {
    disabledBanner.textContent = view.room.disabledReason;
    disabledBanner.hidden = false;
  } else {
    disabledBanner.hidden = true;
  }

  const transitionBanner = el('transition-banner');
  if (view.pendingTransitions.length > 0) {
    transitionBanner.textContent = view.pendingTransitions.map(t => t.label).join(' • ');
    transitionBanner.hidden = false;
  } else {
    transitionBanner.hidden = true;
  }

  const playersList = el('players-list');
  playersList.innerHTML = '';
  for (const player of view.players) {
    const row = document.createElement('div');
    row.className = `player-row${player.seatId === view.activeActorSeatId ? ' active' : ''}`;
    const plantIds = player.plants.map(p => `#${p.id}`).join(', ') || 'none';
    const title = document.createElement('strong');
    title.textContent = `#${player.roundOrderRank} ${player.displayName}`;
    const details = document.createElement('span');
    details.textContent = `Cash: ${player.cash} • Cities: ${player.connectedCities} • Plants: ${plantIds}`;
    row.appendChild(title);
    row.appendChild(document.createElement('br'));
    row.appendChild(details);
    playersList.appendChild(row);
  }

  const plantMarket = el('plant-market');
  plantMarket.innerHTML = '';
  if (view.plantMarket.current.length === 0) {
    plantMarket.innerHTML = '<p class="muted">No plants in market for this fixture.</p>';
  } else {
    for (const plant of view.plantMarket.current) {
      const box = document.createElement('div');
      box.className = 'item-box';
      const discount = plant.discounted ? ' (discounted)' : '';
      box.textContent = `Plant #${plant.id}${discount} — uses ${plant.consumption}, powers ${plant.output}`;
      plantMarket.appendChild(box);
    }
  }

  const resourceMarket = el('resource-market');
  resourceMarket.innerHTML = '';
  if (view.resourceMarket.length === 0) {
    resourceMarket.innerHTML = '<p class="muted">No resource slots in this fixture.</p>';
  } else {
    for (const slot of view.resourceMarket) {
      const box = document.createElement('div');
      box.className = 'item-box';
      box.textContent = `${slot.resource}: ${slot.occupied}/${slot.capacity} @ ${slot.price} Elektro`;
      resourceMarket.appendChild(box);
    }
  }

  const summary = el('decision-summary');
  const actionsContainer = el('legal-actions');
  actionsContainer.innerHTML = '';
  if (view.legalActions.length === 0) {
    summary.textContent = view.result
      ? 'Game finished. See final rankings below.'
      : 'No actions available for this viewer in the current state.';
  } else {
    summary.textContent = `Round ${view.round} — waiting on ${view.activeActorSeatId ?? 'players'}.`;
    for (const action of view.legalActions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'action-button';
      const labelEl = document.createElement('strong');
      labelEl.textContent = action.label;
      const descEl = document.createElement('span');
      descEl.className = 'muted';
      descEl.textContent = action.description;
      button.appendChild(labelEl);
      button.appendChild(document.createElement('br'));
      button.appendChild(descEl);
      button.addEventListener('click', () => {
        summary.textContent = `Draft preview only: "${action.type}" is wired in PR 5/6.`;
      });
      actionsContainer.appendChild(button);
    }
  }

  const resultPanel = el('result-panel');
  resultPanel.innerHTML = '';
  if (view.result && view.result.length > 0) {
    resultPanel.hidden = false;
    for (const group of view.result) {
      const box = document.createElement('div');
      box.className = 'item-box';
      box.textContent = `Rank #${group.rank}: ${group.seatIds.join(', ')} — ${group.poweredCities} powered, ${group.remainingCash} Elektro`;
      resultPanel.appendChild(box);
    }
  } else {
    resultPanel.hidden = true;
  }

  const historyList = el('history-list');
  historyList.innerHTML = '';
  for (const entry of view.history) {
    const li = document.createElement('li');
    li.textContent = entry.summary;
    historyList.appendChild(li);
  }
}

let activeLoadSeq = 0;
let activeLoadController: AbortController | null = null;

async function loadFixture(name: string): Promise<void> {
  const seq = ++activeLoadSeq;
  activeLoadController?.abort();
  const controller = new AbortController();
  activeLoadController = controller;

  try {
    const response = await fetch(`/api/fixtures/${encodeURIComponent(name)}`, {
      signal: controller.signal,
    });
    if (seq !== activeLoadSeq) return;
    if (!response.ok) {
      el('decision-summary').textContent = `Failed to load fixture "${name}" (${response.status}).`;
      return;
    }
    const view = (await response.json()) as FixturePayload;
    if (seq !== activeLoadSeq) return;
    render(view);
  } catch (error) {
    if (seq !== activeLoadSeq || (error instanceof DOMException && error.name === 'AbortError')) return;
    el('decision-summary').textContent = `Network error while loading fixture "${name}".`;
  }
}

const select = el<HTMLSelectElement>('fixture-select');
select.addEventListener('change', () => {
  void loadFixture(select.value);
});
void loadFixture(select.value);
