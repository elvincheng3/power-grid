# Contributing

All incremental changes go through pull requests. The only direct commit to `main` is the initial empty commit establishing a PR base.

## Workflow

1. Start a narrowly scoped feature branch from current `main`. If a change depends on an unmerged PR, state the dependency and base it on that branch; retarget it to `main` after its prerequisite merges.
2. For gameplay changes, link the source rule IDs, specify independent expected results, and record a behavioral red run before implementing the smallest passing change.
3. Run the applicable checks. Documentation currently uses `python3 scripts/check_docs.py` and `git diff --check`; gameplay checks will be added with the engine scaffold.
4. Commit the cohesive increment, push the feature branch, and open a PR using the repository template. Include validation evidence and incomplete or blocked scope.
5. Address review feedback on the same PR. Merging requires explicit authorization from the project owner; agents must not merge automatically.

Each accepted swarm packet should produce a small PR after integration and independent validation. A packet can contain both tests and implementation while preserving the recorded red → green sequence. Pending rule tests must follow the configuration and reporting gates in the [testing plan](docs/rules-testing-plan.md).

Keep expected-result changes separate and explained when correcting a specification. Never hide failed checks or imply that documentation CI validates gameplay.
