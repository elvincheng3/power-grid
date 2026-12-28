# Power Grid: Recharged online

A multiplayer browser game built around an authoritative, rules-first engine, minimal dependencies, and portable free hosting.

The project is currently in planning. Gameplay code and executable rule tests have not been implemented.

## Project plans

- [Implementation design](docs/implementation-design.md)
- [Rules-first TDD and coverage contract](docs/rules-testing-plan.md)
- [Swarm execution plan](docs/swarm-execution-plan.md)

## Development

Every incremental change is published as a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and [AGENTS.md](AGENTS.md) for agent instructions.

The current repository check uses only Python's standard library:

```sh
python3 scripts/check_docs.py
git diff --check
```

These checks validate repository documentation, not game behavior. Gameplay development starts with independently specified failing rule tests.
