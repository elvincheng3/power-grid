# Power Grid: Recharged — rules engine and online multiplayer design

Status: proposed implementation design. Edition selected by the project owner: **Power Grid: Recharged**. Reviewed December 27, 2026. The repository was empty when this document was written; there is no existing application or infrastructure to preserve.

## Target and source of truth

Build a browser game with an authoritative server, durable games, private invite lobbies, reconnect support, and reproducible adjudication. A room must identify its edition, map, player count, optional rules, and engine version before anyone readies up. Lock that configuration when play starts.

Development priorities: **rules correctness through test-driven development, minimal dependencies, and portability to free compute**. Hosting is a replaceable adapter. The [rules testing plan](rules-testing-plan.md) defines the test-first workflow, exhaustive coverage obligations, and release gates. This is a design, not an implemented or passing test suite.

The [swarm execution plan](swarm-execution-plan.md) organizes implementation into four active agent slots, independently authored test packets, exclusive file ownership, and continuous integration gates.

The rules baseline is the publisher’s [Recharged English manual](https://www.riograndegames.com/wp-content/uploads/2018/12/Power-Grid-Recharged-Rules.pdf). Page references below use the printed page numbers. The [publisher’s game page](https://www.riograndegames.com/games/power-grid-recharged/) identifies Recharged as an updated edition; the [original manual](https://www.riograndegames.com/wp-content/uploads/2022/11/PowerGrid.pdf) is comparison material, not a fallback specification. Do not silently combine editions.

A concise rules checkpoint from the Recharged manual, pp. 3–10:

Order uses cities, then highest plant; reorder after first auctions. Purchases/building reverse order; bidding follows seating. Auction-pass and phase-opt-out differ. One purchase per round; three owned plants. Scrap an older plant; preserve legal fuel. Discount minimum: 1; a lower replacement is discarded and cancels discount; an unsold discounted plant leaves after auctions. Fuel storage: twice consumption, hybrids share capacity; operation consumes a complete batch. Connections use cheapest paths inside selected regions, including transit cities; routes are paid again. Occupancy: 1/2/3; entry: 10/15/20. Step 2 waits until bureaucracy; Step 3 waits until the next phase. Apply skipped Step 2 changes first. Market: 4+4, then six auctionable plants. USA reserve coal costs 8; Germany stops uranium refill after purchase of 39. Finish building before scoring; no final income. Rank powered cities, then cash. Trust has scripted actions, not ordinary player choices.

Consult the linked manual for the complete rule text and the boundary cases referenced below. This document specifies how to encode and verify those rules rather than replacing the manual.

## Rules coverage and traceability

Keep a checked-in rule register. Each atomic requirement needs a source page and paragraph, applicability conditions, expected outcomes, boundary partitions, independent test cases, implementation symbol, and review status. Write its failing tests before its implementation. A single happy-path test does not satisfy a rule. The table is the initial module boundary and review checklist; it is not a claim that these features already exist.

| Module | Manual pages | Implementation responsibility | Required fixture groups |
| --- | --- | --- | --- |
| Setup | 2–3 | Validate room configuration; construct a reproducible initial state from a versioned setup recipe | All supported player counts; invalid region sets; setup draw order |
| Ordering | 4–5 | Maintain independent seating, round-order, and action-cursor structures | Opening round; tied networks; skipped/ineligible participants |
| Auctions | 4–5 | Explicit nomination, bidding, settlement, and ownership-resolution states | Both pass scopes; different winners; ownership resolution; discount branches |
| Inventory | 3, 5 | Typed resource ledgers, allocation validation, and atomic transfers | Capacity boundaries; compatible allocations; rejected partial mutations |
| Construction | 5–6 | Graph quotes and ordered construction transactions | Alternate routes; transit nodes; zero-weight edges; ordered batches |
| Production | 6–7 | Validate a production plan; calculate its outcome | Alternative plans; resource allocation; intentional lower output |
| Markets | 3–4, 7–8 | Centralize draw, sort, removal, refill, and exhaustion behavior | Every draw context; reserve limits; map hooks |
| Step transitions | 7–8 | Schedule changes and execute boundary work exactly once | Every trigger context; skipped steps; coincident triggers |
| Final resolution | 8 | Compute a result from the terminal position | Triggering player loses; ties; unpowered network size |
| Trust | 9–10 | Deterministic special participant with its own setup and scripted actions | Setup placement; acquisition; fuel selection; blockers; exhausted supply |
| Starting-city option | 3, 5, 9 | Dedicated setup and construction policy | Shared markers; delayed starts; Trust interaction |

Recharged must have its own policies for setup, auctions, market maintenance, map behavior, and two-player play. A future classic mode should be a separate, tested ruleset package. Avoid scattered `if (classic)` branches.

## Engine architecture

Use TypeScript for a shared domain package and a thin Node.js backend. The domain package has zero runtime dependencies; use built-in `node:test` and `node:assert/strict` after compilation. TypeScript and its type declarations are development dependencies. Start with `node:http`, browser `fetch`, and static assets served by the same process; introduce a library only for a concrete need. Keep provider SDKs in optional deployment adapters. The browser may use the domain package for previews, but the server independently validates every command. Keep the engine free of database, network, browser, and wall-clock dependencies:

```ts
decide(state, command, context): DomainEvent[] | RuleError
evolve(state, event): GameState
project(state, viewer): PlayerView
legalActions(state, viewer): ActionDescriptor[]
```

`context` supplies authenticated identity, recorded random outcomes when necessary, and a validated server timestamp for room policies. It never accepts a client-selected actor identity. Domain decisions must be reproducible from the persisted state and inputs.

Use a state machine with explicit waiting states:

```mermaid
flowchart LR
  Lobby --> Setup --> Order[Determine order]
  Order --> Auctions --> Resources --> Construction
  Construction --> Boundary{Building phase complete}
  Boundary -->|Continue| Bureaucracy --> Order
  Boundary -->|Game ending| FinalResolution --> Finished
```

The diagram omits internal substates. Auctions need `AwaitNomination`, `AwaitBid`, and `AwaitPlantResolution`; other phases need a participant cursor. Boundary processing runs until the next human decision or a terminal state. Put an iteration guard around this processing so a faulty transition cannot hang a worker.

Store the active step separately from the round phase. Maintain a typed pending-transition record with its trigger, effective boundary, and completion flags. A threshold observation must not directly rewrite unrelated phase behavior. All changes to a market go through one resolver that accepts a draw context; this is where phase-dependent draw effects belong.

Keep transitional states explicit and valid. For example, a pending acquisition may exist separately from the stable owned-plant collection while the player resolves inventory choices. A crash during that choice must resume the same choice, without a second payment or draw. If a rule requires a replacement to be visible before a choice, persist the replacement before exposing that choice; do not delay it for implementation convenience.

### State model

| Record | Important fields |
| --- | --- |
| Game | ID, status, revision, ruleset version, data version, map, options, round, phase, active step, pending transitions |
| Participants | Seat ID, account ID, role, round-order rank, cash, owned plants, fuel allocation, connected cities |
| Auction | Nominator, plant, highest bid, bidder, active bidders, next seat, per-round eligibility, resolution status |
| Plant system | Current/future market, discount identity/status, server-only draw order, removed cards, pending acquisition |
| Resource system | Individual priced slots, reserve quantities, participant holdings, map-policy state |
| Board | Selected regions, city occupants with slot identities, Trust markers, starting markers |
| Interaction | Required decision, allowed actor, interaction generation, optional deadline, timeout-policy version |
| Result | Ranking groups, component scores, terminal revision, adjudication version |

Represent currency, quantities, graph weights, bids, and output as nonnegative integers with explicit upper bounds. Do not use floating-point arithmetic. Derive city totals from city ownership, or verify cached totals after every mutation.

### Data needed beyond the manual

The manual is not a complete machine-readable content pack. We still need verified plant definitions, both map graphs, region adjacency, resource-slot layouts, payment values, refill-card values for each supported configuration, and setup parameters. Do not guess missing values from examples or fill missing Recharged data with classic values.

Store these as versioned JSON or TypeScript data with stable IDs and provenance. Validate every graph edge against the board, every plant against its card, and every table against its corresponding component. Use a separate visual layer for city coordinates and illustrations. A rules correction should not require changing an SVG.

Require independent transcription review before claiming exact support. Keep a manifest of incomplete datasets; disable affected room configurations with a clear explanation until complete.

### Algorithms and decision handling

**Auction scheduling.** Use an ordered eligible-seat ring and separate phase eligibility from current-auction participation. Persist the original nominator independently of the highest bidder. Name commands `PassBid` and `OptOutOfAuctions` so transport handlers cannot confuse their scope. Resolve settlement as one domain operation; log transfers and draws as its ordered events. Verify all auction branches against the register before exposing multiplayer auctions.

**Resource transactions.** A purchase command includes requested quantities and a complete resulting allocation. Price it from the current slot ledger on the server, then validate the resulting allocation and debit atomically. Permit resource rearrangement through a standalone command, including outside the actor’s normal turn where allowed by the rules. Serialize it like any other command; it must never alter quantities or invalidate a pending production/acquisition decision. Project legal destination capacities to help the UI explain failures.

**Graph calculation.** Use multi-source Dijkstra over the enabled graph for connection quotes. Return a path witness with the cost so the client can highlight the route. A construction plan is an ordered list of destinations. Simulate it on a scratch state, validate every intermediate result, then commit the entire plan. This makes previews explainable and prevents a later invalid item from partially spending the player’s money. A saved quote is advisory: revalidate against the submitted revision.

**Production planning.** Enumerate plant activation subsets and compatible resource allocations to provide suggestions; the player still submits the chosen plan. Validate the submitted plan independently. Use the same feasibility solver for terminal scoring so UI estimates and adjudication cannot disagree. Keep a witness allocation in the result for inspection. Final resolution must have its own transition path, separate from ordinary income processing.

**Map and Trust policies.** Expose narrow hooks such as `resourceSource`, `onPlantAcquired`, `onHumanConstruction`, and `scheduledParticipantAction`. Record policy state in the game, not process memory. Trust actions should use these typed commands and emit normal events, while bypassing human-choice handlers. Test the prescribed action ordering, including setup. Do not substitute a strategic AI for this participant.

**Boundary processing.** Centralize end-of-auction, end-of-building, and end-of-round operations. Test combinations, not only individual triggers: a scheduled change, a replacement draw, and a terminal condition can collide. Document the exact event order beside its source paragraph. An exhausted deck or an empty market must yield a legal state rather than an infinite refill loop.

## Minimal multiplayer backend

Use short HTTPS requests for commands and revision-based polling for updates. This works without long-lived connections or background workers. Serve the frontend and API from the same origin initially. Poll only while a game is open, slow down in background tabs, back off on errors, and stop when the game ends. Polling frequency is configurable to fit free request quotas. WebSockets or server-sent events can be added as transport adapters later.

```json
{
  "commandId": "client-generated-uuid",
  "expectedRevision": 42,
  "interactionId": "decision-generation-id",
  "type": "Bid",
  "payload": { "amount": 37 }
}
```

Keep the initial API small: create/join room, ready/start, submit command, and fetch the caller's projected view. A view response carries its revision; a poll at an unchanged revision returns no new game content. Treat persistence as authoritative even when the process caches a game.

Each mutation authenticates the caller, checks seat ownership, validates input, and runs one atomic persistence operation:

1. Return the saved receipt if this command was already accepted; reject reuse with different content or identity.
2. Check the expected revision and interaction generation.
3. Run the engine and its invariants.
4. Commit the new snapshot, ordered events, and receipt together, conditional on the original revision still matching.
5. Acknowledge only after durable commit. Other players discover the new revision through polling.

A conflicting concurrent command receives a stale-state response and must refresh. A lost acknowledgement can be retried safely. A crash after commit cannot lose an accepted action. No notification outbox, message broker, or fanout service is needed for polling.

### Persistence boundary

Define one narrow store interface around `load`, `create`, and atomic `commit(expectedRevision, snapshot, events, receipt)`. Identity/seat records belong in the same durable store. Run the same adapter contract tests against every implementation.

| Adapter | Use | Dependencies and constraints |
| --- | --- | --- |
| In-memory | Fast unit tests and disposable demos | No recovery guarantee; never present it as durable multiplayer |
| SQLite | Local development or a host with persistent disk | One database file; use built-in `node:sqlite` on a pinned, tested runtime supporting the needed API |
| Remote transactional database | Free compute with ephemeral disk | One external store and one driver; PostgreSQL is an option, not an engine requirement |
| Integrated provider storage | A serverless deployment | Provider-specific adapter outside the domain package; preserve atomic commits and revision checks |

Node documents its built-in SQLite API in [the runtime documentation](https://nodejs.org/api/sqlite.html). Verify availability and stability for the exact supported Node version before choosing it; the local development runtime and a hosting runtime may differ.

Keep the schema small: games/snapshots, events, command receipts, and seat sessions. A receipt must remain available throughout the retry window; define retention explicitly. Pin engine and content versions for each game, record random outcomes for deterministic replay, and support a versioned export/import format for moving hosts. Exports containing hidden state are administrative data, not public replay downloads.

Never store the only copy of a game on temporary compute disk. If a persistent store is unavailable, fail durable room creation clearly rather than silently degrading to a disposable game. Avoid process-local mutexes as the only concurrency control: overlapping requests or replacement instances must still be safe.

## Visibility, trust, and room policies

Create a written visibility contract before implementing projections. Distinguish public board information, the seat’s private information, and server-only setup/deck material. Settle any tabletop visibility ambiguities in the rule register; treat a different visibility choice as an explicit room variant.

Serialize from an allowlist. Never send the internal snapshot, deck seed, hidden removed cards, or internal event log to a browser, including spectators. Do not accidentally leak private values through error messages, telemetry, replay downloads, or action descriptors. Use the same projection layer for initial loads, reconnects, and broadcasts.

Use server-generated randomness for initial setup and record outcomes privately for replay. Keep hidden information out of client assets. The ordinary secure implementation of sessions, TLS, and random-number generation is sufficient; do not build a custom security protocol.

For the first release, use invite-only lobbies, seat-bound sessions, explicit readiness, persistent matches, and pause/resume on disconnect. A returning session reclaims its seat. Guest seats with securely issued, durable session credentials avoid requiring a hosted authentication service; full accounts can be added later. The host cannot read hidden state or alter cash. Freeze join/leave seat changes after setup; make abandonment an explicit recorded outcome rather than inventing rules for removing a player midgame.

Timers, automatic passes, forfeits, bots, and undo are online product policies, not assumptions to hide inside the rules engine. Start with untimed private rooms. If timed rooms are added, show the policy before readiness, persist deadlines, and bind every timeout job to its decision generation. A delayed job must do nothing after the decision changes. Decisions requiring mandatory choices need a specified timeout policy; blindly submitting “pass” is insufficient.

Keep confirmed play irreversible in the initial version. Allow freely editable local plans before submission. A future consensus undo feature must account for revealed information and rewind all related state and random outcomes.

## What players would see

The lobby shows the exact configuration and connection state. The game screen shows the map, markets, player order, phase/step, actionable decision, and a public action history. Clearly label whether the current order is seating order or round order.

The active decision panel contains only relevant controls. For auctions it shows the next actor and the consequences of each pass action. For resources and construction it shows a draft plan, an itemized quote, and a confirmation control. For production it previews the selected plan’s result. While waiting, other players can inspect public information and prepare local drafts.

Display server rejection reasons beside the affected control and refresh after stale-state errors. Reconnect should restore the exact pending decision, including acquisition-resolution choices. A finished game shows the scoring witnesses and ranking groups, making an unexpected winner explainable.

## Free hosting, kept replaceable

Target any host that can run the selected Node version or a small container, accept HTTPS requests, supply environment secrets, and reach a durable store. Use one process, a configurable port, and a health endpoint. Static-only hosts cannot run the authoritative backend; restricted edge runtimes need a thin adapter. “Any free host” means portability across compatible services, not that every free product has identical capabilities.

Options checked against official documentation on December 27, 2026:

| Free option | Fit and tradeoff |
| --- | --- |
| Render free web service + Neon free database | A conventional Node deployment with an external durable store. Render sleeps on idle and loses local files; its free database expires, so do not use that database for ongoing games. Neon offers a quota-limited free plan. [Render limits](https://render.com/docs/free), [Neon plan](https://neon.com/pricing) |
| Cloudflare Workers + SQLite-backed Durable Objects | Integrated compute/storage on a quota-limited free plan; requires a runtime adapter rather than running the Node server unchanged. Keep this optional to preserve portability. [Durable Objects free-plan limits](https://developers.cloudflare.com/durable-objects/platform/pricing/) |

Use Render plus a remote store as the straightforward Node reference deployment, with no provider calls in the engine. Compare it with the integrated option only when deploying. Recheck eligibility, quotas, storage retention, and sleep behavior then. Stay on free plans, expose quota failures clearly, and do not depend on synthetic keepalive traffic. There is no promise of unlimited capacity or permanent free-tier availability.

## TDD delivery order

The detailed acceptance contract is in [rules-testing-plan.md](rules-testing-plan.md). Follow red → green → refactor for every behavior; the rulebook supplies the specification and independently calculated fixtures supply the oracle.

1. **Specify before implementing.** Finish the atomic rule register and content manifest. Review test cases, applicability, and expected outcomes. Ambiguous rules remain blocked until resolved from authoritative material.
2. **Build the headless engine through failing tests.** Add the smallest rule slice at a time, then its implementation. Cover all advertised configurations, including both maps and two-player play, before declaring base-game completion. Staging a subset is acceptable only if unsupported choices remain disabled.
3. **Add multiplayer through contract tests.** Start with HTTP polling and an in-memory adapter for tests; then prove durable commits, retries, concurrency, and restart recovery against SQLite and the selected deployment store.
4. **Add the browser through interaction tests.** Verify that every required decision can be made, errors are understandable, and reconnect restores play. Keep adjudication on the server.
5. **Release only with coverage evidence.** Require complete rule traceability, exhaustive declared finite-domain runs, transition/boundary coverage, independent oracle checks, mutation checks, and scripted games for every supported configuration. Report sampled exploration separately; never call it exhaustive.

The immediate next task is the rule register and its first failing tests, not hosting infrastructure. No gameplay implementation has been added by this document revision.
