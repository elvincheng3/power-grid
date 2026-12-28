export interface PriceSlot {
  readonly price: number;
  readonly available: number;
}

export interface ResourceMarketState {
  readonly coal: readonly PriceSlot[];
  readonly oil: readonly PriceSlot[];
  readonly garbage: readonly PriceSlot[];
  readonly uranium: readonly PriceSlot[];
  readonly usaCoalReserve: number;
}

export interface ResourcePurchaseRequest {
  readonly resource: 'coal' | 'oil' | 'garbage' | 'uranium';
  readonly quantity: number;
  readonly cash: number;
  readonly usaMap: boolean;
}

export type ResourcePurchaseResult =
  | {
      readonly ok: true;
      readonly totalCost: number;
      readonly remainingCash: number;
      readonly state: ResourceMarketState;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    };
