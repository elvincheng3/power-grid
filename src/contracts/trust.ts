export interface TrustState {
  readonly connectedCities: number;
  readonly plants: readonly number[];
  readonly cash: number;
}

export interface TrustOrderResult {
  readonly order: readonly [string, 'trust'];
}
