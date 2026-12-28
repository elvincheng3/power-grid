import type {
  PriceSlot,
  ResourceMarketState,
  ResourcePurchaseRequest,
  ResourcePurchaseResult,
} from '../contracts/resource-market.js';

const USA_COAL_RESERVE_PRICE = 8;

export function quoteAndBuyResource(
  state: ResourceMarketState,
  request: ResourcePurchaseRequest,
): ResourcePurchaseResult {
  const { resource, quantity, cash, usaMap } = request;

  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    return {
      ok: false,
      reason: 'Quantity must be a positive safe integer.',
    };
  }

  const currentSlots = state[resource];
  const indexedSlots = currentSlots.map((slot, index) => ({
    index,
    price: slot.price,
    available: slot.available,
  }));

  indexedSlots.sort((a, b) => a.price - b.price);

  let remaining = quantity;
  let totalCost = 0;
  const updatedSlots: PriceSlot[] = currentSlots.map((slot) => ({
    price: slot.price,
    available: slot.available,
  }));

  for (const entry of indexedSlots) {
    if (remaining === 0) break;
    if (entry.available <= 0) continue;

    const take = Math.min(remaining, entry.available);
    totalCost += take * entry.price;
    remaining -= take;
    updatedSlots[entry.index] = {
      price: entry.price,
      available: entry.available - take,
    };
  }

  let nextUsaCoalReserve = state.usaCoalReserve;
  if (remaining > 0 && usaMap && resource === 'coal' && state.usaCoalReserve > 0) {
    const takeReserve = Math.min(remaining, state.usaCoalReserve);
    totalCost += takeReserve * USA_COAL_RESERVE_PRICE;
    remaining -= takeReserve;
    nextUsaCoalReserve = state.usaCoalReserve - takeReserve;
  }

  if (remaining > 0) {
    return {
      ok: false,
      reason: `Insufficient ${resource} stock for requested quantity ${quantity}.`,
    };
  }

  if (totalCost > cash) {
    return {
      ok: false,
      reason: `Insufficient cash: need ${totalCost}, have ${cash}.`,
    };
  }

  const nextState: ResourceMarketState = {
    coal: resource === 'coal' ? updatedSlots : state.coal.map((s) => ({ ...s })),
    oil: resource === 'oil' ? updatedSlots : state.oil.map((s) => ({ ...s })),
    garbage: resource === 'garbage' ? updatedSlots : state.garbage.map((s) => ({ ...s })),
    uranium: resource === 'uranium' ? updatedSlots : state.uranium.map((s) => ({ ...s })),
    usaCoalReserve: nextUsaCoalReserve,
  };

  return {
    ok: true,
    totalCost,
    remainingCash: cash - totalCost,
    state: nextState,
  };
}
