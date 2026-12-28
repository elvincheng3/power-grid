export interface MarketPlant {
  readonly number: number;
}

export interface MarketState {
  readonly current: readonly MarketPlant[];
  readonly future: readonly MarketPlant[];
  readonly deck: readonly MarketPlant[];
  readonly removed: readonly MarketPlant[];
  readonly discountPlantNumber: number | null;
  readonly step: 1 | 2 | 3;
}

export type DrawContext =
  | 'auction-replacement'
  | 'bureaucracy'
  | 'step2-transition'
  | 'step3-transition'
  | 'end-of-auctions';

export interface MarketResult {
  readonly state: MarketState;
  readonly drewStep3Trigger: boolean;
}
