# ORDER acceptance cases

Status: specified and red-confirmed against the bootstrap stub. These pending
tests are not part of the enabled stable suite and do not establish integrated
game correctness.

## Source and decision table

Source: *Power Grid: Recharged* English manual, printed page 4, “Phase 1:
Determine Player Order.” For each round, rank players by descending number of
connected cities. If city counts tie, rank the tied players by descending
number of their biggest power plant. The manual describes repeating these
rules to determine each remaining position. The first game opening order is
randomly determined (p. 2); this packet covers the stated subsequent ordering
function only.

| Condition | Expected result | Cases |
| --- | --- | --- |
| Different city totals | More cities precede fewer, regardless of plant size | `cities rank before plant size`; `larger plant does not outrank` |
| Equal cities, different highest plant | Larger plant precedes smaller | `cities rank before plant size` |
| Both ranking values equal | Manual does not specify a further tie-breaker; no relative order asserted | finite-domain equivalence check |
| Cities or plant number is zero | Accepted as the API's inclusive nonnegative boundary | `zero cities and zero plant number` |
| Duplicate IDs, negative values, or fractional values | `RangeError` as API input validation, not tabletop behavior | validation tests |

## Oracle and finite domain

`tests/reference/order-domain.mjs` expresses the two manual keys directly and
does not import production code. The acceptance suite checks all 6⁴ assignments
of four participants to `(cities ∈ {0,1,2}, highestPlant ∈ {1,2})`, and all 24
input permutations for each assignment: 31,104 cases total. Cases are divided
by assignment-index modulo four, yielding four disjoint shards of 7,776 cases.
Each case verifies participant preservation and nonincreasing ranking keys;
participants tied on both keys form an equivalence class.

Run each shard with:

```sh
ORDER_SHARD=0 node --test tests/pending/order/order.test.mjs
ORDER_SHARD=1 node --test tests/pending/order/order.test.mjs
ORDER_SHARD=2 node --test tests/pending/order/order.test.mjs
ORDER_SHARD=3 node --test tests/pending/order/order.test.mjs
```

## Source ambiguity

The manual does not state how to order players when they have both the same
connected-city count and the same highest plant number. Do not assert input
order, prior seating order, or player identity as a rule until an independent
source review settles it. The current contract has no third ordering input.
