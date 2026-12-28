// Independent finite-domain reference for ORDER. This deliberately uses only
// the manual's two explicit ranking keys and treats equality on both keys as
// an equivalence class because the source gives no further tie-breaker.
export function expectedOrder(players) {
  return [...players]
    .sort((left, right) => right.cities - left.cities
      || right.highestPlant - left.highestPlant)
    .map(({ id }) => id);
}
