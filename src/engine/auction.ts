import type {
  AuctionCommand,
  AuctionResult,
  AuctionState,
} from '../contracts/auction.js';
import { minimumBid } from './market.js';

function nextEligibleActor(
  eligibleOrder: readonly string[],
  optedOut: readonly string[],
  boughtThisRound: readonly string[],
  afterActorId: string,
): string | null {
  const excluded = new Set([...optedOut, ...boughtThisRound]);
  const startIdx = eligibleOrder.indexOf(afterActorId);
  if (startIdx === -1) {
    return eligibleOrder.find((id) => !excluded.has(id)) ?? null;
  }
  for (let offset = 1; offset <= eligibleOrder.length; offset += 1) {
    const candidate = eligibleOrder[(startIdx + offset) % eligibleOrder.length]!;
    if (!excluded.has(candidate)) {
      return candidate;
    }
  }
  return null;
}

function nextInList(list: readonly string[], afterActorId: string): string | null {
  if (list.length === 0) {
    return null;
  }
  const idx = list.indexOf(afterActorId);
  if (idx === -1) {
    return list[0] ?? null;
  }
  return list[(idx + 1) % list.length] ?? null;
}

export function createAuctionState(
  eligibleOrder: readonly string[],
  discountPlantNumber: number | null,
): AuctionState {
  const order = [...eligibleOrder];
  return {
    phase: order.length > 0 ? 'await-nomination' : 'complete',
    eligibleOrder: order,
    optedOut: [],
    boughtThisRound: [],
    nominator: null,
    plantNumber: null,
    discountPlantNumber,
    highestBid: 0,
    highestBidder: null,
    activeBidders: [],
    nextActor: order[0] ?? null,
  };
}

function settleAuction(
  state: AuctionState,
  winnerId: string,
  plantNumber: number,
  price: number,
): AuctionResult {
  const boughtThisRound = [...state.boughtThisRound, winnerId];
  const nextActor = nextEligibleActor(
    state.eligibleOrder,
    state.optedOut,
    boughtThisRound,
    state.nominator ?? winnerId,
  );
  return {
    ok: true,
    state: {
      phase: nextActor === null ? 'complete' : 'await-nomination',
      eligibleOrder: [...state.eligibleOrder],
      optedOut: [...state.optedOut],
      boughtThisRound,
      nominator: null,
      plantNumber: null,
      discountPlantNumber: state.discountPlantNumber,
      highestBid: 0,
      highestBidder: null,
      activeBidders: [],
      nextActor,
    },
    settled: { winnerId, plantNumber, price },
  };
}

export function applyAuctionCommand(
  state: AuctionState,
  command: AuctionCommand,
): AuctionResult {
  if (state.phase === 'complete') {
    return { ok: false, reason: 'auction round is complete' };
  }
  if (command.actorId !== state.nextActor) {
    return { ok: false, reason: `expected actor ${state.nextActor}, got ${command.actorId}` };
  }

  switch (command.type) {
    case 'nominate': {
      if (state.phase !== 'await-nomination') {
        return { ok: false, reason: 'nominate is only allowed in await-nomination phase' };
      }
      if (!Number.isSafeInteger(command.bid)) {
        return { ok: false, reason: 'bid must be a safe integer' };
      }
      const minBid = minimumBid(command.plantNumber, state.discountPlantNumber);
      if (command.bid < minBid) {
        return { ok: false, reason: `bid ${command.bid} is below minimum bid ${minBid}` };
      }
      const excluded = new Set([...state.optedOut, ...state.boughtThisRound]);
      const activeBidders = state.eligibleOrder.filter((id) => !excluded.has(id));
      if (activeBidders.length === 1) {
        return settleAuction(state, command.actorId, command.plantNumber, command.bid);
      }
      const nextActor = nextInList(activeBidders, command.actorId);
      return {
        ok: true,
        state: {
          phase: 'await-bid',
          eligibleOrder: [...state.eligibleOrder],
          optedOut: [...state.optedOut],
          boughtThisRound: [...state.boughtThisRound],
          nominator: command.actorId,
          plantNumber: command.plantNumber,
          discountPlantNumber: state.discountPlantNumber,
          highestBid: command.bid,
          highestBidder: command.actorId,
          activeBidders,
          nextActor,
        },
      };
    }

    case 'bid': {
      if (state.phase !== 'await-bid') {
        return { ok: false, reason: 'bid is only allowed in await-bid phase' };
      }
      if (!Number.isSafeInteger(command.amount)) {
        return { ok: false, reason: 'bid amount must be a safe integer' };
      }
      if (command.amount <= state.highestBid) {
        return { ok: false, reason: `bid ${command.amount} must exceed highest bid ${state.highestBid}` };
      }
      const nextActor = nextInList(state.activeBidders, command.actorId);
      return {
        ok: true,
        state: {
          ...state,
          eligibleOrder: [...state.eligibleOrder],
          optedOut: [...state.optedOut],
          boughtThisRound: [...state.boughtThisRound],
          activeBidders: [...state.activeBidders],
          highestBid: command.amount,
          highestBidder: command.actorId,
          nextActor,
        },
      };
    }

    case 'passBid': {
      if (state.phase !== 'await-bid') {
        return { ok: false, reason: 'passBid is only allowed in await-bid phase' };
      }
      const remaining = state.activeBidders.filter((id) => id !== command.actorId);
      if (remaining.length === 1) {
        return settleAuction(
          state,
          state.highestBidder ?? remaining[0]!,
          state.plantNumber!,
          state.highestBid,
        );
      }
      const actorIdx = state.activeBidders.indexOf(command.actorId);
      let nextActor: string | null = null;
      for (let offset = 1; offset <= state.activeBidders.length; offset += 1) {
        const candidate = state.activeBidders[(actorIdx + offset) % state.activeBidders.length]!;
        if (candidate !== command.actorId) {
          nextActor = candidate;
          break;
        }
      }
      return {
        ok: true,
        state: {
          ...state,
          eligibleOrder: [...state.eligibleOrder],
          optedOut: [...state.optedOut],
          boughtThisRound: [...state.boughtThisRound],
          activeBidders: remaining,
          nextActor,
        },
      };
    }

    case 'optOutOfAuctions': {
      if (state.phase !== 'await-nomination') {
        return { ok: false, reason: 'optOutOfAuctions is only allowed in await-nomination phase' };
      }
      const optedOut = [...state.optedOut, command.actorId];
      const nextActor = nextEligibleActor(
        state.eligibleOrder,
        optedOut,
        state.boughtThisRound,
        command.actorId,
      );
      return {
        ok: true,
        state: {
          phase: nextActor === null ? 'complete' : 'await-nomination',
          eligibleOrder: [...state.eligibleOrder],
          optedOut,
          boughtThisRound: [...state.boughtThisRound],
          nominator: null,
          plantNumber: null,
          discountPlantNumber: state.discountPlantNumber,
          highestBid: 0,
          highestBidder: null,
          activeBidders: [],
          nextActor,
        },
      };
    }
  }
}
