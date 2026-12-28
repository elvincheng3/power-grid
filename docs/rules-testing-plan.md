# Power Grid: Recharged — rules-first TDD and exhaustive coverage contract

Status: development specification. There is no engine or executable test suite yet. This plan is required by the [implementation design](implementation-design.md); it describes the evidence the future suite must produce, not evidence already collected.

For parallel work, follow the [swarm execution plan](swarm-execution-plan.md). Independence is enforced per packet: the expected-results author and gameplay implementer must differ, and another agent reviews acceptance evidence on the integrated version.

## What exhaustive means here

The requirement is complete coverage of the game's rules, including exceptions and interactions. We must not implement a feature and subsequently write tests that merely reproduce its implementation.

Every atomic requirement in the selected manual, every applicable component value, every legal/illegal decision partition, and every applicable phase/step boundary must have an independently specified expected outcome. For finite local domains that we can enumerate, run every member and report the domain and count. For large composed state spaces, use independently checked models, generated sequences, and explicit bounded exploration in addition to the rule cases.

**This does not prove correctness over every possible game history.** Exhaustive enumeration of full games is not a practical release criterion. Random testing, pairwise combinations, line coverage, and successful sample games are not substitutes for exhaustive enumeration. Reports must distinguish complete rule traceability, exhaustive finite-domain checks, bounded model exploration, and sampled exploration. Never label the last two as globally exhaustive.

An uncovered rule or applicable branch blocks the corresponding configuration. We do not lower this requirement to meet a delivery date.

## Specification comes before implementation

