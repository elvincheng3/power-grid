# Power Grid: Recharged — Frontend Plan

Status: proposed plan. Created December 28, 2026 from repository review at `main` (`29d80ce`).

## Repository Baseline

- **Design & governance docs:** [implementation-design.md](implementation-design.md), [rules-testing-plan.md](rules-testing-plan.md), [swarm-execution-plan.md](swarm-execution-plan.md), [AGENTS.md](../AGENTS.md), and [CONTRIBUTING.md](../CONTRIBUTING.md).
- **Implemented engine slices (no state machine or dispatcher yet):**
  - `src/contracts/index.ts` — minimal stub (`OrderPlayer`, `RuleError`, `Step`, `capabilities` with `engineVersion: '0.0.1'`, `playableConfigurations: []`).
  - `src/engine/order.ts` — `orderPlayers` (synthetic ordering domain tested across 4 shards × 7,776 = 31,104 cases).
  - `src/engine/inventory.ts` — `canStoreFuel` (2,592 synthetic cases).
- **In-flight remote branch:** `origin/codex/network-quote-rule` (`2546e2c`) adds pending TDD network-quote specs, contracts, and stubs.
- **Missing layers:** `src/engine/dispatch.ts`, `src/content/` (blocked-incomplete in `spec/content/manifest.json`), `src/stores/`, `src/server/`, and `src/web/`.
- **Minor repo drift to clean up separately:** `README.md` still states no gameplay code exists; `spec/rules/inventory.json` still marks `INV-CAP-001` as `"status": "red"`.

## Recommended UI Stack

Start with **vanilla TypeScript compiled to browser ES modules, semantic HTML, modern CSS, native `fetch`, and inline SVG** for the board:

- Matches the zero/minimal-dependency architecture in [implementation-design.md](implementation-design.md) without introducing a bundler or framework runtime.
- Keeps the browser strictly a projection + command client (`PlayerView` allowlists and `ActionDescriptor[]`), with no rules logic or hidden state in client assets.
- Inline SVG gives crisp, accessible, interactive nodes/edges/path-witness highlights while keeping visual coordinates in `src/web/assets/` decoupled from rule graph data.
- Revisit adding a lightweight UI library only if complex interactive draft state (drag-and-drop allocation, multi-city route planning) creates concrete maintainability friction.

## Ground Rules for Every Frontend PR

- Small, independently reviewable PRs on feature branches; never commit or push directly to `main`.
- Build against frozen protocol fixtures first (`src/contracts/protocol.ts` + `tests/fixtures/protocol/`), as scheduled in [swarm-execution-plan.md](swarm-execution-plan.md).
- Keep unverified/incomplete configurations visibly disabled with clear reasons sourced from `capabilities` / `manifest.json`.
- Display server rejections beside the affected control and never fabricate authoritative outcomes in the browser.

## Phased PR Sequence

1. **PR 1 — Frontend Protocol & Visibility Contract** (`src/contracts/protocol.ts`, `docs/visibility-contract.md`, `tests/fixtures/protocol/`)
   - Define `RoomSummary`, `RoomConfig`, `PlayerView`, `ActionDescriptor`, `CommandEnvelope`, `CommandReceipt`, `StaleStateError`, and `RuleError`.
   - Write the visibility contract distinguishing public board state, seat-private info, and server-only hidden state.
   - Author static fixtures for every waiting state: lobby, `Order`, `AwaitNomination`, `AwaitBid`, `AwaitPlantResolution`, `BuyResources`, `BuildHouses`, `Bureaucracy`/production, `Finished` (with ranking groups & witness allocations), stale-revision error, and disabled/incomplete configurations.
   - Add allowlist tests confirming no hidden fields leak.

2. **PR 2 — Browser App Shell, Build Target & Fixture Harness** (`src/web/`, `tsconfig.web.json`, `scripts/`)
   - Add a minimal browser TS build target (`dist/web/`) and a tiny `node:http` dev fixture server serving `src/web/` plus mock API routes backed by PR 1 fixtures.
   - Build responsive layout shell (header with room/phase/step/revision/connection status, board/table area, sticky active-decision panel, collapsible public history drawer).
   - Add a dev-only fixture switcher for inspecting every waiting state.

3. **PR 3 — Lobby & Room Configuration Flow**
   - Create/join room UI (private invite link, guest seat session indicator, readiness toggle, host-only start control).
   - Display exact locked configuration (`edition`, `map`, `playerCount`, `options`, `engineVersion`, `contentVersion`).
   - Disable unavailable configurations with clear reasons.
   - Handle disconnect/reclaim seat and pause/abandonment banners.

