import type { OrderPlayer } from '../contracts/index.js';
/** ORD-002: subsequent-round ranking; exact-key ties remain equivalent.
 * Zero highestPlant is an API sentinel, not a verified component value.
 * Does not choose opening order or schedule phase transitions.
 */
export function orderPlayers(players: readonly OrderPlayer[]): string[] {
  const ids = new Set<string>();
  for (const player of players) {
    if (ids.has(player.id)
      || !Number.isSafeInteger(player.cities) || player.cities < 0
      || !Number.isSafeInteger(player.highestPlant) || player.highestPlant < 0) {
      throw new RangeError('Expected unique IDs and nonnegative safe integer ranking keys');
    }
    ids.add(player.id);
  }
  return [...players].sort((left, right) => right.cities - left.cities
    || right.highestPlant - left.highestPlant).map(player => player.id);
}
