import type { Fuel, FuelStock } from '../engine/inventory.js';
export interface ProductionPlant { readonly id: string; readonly resourceTypes: readonly Fuel[]; readonly consumption: number; readonly output: number; readonly stock: FuelStock }
export interface PlantActivation { readonly plantId: string; readonly fuel: FuelStock }
export interface ProductionResult { readonly poweredCities: number; readonly remaining: readonly { readonly plantId: string; readonly stock: FuelStock }[] }
