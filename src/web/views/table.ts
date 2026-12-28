export type OrderMode = 'seating_clockwise' | 'round_order' | 'reverse_round_order';

export function formatOrderModeLabel(mode: OrderMode): string {
  switch (mode) {
    case 'seating_clockwise':
      return 'Seating Order (clockwise)';
    case 'round_order':
      return 'Round Order';
    case 'reverse_round_order':
      return 'Reverse Round Order';
  }
}

export interface PlantMarketSummaryInput {
  readonly current: readonly {
    readonly id: number;
    readonly consumption: number;
    readonly output: number;
    readonly resourceTypes: readonly string[];
    readonly discounted?: boolean;
  }[];
  readonly future: readonly {
    readonly id: number;
    readonly consumption: number;
    readonly output: number;
    readonly resourceTypes: readonly string[];
  }[];
  readonly step3Market: boolean;
  readonly discountPlantId: number | null;
  readonly remainingDeckCount: number;
}

export function renderPlantMarket(container: HTMLElement, market: PlantMarketSummaryInput): void {
  container.innerHTML = '';

  const meta = document.createElement('p');
  meta.className = 'muted';
  meta.textContent = market.step3Market
    ? `Step 3 single-row market (${market.current.length}) • Deck remaining: ${market.remainingDeckCount}`
    : `Current (${market.current.length}) + Future (${market.future.length}) • Deck remaining: ${market.remainingDeckCount}`;
  container.appendChild(meta);

  for (const plant of market.current) {
    const box = document.createElement('div');
    box.className = 'item-box';
    const isDiscounted = plant.discounted || plant.id === market.discountPlantId;
    const fuels = plant.resourceTypes.length > 0 ? plant.resourceTypes.join('/') : 'ecological';
    box.textContent = `Plant #${plant.id}${isDiscounted ? ' [Discounted]' : ''} — ${fuels}, uses ${plant.consumption}, powers ${plant.output}`;
    container.appendChild(box);
  }

  if (!market.step3Market && market.future.length > 0) {
    const futureHeading = document.createElement('h3');
    futureHeading.className = 'muted';
    futureHeading.textContent = 'Future market';
    container.appendChild(futureHeading);

    for (const plant of market.future) {
      const box = document.createElement('div');
      box.className = 'item-box';
      const fuels = plant.resourceTypes.length > 0 ? plant.resourceTypes.join('/') : 'ecological';
      box.textContent = `Plant #${plant.id} — ${fuels}, uses ${plant.consumption}, powers ${plant.output}`;
      container.appendChild(box);
    }
  }
}

export interface ResourceSlotInput {
  readonly resource: string;
  readonly price: number;
  readonly occupied: number;
  readonly capacity: number;
}

export function renderResourceMarket(
  container: HTMLElement,
  slots: readonly ResourceSlotInput[],
  usaCoalReservePrice: number | null,
): void {
  container.innerHTML = '';

  if (slots.length === 0 && usaCoalReservePrice === null) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'No resource slots in this fixture.';
    container.appendChild(empty);
    return;
  }

  for (const slot of slots) {
    const box = document.createElement('div');
    box.className = 'item-box';
    box.textContent = `${slot.resource}: ${slot.occupied}/${slot.capacity} @ ${slot.price} Elektro`;
    container.appendChild(box);
  }

  if (usaCoalReservePrice !== null) {
    const reserve = document.createElement('div');
    reserve.className = 'item-box';
    reserve.textContent = `USA Coal Reserve: ${usaCoalReservePrice} Elektro each`;
    container.appendChild(reserve);
  }
}
