import type { Fuel } from '../engine/inventory.js';

export interface RechargedPlantCard {
  readonly number: number;
  readonly back: 'plug' | 'socket';
  readonly resourceTypes: readonly Fuel[];
  readonly consumption: number;
  readonly output: number;
}

export interface ThresholdEntry {
  readonly step2Cities: number;
  readonly gameEndCities: number;
}

export interface MapReplenishRow {
  readonly coal: number;
  readonly oil: number;
  readonly garbage: number;
  readonly uranium: number;
}

export type PlayerCount = 2 | 3 | 4 | 5 | 6;
export type StepNumber = 1 | 2 | 3;
export type MapId = 'germany' | 'usa';

/**
 * All 42 Power Grid: Recharged base power plant cards (03–40, 42, 44, 46, 50).
 * Back icons: plug (03–15), socket (16–50).
 * Source: project-owner supplied Recharged component transcription (2026-12-28).
 */
export const RECHARGED_PLANT_CARDS: readonly RechargedPlantCard[] = [
  { number: 3, back: 'plug', resourceTypes: ['oil'], consumption: 2, output: 1 },
  { number: 4, back: 'plug', resourceTypes: ['coal'], consumption: 2, output: 1 },
  { number: 5, back: 'plug', resourceTypes: ['coal', 'oil'], consumption: 2, output: 1 },
  { number: 6, back: 'plug', resourceTypes: ['garbage'], consumption: 1, output: 1 },
  { number: 7, back: 'plug', resourceTypes: ['oil'], consumption: 3, output: 2 },
  { number: 8, back: 'plug', resourceTypes: ['coal'], consumption: 3, output: 2 },
  { number: 9, back: 'plug', resourceTypes: ['oil'], consumption: 1, output: 1 },
  { number: 10, back: 'plug', resourceTypes: ['coal'], consumption: 2, output: 2 },
  { number: 11, back: 'plug', resourceTypes: ['uranium'], consumption: 1, output: 2 },
  { number: 12, back: 'plug', resourceTypes: ['coal', 'oil'], consumption: 2, output: 2 },
  { number: 13, back: 'plug', resourceTypes: [], consumption: 0, output: 1 },
  { number: 14, back: 'plug', resourceTypes: ['garbage'], consumption: 2, output: 2 },
  { number: 15, back: 'plug', resourceTypes: ['coal'], consumption: 2, output: 3 },
  { number: 16, back: 'socket', resourceTypes: ['oil'], consumption: 2, output: 3 },
  { number: 17, back: 'socket', resourceTypes: ['uranium'], consumption: 1, output: 2 },
  { number: 18, back: 'socket', resourceTypes: [], consumption: 0, output: 2 },
  { number: 19, back: 'socket', resourceTypes: ['garbage'], consumption: 2, output: 3 },
  { number: 20, back: 'socket', resourceTypes: ['coal'], consumption: 3, output: 5 },
  { number: 21, back: 'socket', resourceTypes: ['coal', 'oil'], consumption: 2, output: 4 },
  { number: 22, back: 'socket', resourceTypes: [], consumption: 0, output: 2 },
  { number: 23, back: 'socket', resourceTypes: ['uranium'], consumption: 1, output: 3 },
  { number: 24, back: 'socket', resourceTypes: ['garbage'], consumption: 2, output: 4 },
  { number: 25, back: 'socket', resourceTypes: ['coal'], consumption: 2, output: 5 },
  { number: 26, back: 'socket', resourceTypes: ['oil'], consumption: 2, output: 5 },
  { number: 27, back: 'socket', resourceTypes: [], consumption: 0, output: 3 },
  { number: 28, back: 'socket', resourceTypes: ['uranium'], consumption: 1, output: 4 },
  { number: 29, back: 'socket', resourceTypes: ['coal', 'oil'], consumption: 1, output: 4 },
  { number: 30, back: 'socket', resourceTypes: ['garbage'], consumption: 3, output: 6 },
  { number: 31, back: 'socket', resourceTypes: ['coal'], consumption: 3, output: 6 },
  { number: 32, back: 'socket', resourceTypes: ['oil'], consumption: 3, output: 6 },
  { number: 33, back: 'socket', resourceTypes: [], consumption: 0, output: 4 },
  { number: 34, back: 'socket', resourceTypes: ['uranium'], consumption: 1, output: 5 },
  { number: 35, back: 'socket', resourceTypes: ['oil'], consumption: 1, output: 5 },
  { number: 36, back: 'socket', resourceTypes: ['coal'], consumption: 3, output: 7 },
  { number: 37, back: 'socket', resourceTypes: [], consumption: 0, output: 4 },
  { number: 38, back: 'socket', resourceTypes: ['garbage'], consumption: 3, output: 7 },
  { number: 39, back: 'socket', resourceTypes: ['uranium'], consumption: 1, output: 6 },
  { number: 40, back: 'socket', resourceTypes: ['oil'], consumption: 2, output: 6 },
  { number: 42, back: 'socket', resourceTypes: ['coal'], consumption: 2, output: 6 },
  { number: 44, back: 'socket', resourceTypes: [], consumption: 0, output: 5 },
  { number: 46, back: 'socket', resourceTypes: ['coal', 'oil'], consumption: 3, output: 7 },
  { number: 50, back: 'socket', resourceTypes: [], consumption: 0, output: 6 },
];

export const RECHARGED_PAYMENT_TABLE: readonly number[] = [
  10, 22, 33, 44, 54, 64, 73, 82, 90, 98,
  105, 112, 118, 124, 129, 134, 138, 142, 145, 148, 150,
];

export const RECHARGED_THRESHOLDS: Readonly<Record<PlayerCount, ThresholdEntry>> = {
  2: { step2Cities: 10, gameEndCities: 21 },
  3: { step2Cities: 7, gameEndCities: 17 },
  4: { step2Cities: 7, gameEndCities: 17 },
  5: { step2Cities: 7, gameEndCities: 15 },
  6: { step2Cities: 6, gameEndCities: 14 },
};

export const RECHARGED_REPLENISHMENT: Readonly<Record<MapId, Readonly<Record<PlayerCount, Readonly<Record<StepNumber, MapReplenishRow>>>>>> = {
  germany: {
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
      3: { coal: 4, oil: 5, garbage: 4, uranium: 2 },
    },
    5: {
      1: { coal: 5, oil: 4, garbage: 3, uranium: 2 },
      2: { coal: 7, oil: 5, garbage: 3, uranium: 3 },
      3: { coal: 5, oil: 6, garbage: 5, uranium: 2 },
    },
    6: {
      1: { coal: 7, oil: 5, garbage: 3, uranium: 2 },
      2: { coal: 9, oil: 6, garbage: 5, uranium: 3 },
      3: { coal: 6, oil: 7, garbage: 6, uranium: 3 },
    },
  },
  usa: {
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
      3: { coal: 4, oil: 5, garbage: 4, uranium: 2 },
    },
    5: {
      1: { coal: 6, oil: 4, garbage: 3, uranium: 2 },
      2: { coal: 7, oil: 5, garbage: 3, uranium: 3 },
      3: { coal: 5, oil: 6, garbage: 5, uranium: 2 },
    },
    6: {
      1: { coal: 7, oil: 5, garbage: 3, uranium: 2 },
      2: { coal: 9, oil: 6, garbage: 5, uranium: 3 },
      3: { coal: 6, oil: 7, garbage: 6, uranium: 3 },
    },
  },
};
