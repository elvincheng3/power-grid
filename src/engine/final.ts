import type { Finalist, FinalRankingTier } from '../contracts/final.js';

function assertNonNegativeSafeInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${field} must be a non-negative safe integer`);
  }
  return value;
}

/**
 * Rank finalists in descending order of (poweredCities, cash).
 * Exact (poweredCities, cash) ties are grouped into the same tier using
 * standard competition ranking (1, 1, 3) with playerIds sorted
 * lexicographically for deterministic output.
 */
export function rankFinalists(finalists: readonly Finalist[]): FinalRankingTier[] {
  if (!Array.isArray(finalists)) {
    throw new RangeError('finalists must be an array');
  }
  if (finalists.length === 0) {
    return [];
  }

  const seen = new Set<string>();
  const validated: Finalist[] = finalists.map((finalist) => {
    if (finalist === null || typeof finalist !== 'object') {
      throw new RangeError('each finalist must be an object');
    }
    const { id, poweredCities, cash } = finalist;
    if (typeof id !== 'string' || id.length === 0) {
      throw new RangeError('finalist id must be a non-empty string');
    }
    if (seen.has(id)) {
      throw new RangeError(`duplicate finalist id: ${id}`);
    }
    seen.add(id);
    return {
      id,
      poweredCities: assertNonNegativeSafeInteger(poweredCities, 'poweredCities'),
      cash: assertNonNegativeSafeInteger(cash, 'cash'),
    };
  });

  validated.sort((a, b) => {
    if (b.poweredCities !== a.poweredCities) {
      return b.poweredCities - a.poweredCities;
    }
    if (b.cash !== a.cash) {
      return b.cash - a.cash;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  const tiers: FinalRankingTier[] = [];
  let i = 0;
  while (i < validated.length) {
    const first = validated[i]!;
    const { poweredCities, cash } = first;
    const rank = i + 1;
    const playerIds: string[] = [first.id];
    i += 1;
    while (i < validated.length) {
      const next = validated[i]!;
      if (next.poweredCities !== poweredCities || next.cash !== cash) {
        break;
      }
      playerIds.push(next.id);
      i += 1;
    }
    tiers.push({ rank, poweredCities, cash, playerIds });
  }

  return tiers;
}
