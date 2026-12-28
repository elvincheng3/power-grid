import type { OrderPlayer } from '../contracts/index.js';
/** Pending implementation seam; configuration remains disabled. */
export function orderPlayers(players: readonly OrderPlayer[]): string[] {
  return players.map(player => player.id);
}
