import type {
  DrawContext,
  MarketPlant,
  MarketResult,
  MarketState,
} from '../contracts/market.js';

export function normalizeMarket(
  plants: readonly MarketPlant[],
  step: 1 | 2 | 3,
): { readonly current: readonly MarketPlant[]; readonly future: readonly MarketPlant[] } {
  const sorted = [...plants]
    .map((plant) => ({ number: plant.number }))
    .sort((a, b) => a.number - b.number);

  if (step === 3) {
    return { current: sorted, future: [] };
  }

  return {
    current: sorted.slice(0, 4),
    future: sorted.slice(4),
  };
}

export function minimumBid(
  plantNumber: number,
  discountPlantNumber: number | null,
): number {
  if (discountPlantNumber !== null && plantNumber === discountPlantNumber) {
    return 1;
  }
  return plantNumber;
}

function drawFromDeck(
  deck: readonly MarketPlant[],
): { readonly drawn: MarketPlant | null; readonly rest: readonly MarketPlant[] } {
  const first = deck[0];
  if (!first) {
    return { drawn: null, rest: [] };
  }
  return {
    drawn: { number: first.number },
    rest: deck.slice(1).map((plant) => ({ number: plant.number })),
  };
}

export function drawAndRefill(
  state: MarketState,
  context: DrawContext,
): MarketResult {
  let step: 1 | 2 | 3 = state.step;
  let pool: MarketPlant[] = [
    ...state.current.map((plant) => ({ number: plant.number })),
    ...state.future.map((plant) => ({ number: plant.number })),
  ];
  let deck: readonly MarketPlant[] = state.deck.map((plant) => ({ number: plant.number }));
  const removed: MarketPlant[] = state.removed.map((plant) => ({ number: plant.number }));
  let discountPlantNumber: number | null = state.discountPlantNumber;

  if (context === 'step3-transition') {
    step = 3;
    const normalized = normalizeMarket(pool, step);
    return {
      state: {
        current: normalized.current,
        future: normalized.future,
        deck,
        removed,
        discountPlantNumber,
        step,
      },
      drewStep3Trigger: false,
    };
  }

  if (context === 'step2-transition') {
    step = 2;
    if (pool.length > 0) {
      pool.sort((a, b) => a.number - b.number);
      const lowest = pool.shift()!;
      removed.push(lowest);
      if (discountPlantNumber === lowest.number) {
        discountPlantNumber = null;
      }
    }
  }

  if (context === 'end-of-auctions' && discountPlantNumber !== null) {
    const idx = pool.findIndex((plant) => plant.number === discountPlantNumber);
    if (idx !== -1) {
      const [unsold] = pool.splice(idx, 1);
      if (unsold) {
        removed.push(unsold);
      }
      discountPlantNumber = null;
    }
  }

  const { drawn, rest } = drawFromDeck(deck);
  deck = rest;

  if (drawn !== null) {
    if (discountPlantNumber !== null && drawn.number < discountPlantNumber) {
      removed.push(drawn);
      discountPlantNumber = null;
    } else {
      pool.push(drawn);
    }
  }

  const normalized = normalizeMarket(pool, step);
  return {
    state: {
      current: normalized.current,
      future: normalized.future,
      deck,
      removed,
      discountPlantNumber,
      step,
    },
    drewStep3Trigger: false,
  };
}
