# INV-CAPACITY independent review

Source: [Rio Grande Games, Power Grid: Recharged Rules](https://www.riograndegames.com/wp-content/uploads/2018/12/Power-Grid-Recharged-Rules.pdf), printed p. 3, “The Power Plants,” item 3 and its examples.

## Reviewed acceptance packet

The capacity and compatibility outcomes in `spec/rules/inventory.json` and `tests/pending/inventory/capacity.test.mjs` match the cited source:

- A plant accepts only the resource type or types it uses and has capacity at most twice the per-production resource count.
- Plant 05's coal/oil capacity is shared across both types. 2 coal + 2 oil reaches capacity 4; 3 + 2 exceeds it.
- Ecological plants have no fuel types, consume zero fuel, and cannot store fuel.
- The two 6^4 synthetic domains contain 1,296 assignments each (2,592 total) and independently calculate supported-type compatibility and total capacity for the stated coal and coal/oil fixtures.

The hand-computed p. 3 examples in the acceptance file are accurate. Negative/fractional quantities and consumption are rejected as domain input validation extensions; p. 3 does not state those numeric validation rules directly. The design's nonnegative-integer state model supports those checks, so they should remain identified as an engine invariant rather than attributed to the tabletop passage.

## Separate challenge cases

`tests/challenges/inventory/capacity.test.mjs` adds independent boundary cases for each of coal, oil, garbage, and uranium single-resource plants at consumption 1 (capacity 2), incompatible-type rejection for each, the shared hybrid boundary, and ecological rejection of all four fuels. These diversify the acceptance domain beyond only coal and coal/oil plants.

## Validation and review status

The source expectations are reviewed. After the implementation landed, `npm run build && node --test tests/challenges/inventory/capacity.test.mjs tests/pending/inventory/capacity.test.mjs` passed 26/26 tests. Three temporary mutations to generated `dist/engine/inventory.js` were killed by the acceptance plus challenge tests:

- Change capacity multiplier 2 to 1: killed by 9 failed assertions.
- Change capacity comparison `<=` to `<`: killed by 9 failed assertions.
- Permit a nonzero unsupported resource: killed by 10 failed assertions.

After mutation runs, `dist` was restored from the unchanged source with `npm run build`. No production source file was edited by this review. The remaining non-inventory families in `spec/rules/source-inventory.json` are still source-inventoried but blocked pending their own atomic rules, decision tables, cases, and oracles. This packet does not claim broader rules coverage or full-game validation.
