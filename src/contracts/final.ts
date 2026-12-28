/**
 * Finalist ranking keys supplied by validated end-of-game state.
 * Source: Power Grid: Recharged manual, p. 8, "End of the Game and Winning the Game".
 */
export interface Finalist {
  readonly id: string;
  readonly poweredCities: number;
  readonly cash: number;
  /** Optional tie-break order (lower finished first) per project-owner policy for FINAL-002. */
  readonly finishedOrder?: number;
}

/**
 * A ranking tier grouping finalists that share the exact same
 * (poweredCities, cash) tuple. playerIds are sorted lexicographically
 * for deterministic output; order within a tier carries no rule meaning
 * because no third tie-breaker is specified in the manual (FINAL-A1).
 */
export interface FinalRankingTier {
  readonly rank: number;
  readonly poweredCities: number;
  readonly cash: number;
  readonly playerIds: readonly string[];
}
