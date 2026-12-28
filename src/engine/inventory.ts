export type Fuel = 'coal' | 'oil' | 'garbage' | 'uranium';
export interface StoragePlant { readonly resourceTypes: readonly Fuel[]; readonly consumption: number }
export type FuelStock = Readonly<Record<Fuel, number>>;
const FUEL_TYPES: readonly Fuel[] = ['coal', 'oil', 'garbage', 'uranium'];

/**
 * Validate a plant's complete stored-fuel allocation. Hybrid plant capacity is
 * shared across all listed resource types; unsupported resources are rejected
 * even when the total quantity would fit.
 */
export function canStoreFuel(plant: StoragePlant, fuel: FuelStock): boolean {
  if (!Array.isArray(plant.resourceTypes)
    || !Number.isSafeInteger(plant.consumption)
    || plant.consumption < 0) {
    return false;
  }

  const allowed = new Set<Fuel>();
  for (const type of plant.resourceTypes) {
    if (!FUEL_TYPES.includes(type) || allowed.has(type)) return false;
    allowed.add(type);
  }

  let allowedTotal = 0n;
  for (const type of FUEL_TYPES) {
    const quantity = fuel[type];
    if (!Number.isSafeInteger(quantity) || quantity < 0) return false;
    if (quantity > 0 && !allowed.has(type)) return false;
    if (allowed.has(type)) allowedTotal += BigInt(quantity);
  }

  if (allowed.size === 0) return plant.consumption === 0 && allowedTotal === 0n;
  if (plant.consumption === 0) return false;
  return allowedTotal <= BigInt(plant.consumption) * 2n;
}
