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
    readonly plants: readonly {
      readonly id: number;
      readonly resourceTypes?: readonly string[];
      readonly output?: number;
      readonly storedFuel?: Readonly<Record<string, number>>;
    }[];
  }[];
  readonly plantMarket: {
    readonly current: readonly {
      readonly id: number;
      readonly resourceTypes?: readonly string[];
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

function fuelClass(resourceTypes: readonly string[] = []): string {
  if (resourceTypes.length === 0) return 'fuel-eco';
  if (resourceTypes.length > 1) return 'fuel-hybrid';
  switch (resourceTypes[0]) {
    case 'coal':
      return 'fuel-coal';
    case 'oil':
      return 'fuel-oil';
    case 'garbage':
      return 'fuel-garbage';
    case 'uranium':
      return 'fuel-uranium';
    default:
      return 'fuel-eco';
  }
}

function fuelLabel(resourceTypes: readonly string[] = []): string {
  if (resourceTypes.length === 0) return 'Eco';
  return resourceTypes.join(' / ');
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
  view.players.forEach((player, idx) => {
    const row = document.createElement('div');
    row.className = `player-row${player.seatId === view.activeActorSeatId ? ' active' : ''}`;
    row.setAttribute('data-seat', String(idx));

    const head = document.createElement('div');
    head.className = 'player-head';
    const nameEl = document.createElement('strong');
    nameEl.textContent = `#${player.roundOrderRank} ${player.displayName}`;
    head.appendChild(nameEl);
    if (player.seatId === view.activeActorSeatId) {
      const turnBadge = document.createElement('span');
      turnBadge.className = 'badge';
      turnBadge.textContent = 'Turn';
      head.appendChild(turnBadge);
    }
    row.appendChild(head);

    const stats = document.createElement('div');
    stats.className = 'player-stats';
    const cashPill = document.createElement('span');
    cashPill.className = 'stat-pill';
    cashPill.textContent = `💰 ${player.cash} E`;
    const cityPill = document.createElement('span');
    cityPill.className = 'stat-pill';
    cityPill.textContent = `🏠 ${player.connectedCities}`;
    stats.appendChild(cashPill);
    stats.appendChild(cityPill);
    row.appendChild(stats);

    const plantsWrap = document.createElement('div');
    plantsWrap.className = 'player-plants';
    if (player.plants.length === 0) {
      const none = document.createElement('span');
      none.className = 'muted';
      none.textContent = 'No plants';
      plantsWrap.appendChild(none);
    } else {
      for (const plant of player.plants) {
        const chip = document.createElement('span');
        chip.className = 'mini-plant';
        const fuelSum = plant.storedFuel
          ? Object.values(plant.storedFuel).reduce((a, b) => a + b, 0)
          : 0;
        chip.textContent = `#${plant.id} • ${fuelSum} fuel`;
        plantsWrap.appendChild(chip);
      }
    }
    row.appendChild(plantsWrap);
    playersList.appendChild(row);
  });

  const plantMarket = el('plant-market');
  plantMarket.innerHTML = '';
  plantMarket.className = 'plant-grid';
  if (view.plantMarket.current.length === 0) {
    plantMarket.className = 'stack';
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'No plants in market for this fixture.';
    plantMarket.appendChild(empty);
  } else {
    for (const plant of view.plantMarket.current) {
      const card = document.createElement('div');
      card.className = `plant-card${plant.discounted ? ' discounted' : ''}`;

      const top = document.createElement('div');
      top.className = 'plant-card-top';
      const num = document.createElement('span');
      num.textContent = `${plant.id}`;
      top.appendChild(num);
      if (plant.discounted) {
        const tag = document.createElement('span');
        tag.className = 'plant-discount-tag';
        tag.textContent = '$1';
        top.appendChild(tag);
      }

      const fuelBand = document.createElement('div');
      fuelBand.className = `plant-card-fuel ${fuelClass(plant.resourceTypes)}`;
      fuelBand.textContent = fuelLabel(plant.resourceTypes);

      const bottom = document.createElement('div');
      bottom.className = 'plant-card-bottom';
      const use = document.createElement('span');
      use.textContent = `🔥 ${plant.consumption}`;
      const power = document.createElement('span');
      power.textContent = `⚡ ${plant.output}`;
      bottom.appendChild(use);
      bottom.appendChild(power);

      card.appendChild(top);
      card.appendChild(fuelBand);
      card.appendChild(bottom);
      plantMarket.appendChild(card);
    }
  }

  const resourceMarket = el('resource-market');
  resourceMarket.innerHTML = '';
  resourceMarket.className = 'resource-grid';
  if (view.resourceMarket.length === 0) {
    resourceMarket.className = 'stack';
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'No resource slots in this fixture.';
    resourceMarket.appendChild(empty);
  } else {
    for (const slot of view.resourceMarket) {
      const tile = document.createElement('div');
      tile.className = `res-tile res-${slot.resource}`;

      const head = document.createElement('div');
      head.className = 'res-head';
      const name = document.createElement('span');
      name.textContent = slot.resource;
      const price = document.createElement('span');
      price.textContent = `$${slot.price}`;
      head.appendChild(name);
      head.appendChild(price);

      const pips = document.createElement('div');
      pips.className = 'res-pips';
      for (let i = 0; i < slot.capacity; i++) {
        const pip = document.createElement('span');
        pip.className = `res-pip${i < slot.occupied ? ' filled' : ''}`;
        pips.appendChild(pip);
      }

      const count = document.createElement('span');
      count.className = 'res-count';
      count.textContent = `${slot.occupied}/${slot.capacity} stocked`;

      tile.appendChild(head);
      tile.appendChild(pips);
      tile.appendChild(count);
      resourceMarket.appendChild(tile);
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

interface DemoState {
  revision: number;
  round: number;
  phase: 'auctions' | 'resources' | 'construction' | 'bureaucracy' | 'finished';
  activeIdx: number;
  players: {
    seatId: string;
    displayName: string;
    cash: number;
    connectedCities: number;
    roundOrderRank: number;
    plants: {
      id: number;
      resourceTypes: string[];
      consumption: number;
      output: number;
      storedFuel: Record<string, number>;
    }[];
  }[];
  plants: {
    id: number;
    resourceTypes: string[];
    consumption: number;
    output: number;
    discounted?: boolean;
  }[];
  resources: {
    resource: string;
    price: number;
    occupied: number;
    capacity: number;
  }[];
  history: { summary: string }[];
}

function createDemoState(): DemoState {
  return {
    revision: 1,
    round: 1,
    phase: 'auctions',
    activeIdx: 0,
    players: [
      { seatId: 'seat-1', displayName: 'Alice', cash: 50, connectedCities: 1, roundOrderRank: 1, plants: [] },
      { seatId: 'seat-2', displayName: 'Bob', cash: 50, connectedCities: 1, roundOrderRank: 2, plants: [] },
    ],
    plants: [
      { id: 3, resourceTypes: ['oil'], consumption: 2, output: 1, discounted: true },
      { id: 4, resourceTypes: ['coal'], consumption: 2, output: 1 },
      { id: 5, resourceTypes: ['coal', 'oil'], consumption: 2, output: 1 },
      { id: 6, resourceTypes: ['garbage'], consumption: 1, output: 1 },
    ],
    resources: [
      { resource: 'coal', price: 1, occupied: 3, capacity: 3 },
      { resource: 'coal', price: 2, occupied: 3, capacity: 3 },
      { resource: 'oil', price: 3, occupied: 3, capacity: 3 },
      { resource: 'oil', price: 4, occupied: 3, capacity: 3 },
      { resource: 'garbage', price: 6, occupied: 2, capacity: 3 },
      { resource: 'uranium', price: 14, occupied: 1, capacity: 1 },
    ],
    history: [{ summary: 'Demo game started — Alice and Bob each begin with 50 E and 1 city.' }],
  };
}

let demoState: DemoState = createDemoState();

function renderDemo(): void {
  const active = demoState.players[demoState.activeIdx] ?? demoState.players[0]!;
  const view: FixturePayload = {
    room: {
      roomId: 'local-demo',
      status: demoState.phase === 'finished' ? 'finished' : 'active',
      disabledReason: 'Interactive synthetic local demo — not full verified Power Grid: Recharged rules.',
    },
    revision: demoState.revision,
    round: demoState.round,
    phase: demoState.phase,
    step: demoState.round >= 3 ? 2 : 1,
    orderDisplayMode: demoState.phase === 'resources' || demoState.phase === 'construction' ? 'reverse_round_order' : 'round_order',
    activeActorSeatId: demoState.phase === 'finished' ? null : active.seatId,
    players: demoState.players,
    plantMarket: { current: demoState.plants },
    resourceMarket: demoState.resources,
    pendingTransitions: demoState.round === 2 && demoState.phase === 'auctions'
      ? [{ label: 'Demo Step 2 starts next round' }]
      : [],
    legalActions: [],
    history: demoState.history,
    result: demoState.phase === 'finished'
      ? [...demoState.players]
          .sort((a, b) => b.connectedCities - a.connectedCities || b.cash - a.cash)
          .map((p, i) => ({
            rank: i + 1,
            seatIds: [p.seatId],
            poweredCities: p.connectedCities,
            remainingCash: p.cash,
          }))
      : null,
  };

  render(view);

  const summary = el('decision-summary');
  const actionsContainer = el('legal-actions');
  actionsContainer.innerHTML = '';

  const addBtn = (label: string, desc: string, onClick: () => void, disabled = false): void => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'action-button';
    btn.disabled = disabled;
    const titleEl = document.createElement('strong');
    titleEl.textContent = label;
    const descEl = document.createElement('span');
    descEl.className = 'muted';
    descEl.textContent = desc;
    btn.appendChild(titleEl);
    btn.appendChild(document.createElement('br'));
    btn.appendChild(descEl);
    btn.addEventListener('click', onClick);
    actionsContainer.appendChild(btn);
  };

  const log = (msg: string): void => {
    demoState.history.unshift({ summary: msg });
    demoState.revision += 1;
  };

  const advanceTurn = (nextPhase: DemoState['phase']): void => {
    if (demoState.activeIdx < demoState.players.length - 1) {
      demoState.activeIdx += 1;
    } else {
      demoState.activeIdx = 0;
      demoState.phase = nextPhase;
    }
    renderDemo();
  };

  if (demoState.phase === 'auctions') {
    summary.textContent = `Round ${demoState.round} Auctions — ${active.displayName}'s turn (${active.cash} E).`;
    for (const plant of demoState.plants) {
      const price = plant.discounted ? 1 : plant.id;
      addBtn(
        `Buy Plant #${plant.id} (${price} E)`,
        `${fuelLabel(plant.resourceTypes)} • uses ${plant.consumption}, powers ${plant.output}`,
        () => {
          active.cash -= price;
          active.plants.push({ ...plant, storedFuel: { coal: 0, oil: 0, garbage: 0, uranium: 0 } });
          demoState.plants = demoState.plants.filter(p => p.id !== plant.id);
          demoState.plants.push({
            id: Math.min(50, plant.id + 7),
            resourceTypes: plant.id % 2 === 0 ? ['coal'] : ['oil'],
            consumption: 2,
            output: Math.min(6, plant.output + 1),
          });
          demoState.plants.sort((a, b) => a.id - b.id);
          log(`${active.displayName} bought Plant #${plant.id} for ${price} E.`);
          advanceTurn('resources');
        },
        active.cash < price,
      );
    }
    addBtn('Pass auctions', 'Keep cash and move on.', () => {
      log(`${active.displayName} passed auctions.`);
      advanceTurn('resources');
    });
  } else if (demoState.phase === 'resources') {
    summary.textContent = `Round ${demoState.round} Resources — ${active.displayName}'s turn (${active.cash} E).`;
    for (const slot of demoState.resources) {
      if (slot.occupied <= 0) continue;
      addBtn(
        `Buy 1 ${slot.resource} (${slot.price} E)`,
        `${slot.occupied}/${slot.capacity} left at $${slot.price}`,
        () => {
          active.cash -= slot.price;
          slot.occupied -= 1;
          const target = active.plants[0];
          if (target) {
            target.storedFuel[slot.resource] = (target.storedFuel[slot.resource] ?? 0) + 1;
          }
          log(`${active.displayName} bought 1 ${slot.resource} for ${slot.price} E.`);
          renderDemo();
        },
        active.cash < slot.price,
      );
    }
    addBtn('Done buying fuel', 'Advance to Construction.', () => {
      log(`${active.displayName} finished buying fuel.`);
      advanceTurn('construction');
    });
  } else if (demoState.phase === 'construction') {
    summary.textContent = `Round ${demoState.round} Construction — ${active.displayName}'s turn (${active.cash} E).`;
    addBtn(
      'Build 1 City (10 E)',
      `Expand network from ${active.connectedCities} to ${active.connectedCities + 1} cities.`,
      () => {
        active.cash -= 10;
        active.connectedCities += 1;
        log(`${active.displayName} built a city for 10 E (${active.connectedCities} total).`);
        if (active.connectedCities >= 5) {
          demoState.phase = 'finished';
          log(`Demo complete! ${active.displayName} reached 5 cities.`);
        }
        renderDemo();
      },
      active.cash < 10,
    );
    addBtn('Done building', 'Advance to Bureaucracy.', () => {
      log(`${active.displayName} finished building.`);
      advanceTurn('bureaucracy');
    });
  } else if (demoState.phase === 'bureaucracy') {
    const income = Math.max(10, active.connectedCities * 14);
    summary.textContent = `Round ${demoState.round} Bureaucracy — ${active.displayName} earns ${income} E.`;
    addBtn(`Collect ${income} E income`, 'Advance to next round.', () => {
      active.cash += income;
      log(`${active.displayName} collected ${income} E income.`);
      if (demoState.activeIdx === demoState.players.length - 1) {
        demoState.round += 1;
      }
      advanceTurn('auctions');
    });
  } else {
    summary.textContent = 'Demo game finished! Start a new game below.';
  }

  addBtn('Reset Demo Game', 'Restart at Round 1 with fresh markets.', () => {
    demoState = createDemoState();
    renderDemo();
  });
}

async function loadFixture(name: string): Promise<void> {
  if (name === 'live_demo') {
    activeLoadSeq += 1;
    activeLoadController?.abort();
    renderDemo();
    return;
  }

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
