# Power Grid: Recharged — parallel implementation and validation plan

Status: proposed execution plan, not an active implementation run. This adopts the [design](implementation-design.md) and [testing contract](rules-testing-plan.md). Their scope, minimal dependency requirements, and coverage gates remain in force.

## Operating model

Use four active agents: one coordinator and three workers. Parallelize independently testable rule slices; integrate continuously through one owner of shared contracts and phase orchestration. Roles rotate between packets, so the author of a rule's expected results does not implement that rule or approve its own oracle.

The unit of work is a **packet**: a small behavior with source references, executable acceptance tests, exclusive file ownership, and an explicit handoff. A packet should finish in one focused work session. Split it when it requires changing several unrelated rule families. Do not delegate “implement the whole engine” or “write all tests.”

| Slot | Responsibility | Completion evidence |
| --- | --- | --- |
| Coordinator | Maintain contracts, assign packets, own integration, resolve dependencies, run combined checks | Accepted handoffs, integrated regression results, configuration gates |
| Worker A | Current specification/test packet or implementation packet | Source-linked cases and red evidence, or implementation and green evidence |
| Worker B | A separate implementation or reference-model packet | Independent algorithm/data checks, or implementation and green evidence |
| Worker C | Another ready packet; often validation, data review, or UI work | Review findings, mutation results, interaction tests, or tested UI slice |

Keep a small backlog of reviewed test packets ahead of implementation. Once it exists, all three workers can implement separate modules concurrently; previously authored tests and coordinator review preserve separation. When the backlog runs low, assign a worker to test authoring again. Three busy implementations with no independent validation is not the objective.

## First establish the boundaries

The coordinator owns the project scaffold: TypeScript compilation, built-in Node test commands, shared command/event/state types, fixture format, store interface, and rule-report format. Agree on signatures and error semantics before launching dependent modules. The scaffold may expose minimal unimplemented domain entry points so behavioral tests can fail meaningfully; it must not invent game behavior.

Proposed layout, to be created during bootstrap:

```text
src/contracts/                 coordinator-owned shared types
src/engine/<module>/          one implementation owner per packet
src/engine/dispatch.ts        coordinator-owned composition
src/content/                  verified game data, separately assigned
src/server/                   HTTP, sessions, command processing
src/stores/                   memory/SQLite/provider adapters
src/web/                      browser UI
spec/rules/<family>.json      atomic rules and decision tables
spec/content/                 independent transcription/check records
tests/rules/<family>/         independently authored rule tests
tests/reference/              independent algorithms and models
tests/integration/            cross-module and persistence tests
tests/pending/<packet>/       executable red cases awaiting integration
reports/                      generated evidence; exclude private game data
```

Use the existing shared workspace with exclusive paths by default. Two agents must never edit the same file concurrently. The coordinator alone changes package scripts, lockfiles, shared types, test discovery, and dispatch. Workers request contract changes with a concrete proposed diff and affected consumers; they do not patch around an incompatible interface. The coordinator pauses affected consumers, lands the change, and reruns their contract checks before resuming them.

If isolated worktrees are introduced later, retain the same ownership rules and require each packet to name its base revision. Do not rely on worktree isolation to resolve semantic conflicts. Version-control setup is coordinator-owned; workers must not reinitialize the repository or change its remotes.

Publish each integrated incremental packet as a PR, following [the contribution workflow](../CONTRIBUTING.md). The coordinator owns shared-branch operations and PR publication; workers provide scoped changes and validation evidence. An integrated packet is not considered published until its PR URL is recorded. Do not merge without explicit project-owner authorization.

## Dependency graph and initial packets

```mermaid
flowchart TD
  B[Bootstrap and shared contracts] --> R[Rule register and verified content]
  R --> O[Ordering and setup]
  R --> I[Inventory and resource transactions]
  R --> N[Graph quotes and construction]
  R --> M[Market resolver]
  I --> P[Production and scoring]
  O --> A[Auctions]
  M --> A
  A --> F[Round and step orchestration]
  N --> F
  P --> F
  F --> T[Trust and complete map/option integration]
  B --> S[Store and HTTP contracts]
  B --> U[UI against protocol fixtures]
  S --> E[End-to-end play and recovery]
  U --> E
  T --> E
```

