import type { NetworkBoard, ConnectionQuote } from '../contracts/network.js';
import type { ConstructionState, ConstructionResult } from '../contracts/construction.js';
import { quoteConnection } from './network.js';

const ENTRY_COSTS = [10, 15, 20] as const;
const MAX_OCCUPANCY = ENTRY_COSTS.length;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Atomically executes a Phase 4 build transaction for an ordered batch of
 * destination cities within `regions`.
 *
 * Returns `null` without mutating any input if inputs are malformed, any
 * destination is invalid/duplicate/excluded/unreachable/full/already owned,
 * or remaining cash cannot cover the cumulative connection and entry costs.
 */
export function buildCities(
  board: NetworkBoard,
  regions: readonly string[],
  playerId: string,
  state: ConstructionState,
  step: 1 | 2 | 3,
  destinations: readonly string[],
): ConstructionResult | null {
  if (step !== 1 && step !== 2 && step !== 3) {
    return null;
  }
  if (!isNonEmptyString(playerId)) {
    return null;
  }
  if (!isPlainObject(state)) {
    return null;
  }
  if (!Array.isArray(state.ownedCities) || !isPlainObject(state.occupancy)) {
    return null;
  }
  if (!Number.isSafeInteger(state.cash) || state.cash < 0) {
    return null;
  }
  if (!Array.isArray(destinations)) {
    return null;
  }
  if (!isPlainObject(board) || !Array.isArray(board.cities) || !Array.isArray(board.edges)) {
    return null;
  }
  if (!Array.isArray(regions)) {
    return null;
  }

  const cityRegion = new Map<string, string>();
  const knownRegions = new Set<string>();
  for (const city of board.cities) {
    if (!isPlainObject(city) || !isNonEmptyString(city.id) || !isNonEmptyString(city.region)) {
      return null;
    }
    if (cityRegion.has(city.id)) {
      return null;
    }
    cityRegion.set(city.id, city.region);
    knownRegions.add(city.region);
  }

  const selectedRegionSet = new Set<string>();
  for (const region of regions) {
    if (!isNonEmptyString(region) || !knownRegions.has(region) || selectedRegionSet.has(region)) {
      return null;
    }
    selectedRegionSet.add(region);
  }

  for (const edge of board.edges) {
    if (!isPlainObject(edge) || !isNonEmptyString(edge.from) || !isNonEmptyString(edge.to)) {
      return null;
    }
    if (!cityRegion.has(edge.from) || !cityRegion.has(edge.to)) {
      return null;
    }
    if (typeof edge.cost !== 'number' || !Number.isSafeInteger(edge.cost) || edge.cost < 0) {
      return null;
    }
  }

  const scratchOwned: string[] = [];
  const scratchOwnedSet = new Set<string>();
  for (const owned of state.ownedCities) {
    if (!isNonEmptyString(owned)) {
      return null;
    }
    const ownedRegion = cityRegion.get(owned);
    if (ownedRegion === undefined || !selectedRegionSet.has(ownedRegion) || scratchOwnedSet.has(owned)) {
      return null;
    }
    scratchOwnedSet.add(owned);
    scratchOwned.push(owned);
  }

  const scratchOccupancy: Record<string, string[]> = {};
  for (const [city, occupants] of Object.entries(state.occupancy)) {
    if (!cityRegion.has(city) || !Array.isArray(occupants) || occupants.length > MAX_OCCUPANCY) {
      return null;
    }
    const seenPlayers = new Set<string>();
    const copiedOccupants: string[] = [];
    for (const occupant of occupants) {
      if (!isNonEmptyString(occupant) || seenPlayers.has(occupant)) {
        return null;
      }
      seenPlayers.add(occupant);
      copiedOccupants.push(occupant);
    }
    if (seenPlayers.has(playerId) && !scratchOwnedSet.has(city)) {
      return null;
    }
    scratchOccupancy[city] = copiedOccupants;
  }

  for (const owned of scratchOwnedSet) {
    const occupants = Object.prototype.hasOwnProperty.call(scratchOccupancy, owned)
      ? scratchOccupancy[owned]
      : undefined;
    if (occupants === undefined || !occupants.includes(playerId)) {
      return null;
    }
  }

  const seenDestinations = new Set<string>();
  for (const destination of destinations) {
    if (!isNonEmptyString(destination)) {
      return null;
    }
    const destRegion = cityRegion.get(destination);
    if (destRegion === undefined || !selectedRegionSet.has(destRegion)) {
      return null;
    }
    if (seenDestinations.has(destination)) {
      return null;
    }
    seenDestinations.add(destination);
  }

  let scratchCash = state.cash;
  const builds: {
    city: string;
    connectionCost: number;
    entryCost: number;
    path: string[];
  }[] = [];

  for (const destination of destinations) {
    if (scratchOwnedSet.has(destination)) {
      return null;
    }
    const currentOccupants = Object.prototype.hasOwnProperty.call(scratchOccupancy, destination)
      ? scratchOccupancy[destination]!
      : [];
    if (currentOccupants.length >= step || currentOccupants.includes(playerId)) {
      return null;
    }

    let quote: ConnectionQuote | null;
    try {
      quote = quoteConnection(board, regions, scratchOwned, destination);
    } catch (error) {
      if (error instanceof RangeError) {
        return null;
      }
      throw error;
    }
    if (quote === null) {
      return null;
    }

    const entryCost = ENTRY_COSTS[currentOccupants.length]!;
    const totalCost = BigInt(quote.cost) + BigInt(entryCost);
    if (totalCost > BigInt(scratchCash)) {
      return null;
    }

    scratchCash -= Number(totalCost);
    scratchOwned.push(destination);
    scratchOwnedSet.add(destination);
    scratchOccupancy[destination] = [...currentOccupants, playerId];
    builds.push({
      city: destination,
      connectionCost: quote.cost,
      entryCost,
      path: [...quote.path],
    });
  }

  return {
    ownedCities: scratchOwned,
    occupancy: scratchOccupancy,
    cash: scratchCash,
    builds,
  };
}