4. **PR 4 — Read-Only Game Table Views**
   - **Player Order & Standings:** Explicitly label *Seating Order (clockwise)* vs. *Round Order* vs. *Reverse Round Order*; show cash, owned plants, stored fuel, and connected cities.
   - **Plant & Resource Markets:** Current (4) / future (4) / Step 3 (6) market, discount badge/status, individual priced resource slots, and USA coal reserve indicator.
   - **Public Board (SVG Layer):** Synthetic schematic graph driven by separate layout coordinates (`src/web/assets/`) with city occupancy slots (1/2/3), metropolis indicator, Trust markers, starting-city markers, and route highlighting from path witnesses. Swap in verified Germany/USA board assets once `src/content/` passes independent transcription review.
   - **Public Action History & Pending Transition Banner:** Chronological public log and explicit scheduled transition notices (e.g., Step 2 pending Bureaucracy, Step 3 pending next phase).

5. **PR 5 — Phase-Specific Decision Panels & Local Drafts**
   - Render only controls allowed by `ActionDescriptor[]`; keep public inspection and local drafts usable while waiting.
   - **Auctions:** `AwaitNomination` (plant picker, opening bid with discount min 1, `OptOutOfAuctions`), `AwaitBid` (highest bid/bidder, nominator, seating-order ring, bid stepper, distinct `PassBid` vs. `OptOutOfAuctions`), and `AwaitPlantResolution` (scrap-plant selector + fuel transfer/discard allocator with legal destination capacities).
   - **Resources (`BuyResources` + rearrangement):** Draft purchase builder + complete resulting allocation editor, itemized quote, inline conservation/capacity errors, atomic submit.
   - **Construction (`BuildHouses`):** Ordered multi-city draft list, route-cost breakdown from path witnesses, intermediate cash checks, atomic submit.
   - **Production (`Bureaucracy`):** Plant activation toggles + compatible fuel allocation editor, live powered-city/income preview matching witness format, intentional underproduction support, submit.
   - **Finished Game:** Final ranking groups, tie-break display (powered cities → cash), and expandable witness allocations.

6. **PR 6 — Transport Client, Polling, Retries & Reconnect** (`src/web/client/`)
   - Idempotent command submission with client-generated `commandId` (UUID), `expectedRevision`, and `interactionId`; safe retry on dropped network/lost ACK.
   - Revision-based polling: unchanged revision is a no-op, slow down on hidden tabs (`visibilitychange`), exponential backoff on errors, stop automatically when status is `Finished`.
   - Inline `RuleError` placement beside the affected control; `StaleStateError` refreshes view while preserving safe draft state.
   - Reconnect restores the exact pending decision (including `AwaitPlantResolution`).

7. **PR 7 — Browser Interaction, Accessibility & Visibility Tests**
   - Test every waiting state, `PassBid` vs `OptOutOfAuctions` distinction, error retention, stale-revision refresh, retry idempotency, polling backoff/stop-on-finish, and reconnect mid-acquisition.
   - Check keyboard navigation, focus management across turn/phase changes, non-color-only cues, and narrow-viewport usability.
   - Verify no hidden/server-only fields appear in DOM or browser state.

8. **PR 8 — Real Backend Integration & Verified Map Assets** *(gated on backend & content packets)*
   - Connect `ApiClient` to `src/server/` and verify end-to-end persistence across reload and restart.
   - Replace schematic SVG coordinates with independently verified Germany and USA board data.

## Dependencies & Blockers

- **Unblocked (PRs 1–7):** Protocol fixtures allow full UI implementation and interaction testing before the engine and content pack are finished.
- **Blocked (PR 8):** Requires verified `src/content/` data (Germany/USA boards, all 42 plants, refill/payment tables), engine dispatch & remaining rule modules, and `src/stores/` + `src/server/`.
- **Map Asset Status (as of December 28, 2026):** Web search identified open-source *Power Grid* implementations (`boardgamers/powergrid`, `boardzilla/powergrid`, `michaelrogers/next-powergrid`) and BoardGameGeek reference galleries, but no official publisher-licensed SVG/JSON board file for *Power Grid: Recharged*. Sandbox execution has no network access to inspect/download external repositories, and third-party classic-edition maps cannot be treated as authoritative Recharged data without independent transcription review. Keep map coordinates decoupled in `src/web/assets/` until verified assets are added.
