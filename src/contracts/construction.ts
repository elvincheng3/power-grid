export interface ConstructionState {
  readonly ownedCities: readonly string[];
  /** Contiguous occupied slots from 10 through 15 through 20; includes own houses. */
  readonly occupancy: Readonly<Record<string, readonly string[]>>;
  readonly cash: number;
}
export interface ConstructionResult extends ConstructionState {
  readonly builds: readonly { readonly city: string; readonly connectionCost: number; readonly entryCost: number; readonly path: readonly string[] }[];
}
