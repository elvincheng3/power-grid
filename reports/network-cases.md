# NET-QUOTE acceptance packet

Status: red-confirmed, pending integration. The module has no enabled game configuration.

## Source and expected behavior

Source: Rio Grande Games, *Power Grid: Recharged*, printed pp. 5–6, “Phase 4: Build Houses” and “Important rules to follow.” The rules require the cheapest connection from the player's network, permit paths through cities where the player does not build, forbid use of cities/connections outside the selected playing zone, and charge route costs again for each new city. The first city costs only its house charge. `quoteConnection` returns connection cost only; it does not include the destination's 10/15/20 house charge.

The publisher identifies Recharged as its updated edition on its [game page](https://www.riograndegames.com/games/power-grid-recharged/); the source rules are the [publisher's Recharged manual](https://www.riograndegames.com/wp-content/uploads/2018/12/Power-Grid-Recharged-Rules.pdf). The local text used for page/paragraph review is `/tmp/power-grid-recharged.txt`.

## Finite oracle domain

The independent oracle is Floyd–Warshall over only enabled cities and edges. Expected multi-source cost is the minimum finite pair distance from any owned city. An empty owned set expects `{cost: 0, path: [destination]}` when the destination is enabled. Every non-null production result is validated as a simple path inside the selected regions, beginning at an owned city when one exists, ending at the destination, using real undirected edges, and summing to the oracle cost. Equal-cost witnesses may differ.

Three cities have distinct regions (`north`, `central`, `south`). Each of the three undirected pairs has four states: absent, weight 0, weight 1, or weight 2, yielding 64 graphs. For each graph, every nonempty region subset is enumerated. For each enabled destination, every subset of other enabled cities is used as the owned network. The tuples per graph are `Σ(k=1..3) C(3,k) × k × 2^(k−1) = 27`; the full domain is **64 × 27 = 1,728 cases**.

The exhaustive shards are disjoint by graph index: `NET-QUOTE-3NODE-00-1F` covers indices 0–31 (864 cases), and `NET-QUOTE-3NODE-20-3F` covers 32–63 (864 cases). Together they cover every graph and every applicable region/destination/owned subset tuple exactly once.

## Named cases

- `NET-QUOTE-001-MANUAL`: route via an unowned transit city beats a direct route.
- `NET-QUOTE-001-EXHAUSTIVE-3NODE`: both complete all-pairs oracle shards.
- `NET-QUOTE-001-REGION-BOUNDARY`: excluded city/edge cannot supply a cheaper route.
- `NET-QUOTE-001-TRANSIT-OCCUPANCY`: city not owned by the caller remains usable as transit; occupancy is absent from this graph API.
- `NET-QUOTE-001-ORIGIN-MINIMUM`: choose the cheapest among multiple owned origins and quote routes again for each destination.
- `NET-QUOTE-001-INVALID`: invalid/duplicate identifiers, negative or unsafe weights, already-owned destination, invalid selected-region ownership, and unsafe route sum throw `RangeError`.
- Overflow scope: only an unsafe cheapest result is an error. An overflowing detour does not invalidate a safe minimum; parallel undirected entries use their minimum weight.
- `NET-QUOTE-001-IMMUTABILITY`: input board and arrays remain unchanged.

## Exclusions

This is a synthetic three-node domain, not the board-content domain or all Recharged city/region configurations. It does not validate destination occupancy slots or add the house-entry charge. The graph API does not accept other players' occupancy; the transit test records the resulting behavior expected from this API boundary. Manual graph examples are not encoded as exact map fixtures because this packet has no verified map transcription.
