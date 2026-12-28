export type AuctionPhase = 'await-nomination' | 'await-bid' | 'complete';

export interface AuctionState {
  readonly phase: AuctionPhase;
  readonly eligibleOrder: readonly string[];
  readonly optedOut: readonly string[];
  readonly boughtThisRound: readonly string[];
  readonly nominator: string | null;
  readonly plantNumber: number | null;
  readonly discountPlantNumber: number | null;
  readonly highestBid: number;
  readonly highestBidder: string | null;
  readonly activeBidders: readonly string[];
  readonly nextActor: string | null;
}

export type AuctionCommand =
  | { readonly type: 'nominate'; readonly actorId: string; readonly plantNumber: number; readonly bid: number }
  | { readonly type: 'bid'; readonly actorId: string; readonly amount: number }
  | { readonly type: 'passBid'; readonly actorId: string }
  | { readonly type: 'optOutOfAuctions'; readonly actorId: string };

export type AuctionResult =
  | {
      readonly ok: true;
      readonly state: AuctionState;
      readonly settled?: {
        readonly winnerId: string;
        readonly plantNumber: number;
        readonly price: number;
      };
    }
  | { readonly ok: false; readonly reason: string };
