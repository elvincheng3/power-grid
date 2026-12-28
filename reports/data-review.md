# Independent DATA-1 source review

Reviewer: RULES-1 worker, 2026-12-27. Scope: source-to-fixture consistency for `spec/content/manifest.json` and `spec/content/fixtures.json`. No DATA fixture or manifest was edited.

## Findings

- The five fixture groups checked agree with the cited publisher manual passages: component counts/card-number set (printed p. 1), player/area counts, cash and plant-removal setup values (p. 2), the five-player Germany Step 1 refill example (p. 6), Step 2 and game-end thresholds (pp. 7–8), and the three plant examples plus city and income examples (pp. 3, 5–6).
- The 42 plant numbers listed match the contents line: 03–40 inclusive, then 42, 44, 46, and 50.
- The manifest's blocked/incomplete configuration status matches the source. The manual does not enumerate full map graphs, complete card-by-card plant definitions, all refill/payments cells, or all setup outcomes in machine-readable text.
- I found no source-value correction to make in the sampled fixtures.

## Clarifications for the DATA owner

- `initialResourceSlots` names listed price positions, but the key does not say whether it means “positions with at least one token” or records token multiplicity. Keep this fixture explicitly partial; do not treat it as a complete initial market inventory. The printed refill example also shows that supply/multiplicity behavior cannot be inferred from this position list alone.
- `plantExamples.*.citiesSupplied` records the printed capacity. Preserve the manual's “up to” meaning; it does not require powering exactly that many cities.
- The refill fixture's `resourceBoughtInRound` values describe the manual's worked-example setup (10 coal, 2 oil, 1 garbage); this is not evidence that 10 coal were all present in the initial market or a substitute for the missing complete refill tables.

## Limits

This was a source consistency review of the listed fixtures, not an independent second transcription of the full content catalogue. No complete data dataset, map, plant pack, refill table, payment table, or full-game configuration is reviewed or enabled by this report.
