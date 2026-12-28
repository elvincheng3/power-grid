# Visibility Contract

Status: draft contract for frontend PR 1 (`src/contracts/protocol.ts`).

This document defines what information may be serialized to browser clients via `PlayerView` and what must remain server-only.

## Data Tiers

1. **Public board & game state (visible to all seats and spectators)**
   - Room configuration (`edition`, `mapId`, `playerCount`, `options`, `engineVersion`, `contentVersion`, `locked`).
   - Current revision, round, phase, step, order display mode, and active actor seat ID.
   - Player seating index, round-order rank, connected cities, owned plants and stored fuel, cash (unless an explicit variant hides it), auction-resolution status.
   - Active board regions, city occupancy, metropolis flags, starting markers, and Trust markers.
   - Plant market (`current`, `future`, `step3Market`, `discountPlantId`, `remainingDeckCount`).
   - Resource market slot occupancy and prices, plus USA coal reserve price when applicable.
   - Auction substate, nominator, highest bid/bidder, active bidder ring, and pending acquisition plant ID.
   - Pending transition notices, public action history, and final ranking groups with witness plant lists.

2. **Seat-private state (visible only to the authenticated seat owner)**
   - `viewerSeatId`, active `interactionId`, and the caller's `legalActions` descriptors.
   - Seat session credentials are stored in durable session storage/cookies only and never echoed into `PlayerView` or history entries.

3. **Server-only hidden state (never sent to any browser, spectator, error, or export)**
   - `deckSeed` / PRNG state (`rngState`).
   - Full `drawOrder` of the power-plant deck.
   - `hiddenRemovedCards` / `removedPlantIds`.
   - `internalEventLog` and raw domain snapshots.

## Enforcement

- Serializers must construct `PlayerView` from the allowlist `ALLOWED_PLAYER_VIEW_KEYS` in [protocol.ts](../src/contracts/protocol.ts).
- Automated contract tests in `tests/bootstrap/protocol.test.mjs` recursively verify that none of `FORBIDDEN_HIDDEN_KEYS` appear in any protocol fixture payload.
- Reconnects, initial loads, and polling refreshes must all use the same projection layer.
