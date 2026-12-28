# Repository instructions

## Changes must use pull requests

- Publish every cohesive incremental change as a GitHub pull request against `main`.
- Work on a feature branch. Never commit or push directly to `main` after the initial empty bootstrap commit.
- Keep PRs small and independently reviewable. Do not combine unrelated behavior or defer a large implementation into one final PR.
- Update the existing PR when addressing its review feedback; open a new PR for the next independent increment.
- Do not merge PRs, enable automatic merging, or bypass checks without an explicit user instruction authorizing it.
- Include the PR URL, validation performed, and material limitations in the final handoff. If publishing is blocked, report the blocker; do not claim the change is published.

## Implementation and testing

- Follow [the design](docs/implementation-design.md), [the testing contract](docs/rules-testing-plan.md), and [the swarm plan](docs/swarm-execution-plan.md).
- For gameplay behavior, specify source-linked expectations and run a meaningful failing test before implementation. Expected-results authors and gameplay implementers must differ when using the swarm.
- Do not weaken tests, change expected values, or shrink exhaustive domains to make an implementation pass. Source-backed corrections require independent review.
- Keep the domain engine free of runtime dependencies and provider-specific code. Add dependencies only for a concrete need.
- Run `python3 scripts/check_docs.py` and `git diff --check` for documentation changes. Once code exists, also run the relevant tests and the integrated checks required by the testing contract.
- Documentation checks are not evidence that gameplay rules pass. Never represent bounded or sampled exploration as exhaustive full-game validation.

## Parallel work

- The coordinator assigns exclusive paths, owns shared contracts and integration, and publishes the PR for an integrated packet.
- Workers do not concurrently edit the same files, switch the shared branch, stage others' changes, or publish overlapping PRs.
- Follow the packet handoff and independent validation gates in the swarm plan. Unintegrated worker results do not establish that the project passes.
