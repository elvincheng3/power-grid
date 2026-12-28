# ORDER source and acceptance review

Status: reviewed with scope limits; implementation and red-run evidence are still pending.

## Source check

I independently checked the expected ordering against the publisher's Recharged manual, downloaded from the official URL referenced by `docs/implementation-design.md`. Printed p. 4 says rank by most connected cities; for equal city counts, rank by biggest power plant. Its example orders Anna (6 cities), Greg (5, plant 17), Al (5, plant 15), Natalie (4). It does not define a tertiary key for equal city count and plant number. The two challenge tests in `tests/challenges/order/order.test.mjs` encode this example and avoid requiring a tie-break for an exact key tie.

## Findings on current pending cases

- The direct ranking examples align with the manual's two stated keys.
- The finite shard currently covers 6^4 key assignments and 24 input permutations, exactly 31,104 assignments/cases total, with 7,776 cases in each shard. Its expected count arithmetic is internally consistent.
- The shard is a **synthetic local ordering domain**, not the complete legal game domain and not exhaustive full-game validation. Its `highestPlant` values `{1,2}` are not Recharged plant numbers (the component inventory lists 03–40, 42, 44, 46, 50); `highestPlant: 0` also is not a valid card number. Identical `(cities, highestPlant)` pairs are possible in this unconstrained test generator, although a unique physical plant card cannot be owned by two players at once. These rows can test the comparator generically, but must not be described as feasible game states.
- The zero-city input is a valid setup/order concept; the zero-plant sentinel is not established by p. 4 and should be separately documented as an API abstraction or replaced with a valid plant number before it can be used as a source-backed legal-state case.
- The property check allows equal keys in either relative order, which is appropriate because the manual gives no third key. No exact-key result mutation is covered by a source rule because there is no specified outcome there.
- The manual's “beginning of the game” random order is a separate case from subsequent two-key ordering; the current tests do not purport to cover setup randomness.

## Handoff status

Challenge tests are authored but not run: the pending suite imports `dist/engine/order.js`, and no integrated order implementation/red handoff was available during review. The coordinator should rerun source-linked tests and the challenge set once the ORDER author supplies a runnable public API and confirms a behavioral red result. Until then, no engine correctness or green status is claimed.
