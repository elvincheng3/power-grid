# DATA-1 handoff

Status: **blocked-incomplete content packet**

## Scope

The packet records machine-readable facts that can be traced to the publisher's Recharged manual, plus deliberately small fixtures with expected values copied or calculated from cited manual examples. It does not claim a complete game data transcription. No full-game configuration is enabled.

## Files

- `spec/content/manifest.json` — source URL, access date and SHA-256 of the downloaded publisher PDF; dataset-by-dataset status; omissions; configuration gate; and independent-review status.
- `spec/content/fixtures.json` — five source-linked content fixtures covering the component count/card-number inventory, setup parameters, the manual's five-player Germany refill example, Step 2/game-end thresholds, and three plant examples plus city costs/payment examples.

## Provenance and checks

The source is [Rio Grande Games, Power Grid: Recharged Rules](https://www.riograndegames.com/wp-content/uploads/2018/12/Power-Grid-Recharged-Rules.pdf), accessed 2026-12-27. The downloaded source digest is `e90d321d233b3fbffac8a1900d6a5cb96ffccd29b1a215e2889c5eacb995e73f`. Fixture source locators use printed pages and section names. Facts are tied to the printed pages: p. 1 contents, p. 2 preparation, p. 3 plant examples, p. 5 construction, p. 6 refill and income examples, p. 7 Step 2, and p. 8 end thresholds.

The JSON files were syntax-checked and `git diff --check` was run. No implementation tests exist in this packet, and no test command is claimed. The source transcription has not yet had the required independent second review.

## Blockers to exact support

The manual's prose and summary-card illustrations do not provide the complete machine-readable content needed for exact setups. In particular, the packet lacks the full Germany and USA city/connection graphs and region membership, every plant card's resource/output values, complete refill-card cells by map/player count/step, complete payment-card values, and independently checked setup draw recipes. Trust data also lacks independent review of its scripted branches.

Until authoritative component references are obtained and a second person checks the transcription, every full-game configuration remains disabled. The examples in `fixtures.json` must not be generalized into complete tables.

## Next owner

Obtain authoritative board/card material or a publisher-approved exact component transcription; assign a second reviewer to compare all values against the physical/digital components; then populate the currently blocked datasets and enable configurations only after the full content suite validates them.