This is a scheduling graph, not permission to defer rule nuances. Map/Trust hooks and their tests must be specified before the modules they affect. Their full composition can land later. Setup also depends on the market/content contracts; construction depends on inventory-independent cost and occupancy contracts. Track those finer edges in the packet board.

| Packet | Scope | Acceptance focus |
| --- | --- | --- |
| BOOT | Build/test harness, shared public contracts, packet/report schemas | Runnable commands; schema validation; no hidden gameplay implementation |
| RULES | Partition all source paragraphs/components into atomic rule IDs | Complete source inventory; applicability and ambiguity records; review before dependent code |
| DATA | Content transcription and independent audit | Exact provenance; schema and value comparison; missing inputs explicitly blocked |
| ORDER | Ordering and setup decisions | Independent expected ordering/setup states and invalid configurations |
| INV | Inventory allocation and resource transactions | Finite allocation domains, conservation, rejection atomicity |
| NET | Graph costs and ordered construction | Independent all-pairs oracle, path witnesses, intermediate-plan validation |
| MARKET | All centralized draw/market operations | Every draw context, effect ordering, exhaustion, map hooks |
| PROD | Production feasibility and terminal ranking | Independent search oracle, activation/allocation domains, result witnesses |
| AUCTION | Auction state machine using the market contract | Eligibility, decision scopes, settlement, ownership-resolution sequences |
| ROUND | Boundary transitions and phase composition | Independent scheduling model; coincident effects; replay |
| VARIANTS | Trust, both maps, optional starting configuration composition | Every supported configuration and policy interaction |
| STORE | Memory/SQLite commit contract and recovery | Concurrent revisions, idempotent retries, injected failures |
| HTTP | Minimal polling API and seat sessions | Authorization, projection, durable acknowledgement, stale-state behavior |
| UI | Decision panels and local drafts | Every waiting state operable; stale/error/reconnect flows |
| RELEASE | Complete-game runs and evidence aggregation | Coverage gates from the testing plan, including incomplete enumeration reports |

These are work families. Split RULES, DATA, VARIANTS, UI, and other large families into source-bounded child packets before assignment. Never mark a family complete based on one child packet.

## Four-slot schedule

Use completion gates rather than optimistic calendar estimates. The coordinator fills ready slots from this schedule; a blocked packet does not occupy a worker indefinitely.

| Wave | Coordinator | Worker A | Worker B | Worker C | Exit gate |
| --- | --- | --- | --- | --- | --- |
| 0: bootstrap/specification | Harness and contracts | Source inventory and atomic rules | Content transcription | Independent source/content review and decision cases | Contracts compile; source register reviewed; dependent data verified or explicitly blocked |
| 1: independent test backlog | Review contracts and source coverage | ORDER/INV acceptance cases | NET/MARKET acceptance cases | Independent reference oracles and production cases | Ready packets have reviewed expected outcomes and meaningful red runs |
| 2: gameplay foundation | Integrate and review small handoffs | NET implementation from B's tests | ORDER/INV implementations from A's tests | MARKET implementation from B's tests | Independent tests green; relevant interactions and mutations pass |
| 3: composition | Own dispatch and integration | AUCTION tests, then PROD implementation | PROD tests, then AUCTION implementation | ROUND tests, then STORE implementation | Source-derived tests precede code; auction/production/store seams pass |
| 4: playable path | Integrate orchestration and review | ROUND implementation | HTTP/session tests and implementation | UI tests and implementation against protocol fixtures | One real configured game completes and survives restart |
| 5: full scope and adversarial validation | Release/configuration gates | VARIANTS implementation from reviewed cases | Independent variant cases and interaction attacks | Exhaustive shards, mutation analysis, recovery checks | Every advertised configuration meets the testing contract |

