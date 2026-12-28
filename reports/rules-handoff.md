# RULES-1 handoff

Status: ordering rules specified; independent acceptance review pending. Remaining families are source-inventoried and blocked pending atomicization. No gameplay implementation or executable gameplay tests were added.

## Changes

- `spec/rules/ordering.json` contains eight source-linked atomic records for opening order, recurring order, the one-time first-round reorder, auction eligibility order, bidding direction, and the three phase cursors. Every record has applicability, preconditions, a decision table, boundaries, interactions, case IDs, an oracle note, implementation placeholder, and status.
- `spec/rules/source-inventory.json` maps the remaining rule families and component material to printed page/section locators. Each family is explicitly `blocked` with its missing atomic IDs, decision tables, independent case IDs, and oracle references called out.
- Ordering ambiguity records cover an unresolved tie on both ordering keys and the unspecified randomization algorithm. `ORD-002` is blocked until the tie disposition is reviewed.

## Source evidence

The official English Recharged manual was downloaded from the publisher URL in the design and read as PDF text. References use printed pages. Ordering expectations derive from Preparation step 4 (p. 2), Phase 1 and Phase 2 including the first-round exception and bidding order (p. 4), Phase 3 and Phase 4 (p. 5), and Phase 5 income order (p. 6). The source inventory spans the manual's contents/components and rules on printed pp. 1–10, plus recap material on pp. 11–12; component tables and board/card data are flagged for separate transcription.

## Validation

- `python3 -m json.tool spec/rules/ordering.json`: passed.
- `node scripts/check_rules.mjs`: passed, “Validated 8 atomic rule records; source inventory completeness is separately reviewed.”
- The manual was read through a local PDF text extraction; the PDF itself is not included in the repository.

## Blockers and next owner

- An independent expected-results author should review the ordering cases and oracle notes before dependent implementation begins, per the testing plan.
- Resolve `ORD-A1` (ties on city count and largest plant) from independent rules review. Do not infer a tabletop tie-break.
- Walk all remaining source paragraphs and components into atomic records, then add their exact case/oracle links. This packet is not a complete rule register and does not establish gameplay correctness.
- Component data remains unverified: plant catalogue, both map graphs, refill tables, payment tables, and board-specific details.
