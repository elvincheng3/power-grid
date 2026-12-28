import type {
  InternalGameSnapshot,
  ProjectedView,
  Viewer,
} from '../contracts/projection.js';

export function projectSnapshot(
  snapshot: InternalGameSnapshot,
  _viewer: Viewer,
): ProjectedView {
  return {
    gameId: snapshot.gameId,
    revision: snapshot.revision,
    round: snapshot.round,
    phase: snapshot.phase,
    step: snapshot.step,
    marketCurrent: [...snapshot.marketCurrent],
    marketFuture: [...snapshot.marketFuture],
    discountPlantNumber: snapshot.discountPlantNumber,
    deckCount: snapshot.deck.length,
    players: snapshot.players.map((player) => ({
      id: player.id,
      cash: player.cash,
      cities: [...player.cities],
      plants: [...player.plants],
    })),
  };
}