Use the [publisher's Recharged manual](https://www.riograndegames.com/wp-content/uploads/2018/12/Power-Grid-Recharged-Rules.pdf), with the page references in the design. Complete the register by walking the manual paragraph by paragraph, including setup, examples, exceptions, map paragraphs, two-player rules, and the optional starting-city variant. Walk component tables and cards separately; the prose is not the whole specification.

Do not invent a ruling when the source is ambiguous. Record the ambiguity, source, affected configurations, candidate interpretations, and resolution evidence. Keep those configurations unavailable until the expected behavior is settled. A product policy such as a timeout is labeled separately from a tabletop rule.

A register entry should contain:

```text
id: stable atomic requirement identifier
source: edition, printed page, section, paragraph/component locator
kind: tabletop rule | component data | online policy
appliesWhen: explicit configuration and state predicates
preconditions: valid input-state constraints
decisionTable: conditions -> expected outcome and ordered effects
boundaries: named value partitions and exact limits
interactions: other rule IDs that can affect the same decision
caseIds: positive, negative, boundary, and sequence fixtures
oracle: independent derivation or reference-model identifier
implementation: symbols filled in after tests are specified
status: specified | red | green | reviewed | blocked
```

The register must be structured data so a report can detect missing links. Coverage cannot depend on a human remembering to update a Markdown checklist. Missing test IDs, empty applicability, unresolved outcomes, and duplicate IDs must fail validation.

## Red → green → refactor

For each small rule slice:

1. Write its decision table and independently work out expected results, including rejected commands and exact state changes.
2. Add executable tests and run them against the current engine. Confirm they fail for the missing or incorrect behavior, not a syntax/import/setup error. For the first slice, establish a minimal runnable public API before recording the expected behavioral failure.
3. Implement only what is needed to satisfy those tests, keeping domain logic independent of persistence and transport.
4. Run the rule slice and all existing regressions, then refactor while keeping them green.
5. Add interaction cases and relevant mutations before marking the slice reviewed. A discovered defect gets a reproducing failing test before the fix.

Do not commit permanently failing tests to the default branch. Preserve red-run evidence in development/CI logs and link it to the rule slice. A test already passing because existing behavior supports the new case is useful, but does not by itself demonstrate that the test detects a defect; use a targeted mutation to establish that.

Use Node's built-in test runner and strict assertions after TypeScript compilation. Keep fixture builders small and explicit. Builders may construct state but must not compute expected answers using production functions. Testing tools are development-only dependencies; a property-testing or mutation tool is justified if it adds useful shrinking or detection with less custom code.

## Coverage obligations by area

The following are test dimensions, not a replacement rules transcription. Resolve outcomes from the cited manual sections and verified component data.

| Area | Required case partitions |
| --- | --- |
| Configuration and setup | Every advertised player count/map/option combination; every allowed region subset; disconnected/wrong-sized region sets; setup randomness branches; exact card/resource placement and counts |
| Order and action scheduling | All feasible order permutations; each tie partition; initial/repeated rounds; every actor position; eligible/ineligible participants; every waiting-state transition |
| Auctions | Each command in every auction substate; participant positions and eligibility subsets; each pass scope; all winner/nominator relationships; bid/affordability boundaries; replacement and ownership-resolution branches |
| Discount and plant market | Every status transition; each card comparison partition; each draw context; remaining-card counts at boundaries; chained effects; active/pending step combinations |
| Plant ownership and allocation | Every plant definition; legal/illegal ownership resolutions; compatible/incompatible fuel destinations; full/empty/intermediate capacity; all allocation combinations for a fixed inventory |
| Resource purchase and refill | Every resource/slot; each price boundary; requested quantities below/at/above available stock, cash, and capacity; reserve/market states; each map-policy state; conservation through all transfer paths |
| Construction | Every graph origin/destination and valid region subset; every occupancy partition; unreachable and zero-weight paths; repeated destinations; alternative ordered plans; insufficient cash at each plan position |
| Production and scoring | Every owned-plant subset and activation subset; every legal compatible fuel allocation for the selected inventory; exact availability boundaries; network/output comparison partitions; complete ranking tie partitions |
| Step/phase boundaries | Every documented trigger context and pending-transition state; applicable simultaneous triggers; effect order; repeated boundary invocation; restart at intermediate choices |
| Trust and optional setup | Every scripted decision branch, state limit, setup choice class, resource scarcity partition, and interaction with human decisions; all applicable map/option combinations |
| Invalid commands | Wrong actor, wrong phase, malformed payload, unknown IDs, duplicate IDs, fractional/negative/overflow quantities, missing fields, conflicting requests; state unchanged after rejection |
| Views and policy | Each viewer role in each waiting state; hidden/public fields; stale decisions; reconnect; room configuration immutability; pause/abandonment and session recovery policies |

For every quantity bound, test below, at, and above the bound where representable. For every conditional, exercise each outcome independently and in its applicable contexts. For every composite command, inject an invalid item at each position and verify atomic rejection. Assert the full relevant state and ordered effects, not just success/failure or one scalar.

## Exhaustive finite-domain suites

Define domains from verified content and legal preconditions, not from convenient handpicked ranges. Each suite emits its generator version, applicability constraints, expected case count, actual case count, and completion status. An interrupted run is incomplete, even if all visited cases passed.

1. **Content:** validate every plant, slot, table cell, city, edge, region relationship, and configuration recipe. Cross-check against independently transcribed expected data; schema checks cannot detect a plausible but incorrect value.
2. **Ordering:** enumerate feasible participant permutations and order-key equivalence classes for each supported player count. Verify eligibility scheduling independently from ranking.
3. **Allocation:** for a fixed plant set and finite resource inventory, enumerate every integer distribution and classification. Include illegal candidates around capacity/type boundaries. Partition the complete catalogue into resumable deterministic shards rather than silently sampling it.
4. **Production:** enumerate plant/activation/allocation combinations within the declared legal local domain and compare to a simple independent search. If the complete domain is too costly, keep it incomplete and supplement with smaller exhaustive domains; do not rename the supplement “complete.”
5. **Paths:** for every allowed region subset, compare all city-to-city costs against an independent all-pairs oracle. For every generated owned-city set in the declared domain, check the multi-source result against the minimum independent pairwise cost. Test construction-plan simulation separately.
6. **Decision tables:** enumerate every feasible row for every rule, including the applicability dimensions that affect its result. Prove or document why excluded rows are unreachable.

Some finite domains may still be enormous. Size them before committing to a suite, shard/cache deterministic computations, and state precisely what has completed. A finite domain is not automatically a cheap domain. Complete rule coverage must not be confused with completion of all combinatorial enumerations.

## Interactions and bounded model exploration

Build an interaction graph from shared state reads/writes and pending effects. Enumerate the full feasible cross-product for each declared local interaction domain. Pairwise covering arrays can supplement discovery but cannot close coverage obligations for three-way or longer chains.

Maintain a small reference state machine focused on phase/step scheduling and market resolution. Explore every reachable state/action sequence up to a declared depth and state bound. Track visited canonical states and report exact explored counts. Any abstraction that collapses states must describe which properties it preserves; it is not evidence for properties outside that abstraction.

For large domains, add deterministic seeded sequences, biased toward boundaries and uncommon branches, and longer complete-game runs. Save seeds and minimized failing traces. Exercise invalid actions as well as legal ones. Run invariants after every event and command, with explicit invariants for transitional states.

Never use the implementation's legal-action generator as the only source of test inputs: a missing legal move would otherwise be invisible. Include an independent candidate-command generator and compare accepted/rejected sets within bounded domains.

## Independent oracles and mutation checks

Tests must not import production helpers to calculate expected prices, allocations, paths, ranking, or transition order. A production function compared with a wrapper around itself is not an independent oracle.

Use manually calculated tiny fixtures plus deliberately simple reference algorithms: exhaustive search for allocations, all-pairs distances for graph quotes, and a separate transition table for scheduling. Include non-optimal player choices where permitted; “maximize everything” cannot be the only generated behavior.

For every atomic rule, identify a plausible wrong implementation and demonstrate that at least one linked test detects it. Mutations include changing a comparison boundary, reversing a cursor, omitting a debit, swapping effect order, skipping a trigger, and applying a policy in the wrong context. Also change component values to verify data checks detect transcription errors.

Require all identified behavioral mutations to be killed. Inspect every surviving automatic mutation; fix weak tests or document why it is equivalent/unreachable. There must be no unexplained survivor. A high aggregate mutation score cannot excuse an untested rule.

## Persistence and multiplayer tests

Use the same store contract against memory, SQLite, and any enabled provider adapter. Exercise command acceptance concurrently, duplicate retries with equal/different payloads, stale revisions, lost responses, process restart, and failure before/after commit. Verify that exactly one durable state transition occurs for each accepted command ID, while allowing response delivery to repeat.

Poll views before and after each commit; test unchanged-revision responses, dropped polls, backoff, expired/reclaimed sessions, and cold-start recovery. Assert visibility field by field, including error responses and exports. Reconstruct games from persisted data at every waiting state and continue them with the same commands to the same result.

These tests verify online behavior independently from tabletop rules. Keep their IDs distinct so transport coverage does not inflate rule coverage.

## CI and release evidence

Keep fast tests on every change; run deterministic exhaustive shards and longer exploration on scheduled or pre-release jobs. Test limits must never silently turn exhaustive suites into sampled ones. A release report binds all results to the same engine commit, content version, test version, and supported configuration manifest. Re-run affected suites after a change; stale results are not current evidence.

Release requires:

- Every atomic requirement traced to reviewed tests, with all applicable decision-table rows and boundaries covered.
- No unresolved source ambiguity for an enabled configuration and no missing component data.
- All declared exhaustive release domains completed, with expected and actual counts matching. Report larger unenumerated domains and the limited claims they permit.
- Full reachable domain statement/branch coverage for the pure engine, projections, and data policies, with documented evidence for any unreachable branch. Coverage is supporting evidence, not proof of correctness.
- Every identified behavioral mutation detected and every automatic survivor explained.
- Independent-oracle comparisons, interaction tests, deterministic replay, and complete scripted games passing across every advertised configuration.
- Persistence, concurrency, privacy, restart, and browser decision-flow tests passing on the enabled adapters.

The report should expose missing rules, missing cases, failed tests, incomplete shards, sampled-run seeds, mutation survivors, and open ambiguities. A large green test count alone is not an acceptance criterion.

The first development deliverables are the structured rule register, verified data fixtures, and failing setup/auction tests. Only then should the corresponding game logic be implemented.
