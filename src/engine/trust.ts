import type { TrustState } from '../contracts/trust.js';

export const TRUST_ID = 'trust' as const;
export const TRUST_END_CITY_THRESHOLD = 18;

export function orderWithTrust(humanPlayerId: string): readonly [string, 'trust'] {
  return [humanPlayerId, TRUST_ID];
}

export function hasTrustTriggeredEnd(state: TrustState): boolean {
  return state.connectedCities >= TRUST_END_CITY_THRESHOLD;
}

export function isTrustEligibleToWin(): false {
  return false;
}
