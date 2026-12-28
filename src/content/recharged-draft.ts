export type FuelKind = 'coal' | 'oil' | 'garbage' | 'uranium';

export interface ReplenishRow {
  readonly coal: number;
  readonly oil: number;
  readonly garbage: number;
  readonly uranium: number;
}

export interface DraftContentPack {
  readonly version: 'recharged-draft-1';
  readonly verificationStatus: 'draft-web-search-unverified';
  readonly note: string;
  readonly paymentTable: readonly number[];
  readonly replenishment: Readonly<Record<2 | 3 | 4 | 5 | 6, Readonly<Record<1 | 2 | 3, ReplenishRow>>>>;
}

/**
 * Draft content pack sourced from web search summaries.
 * DO NOT enable playableConfigurations until each value is independently
 * verified against physical Power Grid: Recharged components.
 */
export const RECHARGED_DRAFT_CONTENT: DraftContentPack = {
  version: 'recharged-draft-1',
  verificationStatus: 'draft-web-search-unverified',
  note: 'Payment table minimum (0 cities = 10 Elektro) matches Recharged manual; remaining entries and replenishment values require physical component audit.',
  paymentTable: [
    10, 22, 33, 44, 54, 64, 73, 82, 90, 98,
    105, 112, 118, 124, 129, 134, 138, 142, 145, 148, 150,
  ],
  replenishment: {
    2: {
      1: { coal: 3, oil: 2, garbage: 1, uranium: 1 },
      2: { coal: 4, oil: 2, garbage: 2, uranium: 1 },
      3: { coal: 3, oil: 4, garbage: 3, uranium: 1 },
    },
    3: {
      1: { coal: 4, oil: 2, garbage: 1, uranium: 1 },
      2: { coal: 5, oil: 3, garbage: 2, uranium: 1 },
      3: { coal: 3, oil: 4, garbage: 3, uranium: 1 },
    },
    4: {
      1: { coal: 5, oil: 3, garbage: 2, uranium: 1 },
      2: { coal: 6, oil: 4, garbage: 3, uranium: 2 },
      3: { coal: 3, oil: 4, garbage: 3, uranium: 2 },
    },
    5: {
      1: { coal: 5, oil: 4, garbage: 3, uranium: 2 },
      2: { coal: 7, oil: 5, garbage: 3, uranium: 3 },
      3: { coal: 4, oil: 5, garbage: 4, uranium: 3 },
    },
    6: {
      1: { coal: 7, oil: 5, garbage: 4, uranium: 2 },
      2: { coal: 9, oil: 6, garbage: 5, uranium: 3 },
      3: { coal: 5, oil: 6, garbage: 5, uranium: 3 },
    },
  },
};

export function lookupPayment(citiesPowered: number): number {
  if (!Number.isSafeInteger(citiesPowered) || citiesPowered < 0) {
    throw new RangeError('citiesPowered must be a non-negative safe integer');
  }
  const table = RECHARGED_DRAFT_CONTENT.paymentTable;
  return table[Math.min(citiesPowered, table.length - 1)]!;
}
