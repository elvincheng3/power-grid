# ORDER source and acceptance review

Status: reviewed after implementation with scope limits; focused challenge and mutation evidence recorded below.

## Source check

I independently checked the expected ordering against the publisher's Recharged manual, downloaded from the official URL referenced by `docs/implementation-design.md`. Printed p. 4 says rank by most connected cities; for equal city counts, rank by biggest power plant. Its example orders Anna (6 cities), Greg (5, plant 17), Al (5, plant 15), Natalie (4). It does not define a tertiary key for equal city count and plant number. The two challenge tests in `tests/challenges/order/order.test.mjs` encode this example and avoid requiring a tie-break for an exact key tie.

## Findings on current pending cases

- The direct ranking examples align with the manual's two stated keys.
- The finite shard currently covers 6^4 key assignments and 24 input permutations, exactly 31,104 assignments/cases total, with 7,776 cases in each shard. Its expected count arithmetic is internally consistent.
- The shard is a **synthetic local ordering domain**, not the complete legal game domain and not exhaustive full-game validation. Its `highestPlant` values `{1,2}` are not Recharged plant numbers (the component inventory lists 03–40, 42, 44, 46, 50); `highestPlant: 0` also is not a valid card number. Identical `(cities, highestPlant)` pairs are possible in this unconstrained test generator, although a unique physical plant card cannot be owned by two players at once. These rows can test the comparator generically, but must not be described as feasible game states.
- The zero-city input is a valid setup/order concept; the zero-plant sentinel is not established by p. 4 and should be separately documented as an API abstraction or replaced with a valid plant number before it can be used as a source-backed legal-state case.
- The property check allows equal keys in either relative order, which is appropriate because the manual gives no third key. No exact-key result mutation is covered by a source rule because there is no specified outcome there.
- The manual's “beginning of the game” random order is a separate case from subsequent two-key ordering; the current tests do not purport to cover setup randomness.

## Validation and mutation evidence

The coordinator reported a pre-implementation behavioral red run: 8 failures and 1 pass against the bootstrap stub. After `src/engine/order.ts` was ready, I ran:

```sh
npm run build
node --test tests/challenges/order/order.test.mjs tests/pending/order/order.test.mjs
```

Result: 11/11 passed, including the current shard 0/4 (7,776 finite synthetic cases) and both challenge tests. This is module evidence only, not full-game validation.

I then mutated only `dist/engine/order.js` and checked the challenge tests:

| Mutation | Result | Detecting case |
| --- | --- | --- |
| Reverse city-count comparator (`right.cities - left.cities` → `left.cities - right.cities`) | Killed; challenge command exited 1 and both tests failed | Manual example/permutation test and tied-class ordering test |
| Remove plant-number tiebreak (`|| right.highestPlant - left.highestPlant`) | Killed; challenge command exited 1 and both tests failed | Manual example/permutation test and tied-class ordering test |

After both mutations, `npm run build` restored `dist/engine/order.js`; `node --test tests/challenges/order/order.test.mjs` then passed 2/2. No source file was mutated for these checks. Mutation outputs were transient in `/tmp/order-mutation-cities.txt` and `/tmp/order-mutation-plant.txt`.

The exact-key tie test checks only the specified equivalence class. Its chosen identical plant key is a synthetic comparator input and is not asserted to represent a legal game state. The API's `highestPlant: 0` sentinel is likewise an implementation input convention, not a verified component value. Full order-domain coverage and all four shards remain outstanding.
