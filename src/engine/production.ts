import type { PlantActivation, ProductionPlant, ProductionResult } from '../contracts/production.js';
import { canStoreFuel, type Fuel, type FuelStock } from './inventory.js';

const FUEL_TYPES: readonly Fuel[] = ['coal', 'oil', 'garbage', 'uranium'];

function isValidFuelStock(value: unknown): value is FuelStock {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== FUEL_TYPES.length) {
    return false;
  }
  for (const type of FUEL_TYPES) {
    if (!Object.prototype.hasOwnProperty.call(record, type)) {
      return false;
    }
    const quantity = record[type];
    if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 0) {
      return false;
    }
  }
  return true;
}

/**
 * Validate and evaluate a Phase 5 Bureaucracy production plan.
 *
 * Source: Power Grid: Recharged manual, p. 3 and p. 6 (PROD-001).
 * Returns null for any malformed or illegal input (API validation contract).
 */
export function evaluateProduction(
  plants: readonly ProductionPlant[],
  connectedCities: number,
  plan: readonly PlantActivation[],
  requestedCities?: number,
): ProductionResult | null {
  if (!Array.isArray(plants) || !Array.isArray(plan)) {
    return null;
  }
  if (!Number.isSafeInteger(connectedCities) || connectedCities < 0) {
    return null;
  }
  if (requestedCities !== undefined) {
    if (!Number.isSafeInteger(requestedCities) || requestedCities < 0) {
      return null;
    }
    if (requestedCities > connectedCities) {
      return null;
    }
  }

  const plantById = new Map<string, ProductionPlant>();
  for (const plant of plants) {
    if (typeof plant !== 'object' || plant === null) {
      return null;
    }
    if (typeof plant.id !== 'string' || plant.id.length === 0 || plantById.has(plant.id)) {
      return null;
    }
    if (!Number.isSafeInteger(plant.output) || plant.output < 0) {
      return null;
    }
    if (!isValidFuelStock(plant.stock) || !canStoreFuel(plant, plant.stock)) {
      return null;
    }
    plantById.set(plant.id, plant);
  }

  const activationsByPlantId = new Map<string, FuelStock>();
  let totalOutput = 0n;

  for (const activation of plan) {
    if (typeof activation !== 'object' || activation === null) {
      return null;
    }
    if (typeof activation.plantId !== 'string') {
      return null;
    }
    const plant = plantById.get(activation.plantId);
    if (!plant || activationsByPlantId.has(activation.plantId)) {
      return null;
    }
    if (!isValidFuelStock(activation.fuel)) {
      return null;
    }

    const allowed = new Set<Fuel>(plant.resourceTypes);
    let batchTotal = 0n;
    for (const type of FUEL_TYPES) {
      const quantity = activation.fuel[type];
      if (quantity > 0 && !allowed.has(type)) {
        return null;
      }
      if (quantity > plant.stock[type]) {
        return null;
      }
      batchTotal += BigInt(quantity);
    }

    if (batchTotal !== BigInt(plant.consumption)) {
      return null;
    }

    activationsByPlantId.set(activation.plantId, activation.fuel);
    totalOutput += BigInt(plant.output);
  }

  const connectedBig = BigInt(connectedCities);
  let poweredCities: number;
  if (requestedCities === undefined) {
    poweredCities = Number(totalOutput < connectedBig ? totalOutput : connectedBig);
  } else {
    if (BigInt(requestedCities) > totalOutput) {
      return null;
    }
    poweredCities = requestedCities;
  }

  const remaining = plants.map((plant) => {
    const used = activationsByPlantId.get(plant.id);
    const stock: FuelStock = {
      coal: plant.stock.coal - (used ? used.coal : 0),
      oil: plant.stock.oil - (used ? used.oil : 0),
      garbage: plant.stock.garbage - (used ? used.garbage : 0),
      uranium: plant.stock.uranium - (used ? used.uranium : 0),
    };
    return { plantId: plant.id, stock };
  });

  return { poweredCities, remaining };
}
