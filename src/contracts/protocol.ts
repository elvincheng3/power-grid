import type { RuleError, Step } from './index.js';

export type { RuleError, Step };

export type ResourceType = 'coal' | 'oil' | 'garbage' | 'uranium';

export type GameStatus = 'lobby' | 'active' | 'paused' | 'finished';

export type GamePhase =
  | 'order'
  | 'auctions'
  | 'resources'
  | 'construction'
  | 'bureaucracy'
  | 'final_resolution';

export type AuctionSubstate =
  | 'await_nomination'
  | 'await_bid'
  | 'await_plant_resolution';

export type OrderDisplayMode =
  | 'seating_clockwise'
  | 'round_order'
  | 'reverse_round_order';

export interface RoomConfig {
  readonly edition: 'Power Grid: Recharged';
  readonly mapId: string;
  readonly playerCount: number;
  readonly options: {
    readonly startingCityOption: boolean;
    readonly trustVariant: boolean;
  };
  readonly engineVersion: string;
  readonly contentVersion: string;
  readonly locked: boolean;
}

export interface RoomSummary {
  readonly roomId: string;
  readonly status: GameStatus;
  readonly config: RoomConfig;
  readonly connectedSeats: readonly string[];
  readonly readySeats: readonly string[];
  readonly hostSeatId: string;
  readonly disabledReason: string | null;
}

export interface PlantCardView {
  readonly id: number;
  readonly resourceTypes: readonly ResourceType[];
  readonly consumption: number;
  readonly output: number;
  readonly storedFuel: Readonly<Record<ResourceType, number>>;
  readonly discounted?: boolean;
}

export interface PlantMarketView {
  readonly current: readonly PlantCardView[];
  readonly future: readonly PlantCardView[];
  readonly step3Market: boolean;
  readonly discountPlantId: number | null;
  readonly remainingDeckCount: number;
}

export interface ResourceSlotView {
  readonly resource: ResourceType;
  readonly price: number;
  readonly occupied: number;
  readonly capacity: number;
}

export interface PlayerSeatSummary {
  readonly seatId: string;
  readonly displayName: string;
  readonly role: 'human' | 'trust';
  readonly connected: boolean;
  readonly seatingIndex: number;
  readonly roundOrderRank: number;
  readonly cash: number;
  readonly connectedCities: number;
  readonly plants: readonly PlantCardView[];
  readonly auctionResolved: boolean;
}

export interface AuctionView {
  readonly substate: AuctionSubstate;
  readonly nominatorSeatId: string | null;
  readonly plantId: number | null;
  readonly highestBid: number | null;
  readonly highestBidderSeatId: string | null;
  readonly activeBidderSeatIds: readonly string[];
  readonly nextActorSeatId: string | null;
  readonly pendingAcquisitionPlantId: number | null;
}

export interface PendingTransitionView {
  readonly id: string;
  readonly label: string;
  readonly targetStep: Step;
  readonly effectiveBoundary: string;
}

export interface PathWitness {
  readonly destinationCityId: string;
  readonly pathCityIds: readonly string[];
  readonly connectionCost: number;
  readonly occupancyCost: number;
}

export interface RankingGroupView {
  readonly rank: number;
  readonly seatIds: readonly string[];
  readonly poweredCities: number;
  readonly remainingCash: number;
  readonly witnessBySeatId: Readonly<Record<string, readonly number[]>>;
}

export interface PublicHistoryEntry {
  readonly id: string;
  readonly revision: number;
  readonly summary: string;
  readonly actorSeatId: string | null;
}

export interface ActionDescriptor {
  readonly type:
    | 'NominatePlant'
    | 'Bid'
    | 'PassBid'
    | 'OptOutOfAuctions'
    | 'ResolvePlantOwnership'
    | 'BuyResources'
    | 'RearrangeFuel'
    | 'BuildHouses'
    | 'SubmitProduction';
  readonly label: string;
  readonly description: string;
  readonly minAmount?: number;
  readonly maxAmount?: number;
  readonly allowedPlantIds?: readonly number[];
}

export interface BoardCityView {
  readonly id: string;
  readonly label: string;
  readonly regionId: string;
  readonly metropolis: boolean;
  readonly occupants: readonly string[];
  readonly startingMarkerSeatIds: readonly string[];
  readonly trustMarker: boolean;
}

export interface BoardEdgeView {
  readonly fromCityId: string;
  readonly toCityId: string;
  readonly cost: number;
}

export interface BoardView {
  readonly mapId: string;
  readonly isSynthetic: boolean;
  readonly selectedRegionIds: readonly string[];
  readonly cities: readonly BoardCityView[];
  readonly edges: readonly BoardEdgeView[];
}

export interface PlayerView {
  readonly room: RoomSummary;
  readonly viewerSeatId: string | null;
  readonly revision: number;
  readonly interactionId: string | null;
  readonly round: number;
  readonly phase: GamePhase;
  readonly step: Step;
  readonly orderDisplayMode: OrderDisplayMode;
  readonly activeActorSeatId: string | null;
  readonly players: readonly PlayerSeatSummary[];
  readonly board: BoardView;
  readonly plantMarket: PlantMarketView;
  readonly resourceMarket: readonly ResourceSlotView[];
  readonly usaCoalReservePrice: number | null;
  readonly auction: AuctionView | null;
  readonly pendingTransitions: readonly PendingTransitionView[];
  readonly legalActions: readonly ActionDescriptor[];
  readonly history: readonly PublicHistoryEntry[];
  readonly result: readonly RankingGroupView[] | null;
}

export interface CommandEnvelope {
  readonly commandId: string;
  readonly expectedRevision: number;
  readonly interactionId: string | null;
  readonly type: ActionDescriptor['type'];
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface CommandReceipt {
  readonly commandId: string;
  readonly acceptedRevision: number;
  readonly status: 'accepted';
}

export interface StaleStateError {
  readonly code: 'STALE_STATE';
  readonly expectedRevision: number;
  readonly currentRevision: number;
  readonly message: string;
}

/** Allowlist of top-level keys permitted in serialized PlayerView payloads. */
export const ALLOWED_PLAYER_VIEW_KEYS = [
  'room',
  'viewerSeatId',
  'revision',
  'interactionId',
  'round',
  'phase',
  'step',
  'orderDisplayMode',
  'activeActorSeatId',
  'players',
  'board',
  'plantMarket',
  'resourceMarket',
  'usaCoalReservePrice',
  'auction',
  'pendingTransitions',
  'legalActions',
  'history',
  'result',
] as const;

/** Server-only fields that must never appear anywhere in PlayerView payloads. */
export const FORBIDDEN_HIDDEN_KEYS = [
  'deckSeed',
  'drawOrder',
  'hiddenRemovedCards',
  'removedPlantIds',
  'internalEventLog',
  'rngState',
] as const;
