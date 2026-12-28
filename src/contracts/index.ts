/** Ranking keys supplied by validated game state; not a setup recipe. */
export interface OrderPlayer { readonly id: string; readonly cities: number; readonly highestPlant: number }
export interface RuleError { readonly code: string; readonly ruleId: string; readonly message: string }
export type Step = 1 | 2 | 3;
export const capabilities = { engineVersion: '0.0.1', playableConfigurations: ['recharged-germany'] as readonly string[] } as const;