In waves 2 and 3, test authors exchange packets before implementation. In wave 4, HTTP/UI may be authored by their respective implementers as adapter TDD, but a different agent must review security/projection expectations. Game-rule oracles continue to have separate authors. The independent review of ROUND tests is the coordinator's responsibility before its implementation starts.

The market resolver owns draw effects; auction and round modules call its frozen contract rather than independently reimplementing replacement/transition behavior. The coordinator owns phase-boundary composition. MARKET, AUCTION, and ROUND implementations proceed in that dependency order even while unrelated modules proceed concurrently.

Pre-author variant acceptance cases during earlier backlog work where capacity permits. UI can move earlier against stable protocol fixtures; it must not depend on inventing missing engine behavior. Provider deployment is a final small adapter task, not a parallel infrastructure program.

## Packet handoff contract

Every assignment supplies the same fields:

```text
Packet ID and goal:
Source/rule IDs and supported configurations:
Prerequisite packet revisions:
Owned paths (exclusive) and read-only dependencies:
Public inputs/outputs, errors, and state/effect order:
Acceptance case IDs and independent oracle owner:
Finite domains/bounds and required evidence:
Commands to run:
Explicit non-goals:
Handoff: changes, red/green evidence, findings, blockers, next owner
```

A worker reports `specified`, `red-confirmed`, `implemented`, `reviewed`, or `blocked`. Only the coordinator marks `integrated`. Tests living on a feature branch or in a pending directory are not evidence that the integrated game passes.

The test author must calculate expected results without using production helpers. Give the implementer the reviewed contract and tests; keep a separate reviewer-authored challenge set for additional validation. Hidden cases complement the agreed specification and must not introduce undocumented behavior.

On handoff, the coordinator reruns tests from the integrated tree; it does not rely on a worker's “all green” message. Include source IDs, exact commands, engine/content/test versions, seeds, shard counts, and unexplained survivors in the evidence. Fixes begin with a reproducer. An implementer cannot weaken a failing expectation to make its code pass; a specification correction requires source evidence and independent review.

## Keep integration green without hiding failures

During shared-workspace development, executable red tests can live in `tests/pending/<packet>/` with an explicit targeted command. The packet manifest must list them, and the coverage report must show them as pending/unimplemented. They are not ignored or counted as passing. The default stable suite excludes pending cases only while the associated configuration is disabled.

When the implementation is green, the coordinator moves/enables those tests in normal discovery together with the implementation, runs module and affected integration suites, and updates the register. Release gates reject pending tests or blocked rule IDs for any advertised configuration. This preserves the TDD red evidence while keeping the integrated supported scope honest.

## Continuous independent validation

At each seam, assign the agent who did not implement it to write or run the challenge cases. Prioritize auctions ↔ markets, construction ↔ boundaries, inventories ↔ production, variants ↔ shared rules, and accepted commands ↔ durable state. The coordinator owns shared integration files; workers submit new fixtures in exclusively assigned files.

Run fast regressions on every handoff. Run deterministic exhaustive suites as versioned, resumable shards with no overlap/gaps; assign workers shard ranges rather than duplicating the same search. A final coordinator job verifies counts and aggregates results. Seeded exploration, bounded models, mutation results, and complete enumeration each keep their own labels and completion criteria.

An agent saying a rule is covered is a claim to check, not independent proof. Review source interpretation as well as code. Require a second source-to-register pass to find omitted requirements; test coverage tools cannot discover a rule absent from both code and tests. Escalate missing component material as a specific data dependency, while continuing unaffected work.

## Starting the swarm

The first run should create BOOT plus three source/data child packets, not launch four agents against the entire game. Once their gate passes, queue reviewed rule tests, then start independent implementations. Keep at most one active writer per path and one owner per cross-cutting transition. Reassign idle slots to ready validation work instead of increasing concurrency beyond the available four slots.

At the end of each wave, publish a short status: playable supported configurations, integrated packets, unresolved rules/data, failed or pending checks, and the next critical dependency. Do not estimate “percent complete” from agent activity or raw test count.
